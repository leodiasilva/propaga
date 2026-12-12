"""Prepara a grade de combustível de Roraima.

Dentro do Brasil usa o MapBiomas (coleção 11, 2025, 30 m), que separa pasto
de campo nativo. Fora do Brasil, onde o MapBiomas não tem dado, usa o ESA
WorldCover (2021, 10 m), para o fogo não parar artificialmente na fronteira.

Entradas:
  MAPBIOMAS-EXPORT/mapbiomas_brazil-collection_11_0-coverage-rr-2025.tif
      exportado pelo toolkit do MapBiomas no Google Earth Engine (fora do git)
  ESA WorldCover, lido direto do repositório público

Saídas, em public/dados/combustivel/:
  meta.json         descrição da grade
  c{C}_l{L}.png     blocos de 500 x 500 células
  visao.png         imagem colorida para o mapa (depois, node scripts/compactar_visao.mjs
                    regrava a imagem com paleta, sem mudar nenhum pixel)

A grade tem células de 0,001 grau (cerca de 111 m). Cada célula recebe a
classe de combustível mais frequente entre os 9 pontos amostrados nela, com
uma exceção: se um terço ou mais for água, a célula vira barreira, para que
rios mais estreitos que a célula não desapareçam.

Uso:  python scripts/preparar_combustivel.py
Requer: rasterio, numpy, pillow
"""

import json
from pathlib import Path

import numpy as np
import rasterio
from PIL import Image
from rasterio.enums import Resampling
from rasterio.windows import from_bounds

RAIZ = Path(__file__).resolve().parent.parent
MAPBIOMAS = RAIZ / "MAPBIOMAS-EXPORT" / "mapbiomas_brazil-collection_11_0-coverage-rr-2025.tif"
WORLDCOVER = "https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_{bloco}_Map.tif"
SAIDA = RAIZ / "public" / "dados" / "combustivel"

# Grade de saída
OESTE, NORTE = -66.0, 6.0  # canto noroeste (borda dos blocos do WorldCover)
CELULA = 0.001  # graus
BLOCOS_LON = [-66, -63, -60]  # borda oeste de cada bloco de 3 graus
BLOCOS_LAT = [3, 0, -3]  # borda sul de cada bloco, de norte para sul
CELULAS_POR_BLOCO = 3000  # 3 graus / 0,001
SUB = 3  # pontos amostrados por célula, em cada eixo (9 por célula)
BLOCO_SAIDA = 500  # células por bloco PNG
PASSO_CINZA = 50  # valor gravado no PNG = classe * 50

# Classes de combustível (iguais às de src/motor/parametros.js)
NAO_QUEIMA, LAVRADO, FLORESTA, PASTO, CAMPO_UMIDO, DERRUBADA = 0, 1, 2, 3, 4, 5
N_CLASSES = 5  # classes vindas dos mapas de cobertura; a derrubada entra depois

# Derrubada recente: floresta com corte raso (DETER ou PRODES) nos últimos meses.
# O mapa datado vem de scripts/preparar_desmatamento.py.
DERRUBADA_BIN = RAIZ / "dados" / "trabalho" / "derrubada.bin"
MESES_DE_DERRUBADA = 24

# MapBiomas coleção 11 -> combustível
DE_MAPBIOMAS = {
    3: FLORESTA,  # formação florestal
    4: LAVRADO,  # formação savânica (savana arborizada)
    6: FLORESTA,  # floresta alagável
    9: FLORESTA,  # silvicultura
    11: CAMPO_UMIDO,  # campo alagado e área pantanosa
    12: LAVRADO,  # formação campestre (campo nativo)
    15: PASTO,  # pastagem plantada
    21: PASTO,  # mosaico de usos
    24: NAO_QUEIMA,  # área urbana
    25: NAO_QUEIMA,  # outras áreas não vegetadas
    29: NAO_QUEIMA,  # afloramento rochoso
    30: NAO_QUEIMA,  # mineração
    31: NAO_QUEIMA,  # aquicultura
    33: NAO_QUEIMA,  # rio, lago e oceano
    35: PASTO,  # dendê
    39: PASTO,  # soja
    41: PASTO,  # outras lavouras temporárias
}
AGUA_MAPBIOMAS = (31, 33)

