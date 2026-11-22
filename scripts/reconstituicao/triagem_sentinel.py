"""Triagem da cicatriz de queima pelo Sentinel-2: quais eventos têm imagem limpa
antes e depois, e se a diferença de NBR acompanha o perímetro do Censipam.

Para cada evento candidato (6 passagens ou mais, 300 a 3.000 ha), procura no
catálogo Earth Search (Element84, Sentinel-2 L2A, cenas individuais) as cenas
da mesma órbita antes do início e depois do fim, mascara nuvem e sombra com a
camada SCL e calcula a diferença de NBR (B8A e B12, 20 m) dentro e em volta do
perímetro final.

Entrada:  dados/brutos/censipam/mv_indicadores_queimadas_AAAA-MM.json (fora do git)
Saída:    dados/trabalho/triagem_sentinel/triagem.json e uma imagem por evento
          (fora do git)

Uso:  python scripts/reconstituicao/triagem_sentinel.py [quantos eventos] [AAAA-MM inicial] [AAAA-MM final]
"""

import datetime as dt
import glob
import json
import sys
import urllib.request
from pathlib import Path

import numpy as np
import rasterio
from rasterio.enums import Resampling
from rasterio.features import rasterize
from rasterio.warp import transform_bounds, transform_geom
from rasterio.windows import from_bounds

RAIZ = Path(__file__).resolve().parent.parent.parent
ORIGEM = RAIZ / "dados" / "brutos" / "censipam"
SAIDA = RAIZ / "dados" / "trabalho" / "triagem_sentinel"
BUSCA = "https://earth-search.aws.element84.com/v1/search"
CAIXA_RR = (-64.9, -1.7, -58.8, 5.4)
SCL_INVALIDOS = [0, 1, 3, 8, 9, 10, 11]  # sem dado, saturado, sombra, nuvens, cirro
LIMIARES = (0.10, 0.15)
JANELA_DIAS = 25

# aceite: imagem limpa o bastante e cicatriz que acompanha o perímetro
MIN_VALIDOS = 0.70
MIN_COBERTURA = 0.35  # fração do perímetro válido com dNBR acima do limiar
MIN_PUREZA = 0.50  # fração da cicatriz detectada que cai dentro do perímetro


def percorrer(coords, saida):
    if isinstance(coords[0], (int, float)):
        saida.append(coords)
    else:
        for c in coords:
            percorrer(c, saida)


def candidatos(quantos, inicio, fim):
    """Eventos de 300 a 3.000 ha com 6 passagens ou mais, repartidos entre os meses."""
    por_mes = {}
    for arquivo in sorted(glob.glob(str(ORIGEM / "mv_indicadores_queimadas_*.json"))):
        mes = Path(arquivo).stem[-7:]
        if not (inicio <= mes <= fim):
            continue
        eventos = {}
        for f in json.load(open(arquivo, encoding="utf-8"))["features"]:
            if not f["geometry"]:
                continue
            p = f["properties"]
            eventos.setdefault(p["id_evento"], []).append((p["dt_passagem"], p["area_acumulada_ha"], f["geometry"]))
        lista = []
        for id_evento, passagens in eventos.items():
            passagens.sort(key=lambda x: x[0])
            ha = max(x[1] for x in passagens)
            if len(passagens) < 6 or not 300 <= ha <= 3000:
                continue
            pontos = []
            percorrer(passagens[-1][2]["coordinates"], pontos)
            xs = np.array(pontos)
            lon, lat = xs[:, 0].mean(), xs[:, 1].mean()
            if not (CAIXA_RR[0] < lon < CAIXA_RR[2] and CAIXA_RR[1] < lat < CAIXA_RR[3]):
                continue
            lista.append({"id": id_evento, "inicio": passagens[0][0], "fim": passagens[-1][0], "ha": ha,
                          "passagens": len(passagens), "geometria": passagens[-1][2],
                          "caixa": [xs[:, 0].min() - 0.02, xs[:, 1].min() - 0.02, xs[:, 0].max() + 0.02, xs[:, 1].max() + 0.02]})
        if lista:
            por_mes[mes] = sorted(lista, key=lambda e: -e["passagens"])
    saida = []
    for rodada in range(100):
        for mes in sorted(por_mes):
            if rodada < len(por_mes[mes]):
                saida.append(por_mes[mes][rodada])
        if len(saida) >= quantos:
            break
    return saida[:quantos]


