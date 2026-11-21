"""Prepara a grade de combustível de Roraima a partir do ESA WorldCover.

Lê os blocos do WorldCover 2021 (10 m, CC BY 4.0) direto do repositório
público, converte cada classe de cobertura em classe de combustível e grava:

  public/dados/combustivel/meta.json       descrição da grade
  public/dados/combustivel/c{C}_l{L}.png   blocos de 500 x 500 células
  public/dados/combustivel/visao.png       imagem colorida para o mapa

A grade tem células de 0,001 grau (cerca de 111 m). Cada célula recebe a
classe de combustível mais frequente entre os pixels que a compõem, com uma
exceção: se um terço ou mais for água, a célula vira barreira, para que rios
mais estreitos que a célula não desapareçam.

Uso:  python scripts/preparar_combustivel.py
Requer: rasterio, numpy, pillow
"""

import json
from pathlib import Path

import numpy as np
import rasterio
from PIL import Image
from rasterio.enums import Resampling

ORIGEM = "https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_{bloco}_Map.tif"
SAIDA = Path(__file__).resolve().parent.parent / "public" / "dados" / "combustivel"

# Grade de saída
OESTE, NORTE = -66.0, 6.0  # canto noroeste (borda dos blocos do WorldCover)
CELULA = 0.001  # graus
BLOCOS_LON = [-66, -63, -60]  # borda oeste de cada bloco de 3 graus
BLOCOS_LAT = [3, 0, -3]  # borda sul de cada bloco, de norte para sul
CELULAS_POR_BLOCO_WC = 3000  # 3 graus / 0,001
SUB = 3  # pixels lidos por célula, em cada eixo (9 pixels por célula)
BLOCO_SAIDA = 500  # células por bloco PNG
PASSO_CINZA = 50  # valor gravado no PNG = classe * 50

# Classes de combustível (iguais às de src/motor/parametros.js)
NAO_QUEIMA, LAVRADO, FLORESTA, PASTO, CAMPO_UMIDO = 0, 1, 2, 3, 4

# WorldCover -> combustível
CONVERSAO = {
    10: FLORESTA,  # cobertura arbórea
    20: LAVRADO,  # arbustiva (savana arbustiva)
    30: LAVRADO,  # campo (savana de capim)
    40: PASTO,  # agricultura
    50: NAO_QUEIMA,  # área construída
    60: NAO_QUEIMA,  # solo exposto ou vegetação esparsa
    70: NAO_QUEIMA,  # neve e gelo
    80: NAO_QUEIMA,  # água permanente
    90: CAMPO_UMIDO,  # área úmida herbácea
    95: FLORESTA,  # mangue
    100: NAO_QUEIMA,  # musgo e líquen
}
AGUA_WC = 80

# Cores da imagem de visão geral (RGBA), por classe do WorldCover
CORES = {
    10: (47, 107, 58, 255),
    20: (196, 170, 84, 255),
    30: (226, 205, 120, 255),
    40: (190, 220, 130, 255),
    50: (120, 120, 120, 255),
    60: (200, 190, 175, 255),
    80: (95, 150, 210, 255),
    90: (110, 180, 160, 255),
    95: (30, 90, 70, 255),
}
VISAO_POR_BLOCO = 600  # pixels por bloco de 3 graus (0,005 grau por pixel)


def nome_bloco(lon, lat):
    ns = "N" if lat >= 0 else "S"
    return f"{ns}{abs(lat):02d}W{abs(lon):03d}"


def ler_bloco(lon, lat):
    """Devolve (combustível 3000x3000, visão 600x600 em classes do WorldCover)."""
    url = ORIGEM.format(bloco=nome_bloco(lon, lat))
    n = CELULAS_POR_BLOCO_WC * SUB
    with rasterio.open(url) as ds:
        bruto = ds.read(1, out_shape=(n, n), resampling=Resampling.nearest)
        visao = ds.read(1, out_shape=(VISAO_POR_BLOCO, VISAO_POR_BLOCO), resampling=Resampling.mode)

    tabela = np.zeros(256, dtype=np.uint8)
    for wc, classe in CONVERSAO.items():
        tabela[wc] = classe
    combustivel = tabela[bruto]

    c = CELULAS_POR_BLOCO_WC
    blocos = combustivel.reshape(c, SUB, c, SUB)
    contagem = np.stack([(blocos == k).sum(axis=(1, 3)) for k in range(5)])
    maioria = contagem.argmax(axis=0).astype(np.uint8)

    agua = (bruto == AGUA_WC).reshape(c, SUB, c, SUB).sum(axis=(1, 3))
    maioria[agua >= (SUB * SUB) / 3] = NAO_QUEIMA
    return maioria, visao


def main():
    SAIDA.mkdir(parents=True, exist_ok=True)
    colunas = len(BLOCOS_LON) * CELULAS_POR_BLOCO_WC
    linhas = len(BLOCOS_LAT) * CELULAS_POR_BLOCO_WC
    grade = np.zeros((linhas, colunas), dtype=np.uint8)
    visao = np.zeros((len(BLOCOS_LAT) * VISAO_POR_BLOCO, len(BLOCOS_LON) * VISAO_POR_BLOCO), dtype=np.uint8)

    with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN="EMPTY_DIR", GDAL_HTTP_MAX_RETRY="4"):
        for i, lat in enumerate(BLOCOS_LAT):
            for j, lon in enumerate(BLOCOS_LON):
                print("lendo", nome_bloco(lon, lat), flush=True)
                comb, vis = ler_bloco(lon, lat)
                c, v = CELULAS_POR_BLOCO_WC, VISAO_POR_BLOCO
                grade[i * c : (i + 1) * c, j * c : (j + 1) * c] = comb
                visao[i * v : (i + 1) * v, j * v : (j + 1) * v] = vis

    # blocos PNG em tons de cinza
    for antigo in SAIDA.glob("c*_l*.png"):
        antigo.unlink()
    total = 0
    for bl in range(linhas // BLOCO_SAIDA):
        for bc in range(colunas // BLOCO_SAIDA):
            parte = grade[bl * BLOCO_SAIDA : (bl + 1) * BLOCO_SAIDA, bc * BLOCO_SAIDA : (bc + 1) * BLOCO_SAIDA]
            arquivo = SAIDA / f"c{bc}_l{bl}.png"
            Image.fromarray(parte * PASSO_CINZA, mode="L").save(arquivo, optimize=True)
            total += arquivo.stat().st_size

    # imagem de visão geral
    rgba = np.zeros((*visao.shape, 4), dtype=np.uint8)
    for wc, cor in CORES.items():
        rgba[visao == wc] = cor
    Image.fromarray(rgba, mode="RGBA").save(SAIDA / "visao.png", optimize=True)

    meta = {
        "fonte": "ESA WorldCover 10 m 2021 v200 (CC BY 4.0)",
        "oeste": OESTE,
        "norte": NORTE,
        "celulaGraus": CELULA,
        "colunas": colunas,
        "linhas": linhas,
        "bloco": BLOCO_SAIDA,
        "passoCinza": PASSO_CINZA,
        "visao": {
            "arquivo": "visao.png",
            "leste": OESTE + colunas * CELULA,
            "sul": NORTE - linhas * CELULA,
        },
    }
    (SAIDA / "meta.json").write_text(json.dumps(meta, indent=2), encoding="utf-8")

    nomes = ["não queima", "lavrado", "floresta", "pasto", "campo úmido"]
    for k, nome in enumerate(nomes):
        print(f"{nome}: {(grade == k).mean() * 100:.1f}%")
    print(f"blocos: {total / 1e6:.1f} MB")


if __name__ == "__main__":
    main()
