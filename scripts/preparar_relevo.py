"""Prepara a grade de altitude de Roraima a partir do TOPODATA (INPE).

O TOPODATA é o relevo do Brasil a 30 m, derivado do SRTM, publicado no
Brazil Data Cube em blocos otimizados para leitura remota (licença CC BY 4.0).
Este script lê a altitude (ZN) dos blocos que cobrem a grade de combustível,
na pirâmide de 4 vezes (cerca de 120 m), e reprojeta para a mesma grade de
0,001 grau. Fora do Brasil não há TOPODATA: lá a altitude fica sem valor e o
motor trata o terreno como plano.

Saída, em public/dados/relevo/:
  c{C}_l{L}.png   blocos de 500 x 500 células, altitude em metros codificada
                  em RGB: valor = R * 256 + G, com B = 255 onde há dado e
                  B = 0 onde não há
  meta.json       descrição da grade

Uso:  python scripts/preparar_relevo.py
Requer: rasterio, numpy, pillow
"""

import json
import urllib.request
from pathlib import Path

import numpy as np
import rasterio
from PIL import Image
from rasterio.enums import Resampling
from rasterio.transform import from_origin
from rasterio.warp import reproject

RAIZ = Path(__file__).resolve().parent.parent
SAIDA = RAIZ / "public" / "dados" / "relevo"
META_COMBUSTIVEL = RAIZ / "public" / "dados" / "combustivel" / "meta.json"
STAC = "https://data.inpe.br/bdc/stac/v1/search?collections=topodata-1&limit=200&bbox="
PIRAMIDE = 1  # índice da pirâmide do arquivo: 0 = 60 m, 1 = 120 m
SEM_DADO = -9999.0


def main():
    meta = json.loads(META_COMBUSTIVEL.read_text(encoding="utf-8"))
    g = meta["celulaGraus"]
    oeste, norte = meta["oeste"], meta["norte"]
    leste = oeste + meta["colunas"] * g
    sul = norte - meta["linhas"] * g
    destino = np.full((meta["linhas"], meta["colunas"]), np.nan, dtype=np.float32)
    transformacao = from_origin(oeste, norte, g, g)

    with urllib.request.urlopen(f"{STAC}{oeste},{sul},{leste},{norte}", timeout=120) as resposta:
        itens = json.loads(resposta.read().decode("utf-8"))["features"]
    print(len(itens), "blocos do TOPODATA", flush=True)

    with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN="EMPTY_DIR", GDAL_HTTP_MAX_RETRY="4"):
        for n, item in enumerate(itens, 1):
            url = item["assets"]["ZN"]["href"]
            with rasterio.open(url, overview_level=PIRAMIDE) as ds:
                origem = ds.read(1)
                parte = np.full_like(destino, np.nan)
                reproject(
                    origem,
                    parte,
                    src_transform=ds.transform,
                    src_crs=ds.crs,
                    src_nodata=SEM_DADO,
                    dst_transform=transformacao,
                    dst_crs="EPSG:4326",
                    dst_nodata=np.nan,
                    resampling=Resampling.bilinear,
                )
            tem = ~np.isnan(parte)
            destino[tem] = parte[tem]
            print(f"{n}/{len(itens)} {item['id']}", flush=True)

    SAIDA.mkdir(parents=True, exist_ok=True)
    for antigo in SAIDA.glob("c*_l*.png"):
        antigo.unlink()
    b = meta["bloco"]
    total = 0
    blocos = 0
    for bl in range(meta["linhas"] // b):
        for bc in range(meta["colunas"] // b):
            parte = destino[bl * b : (bl + 1) * b, bc * b : (bc + 1) * b]
            if np.isnan(parte).all():
                continue  # bloco inteiro fora do Brasil: o navegador trata como plano
            tem = ~np.isnan(parte)
            valor = np.where(tem, np.clip(np.round(parte), 0, 65535), 0).astype(np.uint16)
            rgb = np.zeros((b, b, 3), dtype=np.uint8)
            rgb[..., 0] = valor >> 8
            rgb[..., 1] = valor & 255
            rgb[..., 2] = np.where(tem, 255, 0)
            arquivo = SAIDA / f"c{bc}_l{bl}.png"
            Image.fromarray(rgb, mode="RGB").save(arquivo, optimize=True)
            total += arquivo.stat().st_size
            blocos += 1

    (SAIDA / "meta.json").write_text(
        json.dumps(
            {
                "fonte": "TOPODATA (INPE), altitude derivada do SRTM, CC BY 4.0",
                "oeste": oeste,
                "norte": norte,
                "celulaGraus": g,
                "colunas": meta["colunas"],
                "linhas": meta["linhas"],
                "bloco": b,
                "codificacao": "altitude = R * 256 + G; B = 255 com dado, 0 sem dado",
            },
            ensure_ascii=False,
            separators=(",", ":"),  # minificado, como todo .json de public/dados (src/peso.test.js confere)
        ),
        encoding="utf-8",
    )
    valido = destino[~np.isnan(destino)]
    print(f"{blocos} blocos, {total / 1e6:.1f} MB; altitude de {valido.min():.0f} a {valido.max():.0f} m")
    print(f"cobertura: {(~np.isnan(destino)).mean() * 100:.0f}% da grade")


if __name__ == "__main__":
    main()
