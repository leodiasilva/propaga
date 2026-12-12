"""Monta a cicatriz de cada evento da vitrine da reconstituição.

Lê o resultado da triagem (`triagem_sentinel.py`, regra da ADR 0006), refaz a
diferença de NBR do par de cenas aceito e vetoriza a cicatriz:

  - queimou: diferença de NBR acima de 0,10 em pixel válido;
  - o que ficou sob nuvem ou sombra, dentro de 400 m do perímetro do Censipam,
    entra na cicatriz: o fogo não pode ser impedido de andar onde a imagem não vê;
  - fecha furos pequenos, tira manchas de menos de 2 ha e simplifica a 30 m.

Saída (publicada com a demo; o recorte da cena de depois do fogo é feito por `montar_imagens.py`):
  public/dados/reconstituicao/cicatrizes/<id>.geojson
  public/dados/reconstituicao/vitrine.json

Uso:  python scripts/reconstituicao/montar_vitrine.py
"""

import datetime as dt
import json
from pathlib import Path

import numpy as np
from rasterio.features import rasterize, shapes
from rasterio.warp import transform_geom
from scipy.ndimage import binary_closing, binary_dilation, label
from shapely.geometry import mapping, shape
from shapely.ops import unary_union

import triagem_sentinel as T

RAIZ = Path(__file__).resolve().parent.parent.parent
TRIAGEM = T.SAIDA / "triagem.json"
PUBLICO = RAIZ / "public" / "dados" / "reconstituicao"
LIMIAR = T.LIMIARES[0]
PIXEL_M = 20
FOLGA_PIXELS = 20  # 400 m, o buffer do Censipam em torno de cada foco
MIN_PIXELS = 50  # 2 ha
SIMPLIFICAR_M = 30


def cena_do_dia(caixa, dia, orbita, antes):
    d = dt.date.fromisoformat(dia)
    de, ate = (d - dt.timedelta(days=1), d + dt.timedelta(days=1))
    for item in T.cenas(caixa, de, ate):
        if item["properties"]["datetime"][:10] == dia and item["properties"].get("grid:code") == orbita:
            return item
    raise RuntimeError(f"cena de {dia} ({orbita}) não encontrada")


def arredondar(coords, casas=5):
    if isinstance(coords[0], (int, float)):
        return [round(c, casas) for c in coords]
    return [arredondar(c, casas) for c in coords]


def cicatriz(evento, registro):
    caixa = evento["caixa"]
    antes = cena_do_dia(caixa, registro["antes"], registro["orbita"], True)
    depois = cena_do_dia(caixa, registro["depois"], registro["orbita"], False)
    nbr_a, transform, crs = T.ler(antes, caixa)
    nbr_p, _, _ = T.ler(depois, caixa)
    dnbr = nbr_a - nbr_p
    validos = ~np.isnan(dnbr)
    geometria = transform_geom("EPSG:4326", crs, evento["geometria"])
    perimetro = rasterize([(geometria, 1)], out_shape=dnbr.shape, transform=transform).astype(bool)
    perto = binary_dilation(perimetro, iterations=FOLGA_PIXELS)

    queimou = (dnbr > LIMIAR) & validos
    cega = ~validos & perto  # nuvem, sombra ou sem dado: o fogo pode ter passado
    mascara = binary_closing(queimou | cega, iterations=3) & perto
    rotulos, quantos = label(mascara)
    tamanhos = np.bincount(rotulos.ravel())
    for i in range(1, quantos + 1):
        if tamanhos[i] < MIN_PIXELS:
            mascara[rotulos == i] = False

    poligonos = [shape(g) for g, valor in shapes(mascara.astype("uint8"), mask=mascara, transform=transform) if valor == 1]
    unida = unary_union(poligonos).buffer(0).simplify(SIMPLIFICAR_M)
    area_ha = unida.area / 10000
    saida = transform_geom(crs, "EPSG:4326", mapping(unida))
    saida["coordinates"] = arredondar(saida["coordinates"])
    return saida, round(area_ha), float(queimou.sum() * PIXEL_M**2 / 10000), float(cega[perimetro].mean())


def main():
    triagem = json.loads(TRIAGEM.read_text(encoding="utf-8"))
    aceitos = [r for r in triagem if r.get("aceito")]
    print(f"{len(aceitos)} eventos aceitos na triagem; lendo os candidatos…", flush=True)
    eventos = {e["id"]: e for e in T.candidatos(60, "2024-01", "2026-10")}
    (PUBLICO / "cicatrizes").mkdir(parents=True, exist_ok=True)
    indice = []
    for r in sorted(aceitos, key=lambda r: r["inicio"]):
        evento = eventos[r["id"]]
        geo, area_ha, detectada_ha, cega = cicatriz(evento, r)
        feicao = {
            "type": "Feature",
            "geometry": geo,
            "properties": {
                "fonte": "sentinel-2",
                "antes": r["antes"],
                "depois": r["depois"],
                "limiar": LIMIAR,
                "validos": r["validos"],
                "areaHa": area_ha,
            },
        }
        arquivo = PUBLICO / "cicatrizes" / f"{r['id']}.geojson"
        arquivo.write_text(json.dumps({"type": "FeatureCollection", "features": [feicao]}, separators=(",", ":")), encoding="utf-8")
        indice.append({k: r[k] for k in ("id", "inicio", "fim", "ha", "passagens", "antes", "depois", "validos")})
        print(f"{r['id']}: cicatriz de {area_ha} ha (detectada {detectada_ha:.0f} ha; {100 * cega:.0f}% do perímetro sem imagem), {arquivo.stat().st_size // 1024} KB", flush=True)
    (PUBLICO / "vitrine.json").write_text(
        # minificado, como todo .json de public/dados (src/peso.test.js confere)
        json.dumps({"gerado": dt.date.today().isoformat(), "regra": "ADR 0006", "eventos": indice}, ensure_ascii=False, separators=(",", ":")),
        encoding="utf-8",
    )
    print(f"vitrine.json com {len(indice)} eventos")


if __name__ == "__main__":
    main()
