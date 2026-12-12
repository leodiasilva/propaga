"""Recorta a imagem do Sentinel-2 de depois do fogo para cada evento da vitrine.

A cicatriz da vitrine era só um contorno; a imagem mostra a área queimada como o
satélite a viu. Para cada evento de `public/dados/reconstituicao/vitrine.json`,
procura no Earth Search (Element84) a cena do dia "depois" que a triagem usou,
recorta em volta da cicatriz e grava uma composição em falsa cor (B12, B8A e B4,
20 m), a mesma leitura da camada `sentinel_swir` do Painel do Fogo: o queimado
fica escuro e arroxeado, a vegetação viva fica verde.

Saída (publicada com a demo):
  public/dados/reconstituicao/imagens/<id>.jpg
  public/dados/reconstituicao/imagens/indice.json   (data da cena e os quatro cantos de cada recorte)

Licença: dados Copernicus Sentinel, de reprodução e distribuição livres, com o
aviso "Contém dados Copernicus Sentinel modificados [ano]" (docs/dados/fontes.md).

Uso:  python scripts/reconstituicao/montar_imagens.py
"""

import datetime as dt
import json
from pathlib import Path

import numpy as np
import rasterio
from PIL import Image
from rasterio.enums import Resampling
from rasterio.warp import transform, transform_bounds
from rasterio.windows import from_bounds

import triagem_sentinel as T

RAIZ = Path(__file__).resolve().parent.parent.parent
PUBLICO = RAIZ / "public" / "dados" / "reconstituicao"
MARGEM_GRAUS = 0.03  # cerca de 3 km em volta da cicatriz
# banda do Earth Search e a refletância que vira branco em cada canal (vermelho, verde, azul)
CANAIS = (("swir22", 0.40), ("nir08", 0.50), ("red", 0.25))
QUALIDADE_JPEG = 85


def caixa_da_cicatriz(id_evento):
    geojson = json.loads((PUBLICO / "cicatrizes" / f"{id_evento}.geojson").read_text(encoding="utf-8"))
    pontos = []
    for feicao in geojson["features"]:
        T.percorrer(feicao["geometry"]["coordinates"], pontos)
    xs = np.array(pontos)
    return [xs[:, 0].min() - MARGEM_GRAUS, xs[:, 1].min() - MARGEM_GRAUS, xs[:, 0].max() + MARGEM_GRAUS, xs[:, 1].max() + MARGEM_GRAUS]


def orbitas_da_triagem():
    """A órbita (grade MGRS) de cada evento aceito, se a triagem estiver em disco; sem ela, vale a primeira cena do dia."""
    orbitas = {}
    # a triagem da vitrine original e a dos maiores incêndios do ano (montar_maiores.py)
    for arquivo in [T.SAIDA / "triagem.json", *sorted(T.SAIDA.glob("triagem_maiores_*.json"))]:
        if arquivo.exists():
            orbitas.update({r["id"]: r.get("orbita") for r in json.loads(arquivo.read_text(encoding="utf-8")) if r.get("aceito")})
    return orbitas


def cena_do_dia(caixa, dia, orbita):
    d = dt.date.fromisoformat(dia)
    doDia = [i for i in T.cenas(caixa, d - dt.timedelta(days=1), d + dt.timedelta(days=1)) if i["properties"]["datetime"][:10] == dia]
    for item in doDia:
        if orbita is None or item["properties"].get("grid:code") == orbita:
            return item
    raise RuntimeError(f"cena de {dia} não encontrada")


def refletancia(item, banda, limites, forma):
    """A banda recortada, em refletância (0 a 1), na grade de 20 m do recorte."""
    ativo = item["assets"][banda]
    escala = (ativo.get("raster:bands") or [{}])[0]
    with rasterio.open(ativo["href"]) as r:
        janela = from_bounds(*limites, r.transform)
        dn = r.read(1, window=janela, out_shape=forma, resampling=Resampling.average).astype("float32")
    valor = dn * escala.get("scale", 0.0001) + escala.get("offset", 0.0)
    valor[dn == 0] = np.nan  # sem dado
    return valor


def recorte(item, caixa):
    with rasterio.open(item["assets"]["nir08"]["href"]) as r:
        crs = r.crs
        janela = from_bounds(*transform_bounds("EPSG:4326", crs, *caixa), r.transform).round_offsets().round_lengths()
        limites = rasterio.windows.bounds(janela, r.transform)
        forma = (int(janela.height), int(janela.width))
    canais = []
    for banda, branco in CANAIS:
        valor = refletancia(item, banda, limites, forma)
        canais.append(np.clip(np.nan_to_num(valor, nan=0.0) / branco, 0, 1) ** 0.8)
    rgb = (np.dstack(canais) * 255).astype("uint8")
    oeste, sul, leste, norte = limites
    # os quatro cantos do recorte (que é reto na projeção UTM da cena), em longitude e latitude
    lons, lats = transform(crs, "EPSG:4326", [oeste, leste, leste, oeste], [norte, norte, sul, sul])
    cantos = [[round(lon, 6), round(lat, 6)] for lon, lat in zip(lons, lats)]
    return rgb, cantos


def main():
    vitrine = json.loads((PUBLICO / "vitrine.json").read_text(encoding="utf-8"))["eventos"]
    orbitas = orbitas_da_triagem()
    pasta = PUBLICO / "imagens"
    pasta.mkdir(parents=True, exist_ok=True)
    indice = {}
    for evento in vitrine:
        id_evento = evento["id"]
        caixa = caixa_da_cicatriz(id_evento)
        item = cena_do_dia(caixa, evento["depois"], orbitas.get(id_evento))
        rgb, cantos = recorte(item, caixa)
        arquivo = pasta / f"{id_evento}.jpg"
        Image.fromarray(rgb).save(arquivo, quality=QUALIDADE_JPEG, optimize=True)
        indice[str(id_evento)] = {"arquivo": arquivo.name, "data": evento["depois"], "cena": item["id"], "cantos": cantos}
        print(f"{id_evento}: {item['id']} de {evento['depois']}, {rgb.shape[1]} x {rgb.shape[0]} px, {arquivo.stat().st_size // 1024} KB", flush=True)
    (pasta / "indice.json").write_text(
        json.dumps(
            {
                "gerado": dt.date.today().isoformat(),
                "fonte": "Copernicus Sentinel-2 L2A, pelo índice Earth Search (Element84)",
                "composicao": "falsa cor: B12, B8A e B4, a 20 m",
                "imagens": indice,
            },
            ensure_ascii=False,
            separators=(",", ":"),  # minificado, como todo .json de public/dados (src/peso.test.js confere)
        ),
        encoding="utf-8",
    )
    print(f"indice.json com {len(indice)} imagens")


if __name__ == "__main__":
    main()