# WorldCover -> combustível (só fora do Brasil)
DE_WORLDCOVER = {
    10: FLORESTA,  # cobertura arbórea
    20: LAVRADO,  # arbustiva
    30: LAVRADO,  # campo
    40: PASTO,  # agricultura
    50: NAO_QUEIMA,  # área construída
    60: NAO_QUEIMA,  # solo exposto
    70: NAO_QUEIMA,  # neve e gelo
    80: NAO_QUEIMA,  # água permanente
    90: CAMPO_UMIDO,  # área úmida herbácea
    95: FLORESTA,  # mangue
    100: NAO_QUEIMA,  # musgo e líquen
}
AGUA_WORLDCOVER = (80,)

# Cores da imagem de visão geral (RGBA)
COR_DA_CLASSE = {
    LAVRADO: (226, 205, 120, 255),
    FLORESTA: (47, 107, 58, 255),
    PASTO: (190, 214, 110, 255),
    CAMPO_UMIDO: (110, 180, 160, 255),
    DERRUBADA: (181, 101, 29, 255),
    NAO_QUEIMA: (150, 150, 150, 255),
}
COR_DA_AGUA = (95, 150, 210, 255)
VISAO_POR_BLOCO = 600  # pixels por bloco de 3 graus (0,005 grau por pixel)


def tabela(conversao):
    t = np.zeros(256, dtype=np.uint8)
    for origem, classe in conversao.items():
        t[origem] = classe
    return t


def nome_bloco(lon, lat):
    ns = "N" if lat >= 0 else "S"
    return f"{ns}{abs(lat):02d}W{abs(lon):03d}"


def ler_bloco(lon, lat, mapbiomas):
    """Devolve (combustível e máscara de água na grade fina, fração do bloco vinda do MapBiomas)."""
    n = CELULAS_POR_BLOCO * SUB

    with rasterio.open(WORLDCOVER.format(bloco=nome_bloco(lon, lat))) as wc:
        bruto_wc = wc.read(1, out_shape=(n, n), resampling=Resampling.nearest)
    combustivel = tabela(DE_WORLDCOVER)[bruto_wc]
    agua = np.isin(bruto_wc, AGUA_WORLDCOVER)

    # MapBiomas na mesma janela; fora do arquivo ou fora do Brasil vem 0
    janela = from_bounds(lon, lat, lon + 3, lat + 3, mapbiomas.transform)
    bruto_mb = mapbiomas.read(
        1, window=janela, out_shape=(n, n), resampling=Resampling.nearest, boundless=True, fill_value=0
    )
    tem_mb = bruto_mb != 0
    combustivel[tem_mb] = tabela(DE_MAPBIOMAS)[bruto_mb][tem_mb]
    agua[tem_mb] = np.isin(bruto_mb, AGUA_MAPBIOMAS)[tem_mb]
    return combustivel, agua, float(tem_mb.mean())


def reduzir(combustivel, agua, fator):
    """Classe mais frequente em blocos de fator x fator; água acima de 1/3 vira barreira."""
    c = combustivel.shape[0] // fator
    blocos = combustivel.reshape(c, fator, c, fator)
    contagem = np.stack([(blocos == k).sum(axis=(1, 3)) for k in range(N_CLASSES)])
    maioria = contagem.argmax(axis=0).astype(np.uint8)
    fracao_agua = agua.reshape(c, fator, c, fator).mean(axis=(1, 3))
    maioria[fracao_agua >= 1 / 3] = NAO_QUEIMA
    return maioria, fracao_agua >= 1 / 3