def cenas(caixa, de, ate):
    corpo = {"collections": ["sentinel-2-l2a"], "bbox": caixa, "datetime": f"{de}T00:00:00Z/{ate}T23:59:59Z",
             "limit": 100, "query": {"eo:cloud_cover": {"lt": 70}}}
    pedido = urllib.request.Request(BUSCA, json.dumps(corpo).encode(), {"content-type": "application/json"})
    itens = json.load(urllib.request.urlopen(pedido, timeout=60))["features"]
    return [i for i in itens if i["bbox"][0] <= caixa[0] and i["bbox"][1] <= caixa[1]
            and i["bbox"][2] >= caixa[2] and i["bbox"][3] >= caixa[3]]


def ler(item, caixa):
    saida = {}
    for banda in ("nir08", "swir22", "scl"):
        with rasterio.open(item["assets"][banda]["href"]) as r:
            if banda == "nir08":
                limites = transform_bounds("EPSG:4326", r.crs, *caixa)
                janela = from_bounds(*limites, r.transform).round_offsets().round_lengths()
                saida["transform"] = r.window_transform(janela)
                saida["crs"] = r.crs
                forma = (int(janela.height), int(janela.width))
            saida[banda] = r.read(1, window=janela, out_shape=forma, resampling=Resampling.nearest).astype("float32")
    ok = ~np.isin(saida["scl"], SCL_INVALIDOS) & (saida["nir08"] > 0) & (saida["swir22"] > 0)
    nbr = (saida["nir08"] - saida["swir22"]) / (saida["nir08"] + saida["swir22"] + 1e-6)
    nbr[~ok] = np.nan
    return nbr, saida["transform"], saida["crs"]


def avaliar(evento):
    d0 = dt.date.fromisoformat(evento["inicio"][:10])
    d1 = dt.date.fromisoformat(evento["fim"][:10])
    antes = cenas(evento["caixa"], d0 - dt.timedelta(days=JANELA_DIAS), d0)
    depois = cenas(evento["caixa"], d1, d1 + dt.timedelta(days=JANELA_DIAS))
    antes.sort(key=lambda i: i["properties"]["datetime"], reverse=True)
    depois.sort(key=lambda i: i["properties"]["datetime"])
    if not antes or not depois:
        return {"motivo": "sem cena antes ou depois"}
    cache = {}

    def nbr_de(item):
        chave = item["id"]
        if chave not in cache:
            cache[chave] = ler(item, evento["caixa"])
        return cache[chave]

    melhor = None
    for a in antes[:4]:
        for p in depois[:4]:
            if a["properties"].get("grid:code") != p["properties"].get("grid:code"):
                continue
            nbr_a, transform, crs = nbr_de(a)
            nbr_p, _, _ = nbr_de(p)
            if nbr_a.shape != nbr_p.shape:
                continue
            geometria = transform_geom("EPSG:4326", crs, evento["geometria"])
            perimetro = rasterize([(geometria, 1)], out_shape=nbr_a.shape, transform=transform).astype(bool)
            if perimetro.sum() == 0:
                continue
            dnbr = nbr_a - nbr_p
            validos = (~np.isnan(dnbr))
            frac = (validos & perimetro).sum() / perimetro.sum()
            dias = (dt.date.fromisoformat(p["properties"]["datetime"][:10]) - dt.date.fromisoformat(a["properties"]["datetime"][:10])).days
            pontos = frac - 0.01 * dias
            if melhor is None or pontos > melhor["pontos"]:
                melhor = {"pontos": pontos, "a": a, "p": p, "dnbr": dnbr, "perimetro": perimetro, "validos": validos, "frac": frac}
    if melhor is None:
        return {"motivo": "sem par de cenas da mesma órbita"}
    resultado = {"antes": melhor["a"]["properties"]["datetime"][:10], "depois": melhor["p"]["properties"]["datetime"][:10],
                 "orbita": melhor["a"]["properties"].get("grid:code"), "validos": round(float(melhor["frac"]), 2), "limiares": {}}
    dnbr, perimetro, validos = melhor["dnbr"], melhor["perimetro"], melhor["validos"]
    for limiar in LIMIARES:
        queimou = (dnbr > limiar) & validos
        dentro = (queimou & perimetro).sum()
        valido_no_perimetro = (validos & perimetro).sum()
        resultado["limiares"][str(limiar)] = {
            "cobertura": round(float(dentro / max(valido_no_perimetro, 1)), 2),
            "pureza": round(float(dentro / max(queimou.sum(), 1)), 2),
        }
    ref = resultado["limiares"][str(LIMIARES[0])]
    resultado["aceito"] = bool(resultado["validos"] >= MIN_VALIDOS and ref["cobertura"] >= MIN_COBERTURA and ref["pureza"] >= MIN_PUREZA)
    imagem(evento, dnbr, perimetro, resultado)
    return resultado


