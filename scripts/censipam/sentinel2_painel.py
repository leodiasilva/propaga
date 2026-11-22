"""Camadas Sentinel-2 do Painel do Fogo (Censipam) recortadas em eventos de fogo.

Para cada evento de Roraima pede ao GeoServer do Censipam, sem chave, as duas
composições do Sentinel-2 que o painel mostra:

  sentinel_swir  "Sentinel 2 - Fogo Ativo": R = B11, G = B8A, B = B4, 20 m
  sentinel_tci   "Sentinel 2 - Composição cor-verdadeira": 10 m

e desenha por cima o perímetro do evento e as detecções das últimas 24 h. As
camadas são um mosaico só com a imagem mais recente de cada órbita; a data de
cada pedaço vem da camada sentinel2_footprint ("grade de datas").

Mede, por evento: a data da imagem e a distância em dias até o evento, a parte
do recorte sem imagem ou com nuvem, e o contraste de queimado entre dentro e
fora do perímetro. As medidas de cor saem de uma imagem de 8 bits já
realçada: servem para triagem, e não substituem olhar a captura.

Saída (fora do git): dados/trabalho/sentinel2_painel/
  resumo.json, <id>_swir.png, <id>_tci.png e <id>_painel.png (lado a lado)

Uso:
  python scripts/censipam/sentinel2_painel.py                 # triagem de todos os eventos de RR
  python scripts/censipam/sentinel2_painel.py --capturas 8    # mais as capturas dos 8 maiores
  python scripts/censipam/sentinel2_painel.py --eventos 6484309,7223179   # eventos escolhidos, mesmo extintos
"""

import argparse
import datetime as dt
import io
import json
import math
import urllib.parse
import urllib.request
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

RAIZ = Path(__file__).resolve().parent.parent.parent
SAIDA = RAIZ / "dados" / "trabalho" / "sentinel2_painel"
GEOSERVER = "https://panorama.sipam.gov.br/geoserver/painel_do_fogo"
CAIXA_RR = (-64.9, -1.7, -58.8, 5.4)
BRASILIA = dt.timezone(dt.timedelta(hours=-3))  # a grade de datas vem em GMT-3
GRAU_M = 111_320


def baixar(url, tentativas=3):
    for i in range(tentativas):
        try:
            with urllib.request.urlopen(url, timeout=120) as r:
                return r.read(), r.headers.get("Content-Type", "")
        except Exception:
            if i == tentativas - 1:
                raise


def wfs(camada, **extra):
    q = {
        "service": "WFS", "version": "2.0.0", "request": "GetFeature",
        "typeNames": f"painel_do_fogo:{camada}", "outputFormat": "application/json",
        "srsName": "EPSG:4326", **extra,
    }
    dados, _ = baixar(f"{GEOSERVER}/ows?{urllib.parse.urlencode(q)}")
    return json.loads(dados)["features"]


def wms(camada, caixa, largura, altura):
    q = {
        "service": "WMS", "version": "1.1.1", "request": "GetMap", "layers": camada,
        "styles": "", "format": "image/png", "transparent": "true", "srs": "EPSG:4326",
        "bbox": ",".join(f"{v:.6f}" for v in caixa), "width": largura, "height": altura,
    }
    dados, tipo = baixar(f"{GEOSERVER}/wms?{urllib.parse.urlencode(q)}")
    if "image" not in tipo:
        raise RuntimeError(f"{camada}: {dados[:300]!r}")
    return Image.open(io.BytesIO(dados)).convert("RGBA")


def aneis(geometria):
    """Lista de anéis (cada um uma lista de [lon, lat]) de Polygon ou MultiPolygon."""
    if not geometria:
        return []
    c = geometria["coordinates"]
    poligonos = [c] if geometria["type"] == "Polygon" else c
    return [anel for p in poligonos for anel in p]


def limites(lista_aneis):
    xs = [p[0] for a in lista_aneis for p in a]
    ys = [p[1] for a in lista_aneis for p in a]
    return min(xs), min(ys), max(xs), max(ys)


def dentro(ponto, anel):
    x, y = ponto
    achou = False
    for (x1, y1), (x2, y2) in zip(anel, anel[1:] + anel[:1]):
        if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1:
            achou = not achou
    return achou


def datas_da_grade(grade, ponto):
    """Datas (UTC) das órbitas da grade que cobrem o ponto, da mais nova para a mais antiga."""
    datas = []
    for f in grade:
        if any(dentro(ponto, [p[:2] for p in a]) for a in aneis(f["geometry"])[:1]):
            local = dt.datetime.strptime(f["properties"]["dt_passagem"], "%d-%m-%Y %H:%M")
            datas.append((local.replace(tzinfo=BRASILIA).astimezone(dt.timezone.utc), f["properties"]["orbita_relativa"]))
    return sorted(datas, reverse=True)


def mascara(lista_aneis, caixa, largura, altura):
    """Máscara booleana do polígono no recorte (furos descontados por paridade)."""
    img = Image.new("1", (largura, altura), 0)
    des = ImageDraw.Draw(img)
    for a in lista_aneis:
        des.polygon(pixels(a, caixa, largura, altura), fill=1)
    return np.array(img, dtype=bool)