def main():
    SAIDA.mkdir(parents=True, exist_ok=True)
    colunas = len(BLOCOS_LON) * CELULAS_POR_BLOCO
    linhas = len(BLOCOS_LAT) * CELULAS_POR_BLOCO
    grade = np.zeros((linhas, colunas), dtype=np.uint8)
    v = VISAO_POR_BLOCO
    visao = np.zeros((len(BLOCOS_LAT) * v, len(BLOCOS_LON) * v, 4), dtype=np.uint8)
    do_mapbiomas = []

    with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN="EMPTY_DIR", GDAL_HTTP_MAX_RETRY="4"):
        with rasterio.open(MAPBIOMAS) as mapbiomas:
            for i, lat in enumerate(BLOCOS_LAT):
                for j, lon in enumerate(BLOCOS_LON):
                    combustivel, agua, fracao = ler_bloco(lon, lat, mapbiomas)
                    print(f"{nome_bloco(lon, lat)}: {fracao * 100:.0f}% do MapBiomas", flush=True)
                    do_mapbiomas.append(fracao)

                    c = CELULAS_POR_BLOCO
                    grade[i * c : (i + 1) * c, j * c : (j + 1) * c], _ = reduzir(combustivel, agua, SUB)

                    classes_v, agua_v = reduzir(combustivel, agua, combustivel.shape[0] // v)
                    cores = np.zeros((v, v, 4), dtype=np.uint8)
                    for classe, cor in COR_DA_CLASSE.items():
                        cores[classes_v == classe] = cor
                    cores[agua_v] = COR_DA_AGUA
                    visao[i * v : (i + 1) * v, j * v : (j + 1) * v] = cores

    # floresta cortada recentemente vira derrubada (grade e imagem do mapa)
    if DERRUBADA_BIN.exists():
        import time

        corte = np.fromfile(DERRUBADA_BIN, dtype=np.uint16).reshape(linhas, colunas)
        hoje = time.gmtime()
        mes_atual = (hoje.tm_year - 2000) * 12 + hoje.tm_mon
        recente = (corte > 0) & (mes_atual - corte.astype(np.int32) <= MESES_DE_DERRUBADA) & (grade == FLORESTA)
        grade[recente] = DERRUBADA
        fator = colunas // visao.shape[1]
        recente_v = recente.reshape(visao.shape[0], fator, visao.shape[1], fator).mean(axis=(1, 3)) >= 0.5
        visao[recente_v] = COR_DA_CLASSE[DERRUBADA]
        print(f"derrubada recente (até {MESES_DE_DERRUBADA} meses): {recente.sum()} células")

    for antigo in SAIDA.glob("c*_l*.png"):
        antigo.unlink()
    total = 0
    for bl in range(linhas // BLOCO_SAIDA):
        for bc in range(colunas // BLOCO_SAIDA):
            parte = grade[bl * BLOCO_SAIDA : (bl + 1) * BLOCO_SAIDA, bc * BLOCO_SAIDA : (bc + 1) * BLOCO_SAIDA]
            arquivo = SAIDA / f"c{bc}_l{bl}.png"
            Image.fromarray(parte * PASSO_CINZA, mode="L").save(arquivo, optimize=True)
            total += arquivo.stat().st_size

    Image.fromarray(visao, mode="RGBA").save(SAIDA / "visao.png", optimize=True)
    print("visao.png gravada em RGBA: rode agora  node scripts/compactar_visao.mjs  (mesmos pixels, metade do tamanho)")

    meta = {
        "fonte": "MapBiomas coleção 11 (2025) no Brasil; ESA WorldCover 2021 fora do Brasil; derrubada recente do DETER e PRODES (INPE)",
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
    # sem espaços nem quebras de linha: os .json de public/dados vão minificados (src/peso.test.js confere)
    (SAIDA / "meta.json").write_text(json.dumps(meta, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

    nomes = ["nao queima", "lavrado", "floresta", "pasto", "campo umido", "derrubada"]
    for k, nome in enumerate(nomes):
        print(f"{nome}: {(grade == k).mean() * 100:.1f}%")
    print(f"MapBiomas cobre {np.mean(do_mapbiomas) * 100:.0f}% da grade")
    print(f"blocos: {total / 1e6:.1f} MB")


if __name__ == "__main__":
    main()