def imagem(evento, dnbr, perimetro, resultado):
    try:
        import matplotlib

        matplotlib.use("Agg")
        import matplotlib.pyplot as plt
    except ImportError:
        return
    SAIDA.mkdir(parents=True, exist_ok=True)
    figura, eixo = plt.subplots(figsize=(6, 6))
    eixo.imshow(dnbr, cmap="RdYlBu_r", vmin=-0.1, vmax=0.5)
    eixo.contour(perimetro, levels=[0.5], colors="k", linewidths=0.8)
    eixo.set_title(f"{evento['id']}  {resultado['antes']} → {resultado['depois']}  válidos {resultado['validos']}", fontsize=8)
    eixo.axis("off")
    figura.savefig(SAIDA / f"{evento['id']}.png", dpi=90, bbox_inches="tight")
    plt.close(figura)


def main():
    quantos = int(sys.argv[1]) if len(sys.argv) > 1 else 40
    inicio = sys.argv[2] if len(sys.argv) > 2 else "2024-01"
    fim = sys.argv[3] if len(sys.argv) > 3 else "2026-10"
    lista = candidatos(quantos, inicio, fim)
    print(f"{len(lista)} eventos candidatos entre {inicio} e {fim}", flush=True)
    resultados = []
    for n, evento in enumerate(lista, 1):
        try:
            r = avaliar(evento)
        except Exception as erro:  # rede, arquivo de cena ilegível: segue para o próximo
            r = {"motivo": f"erro: {erro}"}
        r.update({"id": evento["id"], "inicio": evento["inicio"][:10], "fim": evento["fim"][:10], "ha": round(evento["ha"]),
                  "passagens": evento["passagens"]})
        resultados.append(r)
        print(f"[{n}/{len(lista)}] {evento['id']} {evento['inicio'][:10]} {round(evento['ha'])} ha: "
              f"{'ACEITO' if r.get('aceito') else (r.get('motivo') or 'recusado')} "
              f"{r.get('validos', '')} {r.get('limiares', {}).get(str(LIMIARES[0]), '')}", flush=True)
    SAIDA.mkdir(parents=True, exist_ok=True)
    json.dump(resultados, open(SAIDA / "triagem.json", "w", encoding="utf-8"), indent=1, ensure_ascii=False)
    aceitos = [r for r in resultados if r.get("aceito")]
    print(f"\n{len(aceitos)} aceitos de {len(resultados)}. Saída em {SAIDA}")


if __name__ == "__main__":
    main()