def pixels(anel, caixa, largura, altura):
    x0, y0, x1, y1 = caixa
    return [((p[0] - x0) / (x1 - x0) * largura, (y1 - p[1]) / (y1 - y0) * altura) for p in anel]


def medir(swir, tci, dentro_px):
    """Frações do recorte e contraste de queimado entre dentro e fora do perímetro."""
    s = np.asarray(swir, dtype=np.float32)
    t = np.asarray(tci, dtype=np.float32)
    sem_imagem = (s[..., 3] == 0) | (s[..., :3].sum(axis=2) == 0)
    # nuvem: clara e sem cor na cor verdadeira; sombra e água não entram
    nuvem = (t[..., :3].min(axis=2) > 200) & ~sem_imagem
    valido = ~sem_imagem & ~nuvem
    r, g, b = s[..., 0], s[..., 1], s[..., 2]
    # O índice é a diferença normalizada entre B8A e B11, nos tons já realçados.
    # Limiares tirados do evento 7223179 (20/11/2026): cicatriz fresca perto de
    # (120, 120, 100), índice 0; capim perto de 0,06 a 0,17; mata 0,28; frente
    # acesa perto de (230, 120, 90). Solo exposto e cicatriz antiga confundem.
    indice = (g - r) / np.maximum(g + r, 1)
    fogo = valido & (r > 200) & (r - g > 60)  # B11 muito acima de B8A: frente acesa
    queimado = valido & ~fogo & (indice < 0.03) & (r + g + b < 400)

    def fracao(m, onde):
        base = valido & onde
        return round(float((m & onde).sum() / base.sum()), 3) if base.sum() else None

    fora_px = ~dentro_px
    return {
        "sem_imagem": round(float(sem_imagem.mean()), 3),
        "nuvem": round(float(nuvem[~sem_imagem].mean()), 3) if (~sem_imagem).any() else None,
        "nuvem_no_perimetro": round(float((nuvem & dentro_px).sum() / max(dentro_px.sum(), 1)), 3),
        "queimado_dentro": fracao(queimado, dentro_px),
        "queimado_fora": fracao(queimado, fora_px),
        "indice_mediano_dentro": round(float(np.median(indice[valido & dentro_px])), 3) if (valido & dentro_px).any() else None,
        "indice_mediano_fora": round(float(np.median(indice[valido & fora_px])), 3) if (valido & fora_px).any() else None,
        "pixels_fogo_ativo": int(fogo.sum()),
        "pixels_fogo_ativo_dentro": int((fogo & dentro_px).sum()),
    }


def recorte(lista_aneis, folga=0.35, minimo_m=1500, lado_max=1024, metro_px=10):
    x0, y0, x1, y1 = limites(lista_aneis)
    fx = max((x1 - x0) * folga, minimo_m / GRAU_M)
    fy = max((y1 - y0) * folga, minimo_m / GRAU_M)
    caixa = (x0 - fx, y0 - fy, x1 + fx, y1 + fy)
    larg_m, alt_m = (caixa[2] - caixa[0]) * GRAU_M, (caixa[3] - caixa[1]) * GRAU_M
    escala = max(metro_px, max(larg_m, alt_m) / lado_max)
    return caixa, max(64, round(larg_m / escala)), max(64, round(alt_m / escala)), escala


def anotar(img, perimetro, frentes, caixa, titulo):
    des = ImageDraw.Draw(img)
    for a in perimetro:
        des.line(pixels(a + a[:1], caixa, *img.size), fill=(0, 255, 255, 255), width=2)
    for a in frentes:
        des.line(pixels(a + a[:1], caixa, *img.size), fill=(255, 255, 255, 255), width=1)
    des.rectangle((0, 0, img.size[0], 14), fill=(0, 0, 0, 200))
    des.text((3, 1), titulo, fill=(255, 255, 255, 255))
    return img


def evento_extinto(id_evento):
    """Perímetro final e datas de um evento qualquer, pela série de passagens."""
    passagens = wfs("mv_indicadores_queimadas", cql_filter=f"id_evento={id_evento}")
    if not passagens:
        return None
    ultima = max(passagens, key=lambda f: f["properties"]["area_acumulada_ha"])
    p = ultima["properties"]
    return {
        "id": id_evento, "status": p.get("id_status_evento_atual"), "inicio": p["dt_min_evento"],
        "fim": max(f["properties"]["dt_passagem"] for f in passagens),
        "area_ha": round(p["area_acumulada_ha"], 1), "geometria": ultima["geometry"],
    }


def eventos_de_roraima():
    lista = []
    for f in wfs("mv_evento_filtro", bbox=",".join(map(str, CAIXA_RR)) + ",EPSG:4326"):
        p = f["properties"]
        lista.append({
            "id": p["id_evento"], "status": p["id_status_evento"], "inicio": p["dt_minima"], "fim": p["dt_maxima"],
            "area_ha": round(p["area_total_evento"] * 100, 1), "geometria": f["geometry"],
        })
    return sorted(lista, key=lambda e: -e["area_ha"])


def processar(evento, grade, frentes_rr, capturar):
    perimetro = [[p[:2] for p in a] for a in aneis(evento["geometria"])]
    x0, y0, x1, y1 = limites(perimetro)
    centro = ((x0 + x1) / 2, (y0 + y1) / 2)
    caixa, larg, alt, escala = recorte(perimetro, lado_max=1024 if capturar else 384)
    swir = wms("sentinel_swir", caixa, larg, alt)
    tci = wms("sentinel_tci", caixa, larg, alt)
    datas = datas_da_grade(grade, centro)
    inicio, fim = (dt.datetime.fromisoformat(evento[k].replace("Z", "+00:00")) for k in ("inicio", "fim"))
    linha = {
        "id": evento["id"], "status": evento["status"], "area_ha": evento["area_ha"],
        "inicio": evento["inicio"], "fim": evento["fim"], "centro": [round(v, 4) for v in centro],
        "imagens": [{"utc": d.isoformat(timespec="minutes"), "orbita": o} for d, o in datas],
        "metro_por_pixel": round(escala, 1),
    }
    if datas:
        # a ordem das órbitas no mosaico não é publicada: usa-se a mais nova que cobre o centro
        imagem = datas[0][0]
        linha["dias_imagem_apos_inicio"] = round((imagem - inicio).total_seconds() / 86400, 2)
        linha["dias_imagem_apos_fim"] = round((imagem - fim).total_seconds() / 86400, 2)
        linha["imagem_durante_o_evento"] = inicio <= imagem <= fim + dt.timedelta(hours=12)
    linha.update(medir(swir, tci, mascara(perimetro, caixa, larg, alt)))
    if capturar:
        frentes = [[p[:2] for p in a] for f in frentes_rr for a in aneis(f["geometry"])
                   if caixa[0] < a[0][0] < caixa[2] and caixa[1] < a[0][1] < caixa[3]]
        quando = linha["imagens"][0]["utc"][:16] if datas else "sem data"
        rotulo = f"{evento['id']}  imagem {quando} UTC  {escala:.0f} m/px"
        swir.save(SAIDA / f"{evento['id']}_swir_limpa.png")
        a = anotar(swir, perimetro, frentes, caixa, rotulo + "  SWIR (fogo ativo)")
        b = anotar(tci, perimetro, frentes, caixa, rotulo + "  cor verdadeira")
        a.save(SAIDA / f"{evento['id']}_swir.png")
        b.save(SAIDA / f"{evento['id']}_tci.png")
        lado = Image.new("RGBA", (larg * 2 + 6, alt), (0, 0, 0, 255))
        lado.paste(a, (0, 0))
        lado.paste(b, (larg + 6, 0))
        lado.convert("RGB").save(SAIDA / f"{evento['id']}_painel.png")
    return linha


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--eventos", default="", help="ids separados por vírgula (aceita eventos extintos)")
    ap.add_argument("--capturas", type=int, default=0, help="salva as imagens dos N maiores eventos de RR")
    args = ap.parse_args()
    SAIDA.mkdir(parents=True, exist_ok=True)

    grade = wfs("sentinel2_footprint")
    frentes = wfs("mv_deteccoes_classificadas", bbox=",".join(map(str, CAIXA_RR)) + ",EPSG:4326")
    if args.eventos:
        eventos = [e for e in (evento_extinto(int(i)) for i in args.eventos.split(",")) if e]
        capturar = len(eventos)
        nome = "resumo_escolhidos.json"
    else:
        eventos = eventos_de_roraima()
        capturar = args.capturas
        nome = "resumo.json"

    linhas = []
    for i, e in enumerate(eventos):
        try:
            linhas.append(processar(e, grade, frentes, i < capturar))
        except Exception as erro:  # um evento com falha de rede não derruba a triagem
            linhas.append({"id": e["id"], "erro": str(erro)[:200]})
        print(json.dumps(linhas[-1], ensure_ascii=False))
    saida = {"gerado_em": dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds"), "eventos": linhas}
    (SAIDA / nome).write_text(json.dumps(saida, ensure_ascii=False, indent=1), encoding="utf-8")

    bons = [l for l in linhas if "erro" not in l]
    com_data = [l for l in bons if l.get("imagens")]
    print(f"\n{len(bons)} eventos; {len(com_data)} com data na grade")
    for rotulo, teste in [
        ("imagem durante o evento", lambda l: l.get("imagem_durante_o_evento")),
        ("imagem depois do início", lambda l: l.get("dias_imagem_apos_inicio", -1) > 0),
        ("perímetro com menos de 20% de nuvem", lambda l: l["nuvem_no_perimetro"] < 0.2 and l["sem_imagem"] < 0.2),
        ("depois do início e sem nuvem", lambda l: l.get("dias_imagem_apos_inicio", -1) > 0 and l["nuvem_no_perimetro"] < 0.2 and l["sem_imagem"] < 0.2),
        ("com pixel de fogo ativo dentro do perímetro", lambda l: l["pixels_fogo_ativo_dentro"] > 0),
    ]:
        print(f"  {rotulo}: {sum(1 for l in bons if teste(l))}")


if __name__ == "__main__":
    main()
