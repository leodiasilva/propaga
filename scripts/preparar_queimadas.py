"""Prepara o mapa de queimadas datadas (mês da última queima) de Roraima.

Lê as cicatrizes mensais do Monitor do Fogo (MapBiomas, Sentinel-2, 30 m),
exportadas do Google Earth Engine por scripts/gee/exportar_fogo_mensal.js (um
GeoTIFF por ano; cada pixel guarda em bits os meses em que queimou), e grava,
para cada célula da grade de combustível (0,001 grau), os meses das queimas
mais recentes. Capim queimado há pouco tem pouca carga: o fogo seguinte anda
mais devagar ou não passa.

A célula conta como queimada num mês quando a maioria dos 9 pontos amostrados
nela (3 x 3, como na grade de combustível) queimou naquele mês.

Saídas:
  dados/trabalho/queimadas.bin        uint8, CAMADAS grades de 9000 x 9000:
                                      a camada k guarda a (k+1)-ésima queima
                                      mais recente da célula, em meses desde
                                      dezembro de 2019 (1 = jan/2020; 0 = nada).
                                      A calibração usa várias camadas para que
                                      cada caso veja só queimas anteriores a ele.
  dados/trabalho/queimadas.meta.json  descrição
  public/dados/queimada/              (com --publicar) blocos PNG de 500 x 500
                                      com a queima mais recente, para a demo

Uso:  python scripts/preparar_queimadas.py [--publicar]
Requer: rasterio, numpy, pillow
"""

import json
import sys
from pathlib import Path

import numpy as np
import rasterio
from PIL import Image
from rasterio.windows import Window

RAIZ = Path(__file__).resolve().parent.parent
META = RAIZ / "public" / "dados" / "combustivel" / "meta.json"
ENTRADA = RAIZ / "MAPBIOMAS-EXPORT" / "mapbiomas_fogo_meses_rr_{ano}.tif"
SAIDA = RAIZ / "dados" / "trabalho" / "queimadas.bin"
SAIDA_META = RAIZ / "dados" / "trabalho" / "queimadas.meta.json"
PUBLICO = RAIZ / "public" / "dados" / "queimada"
ANOS = list(range(2020, 2027))
CAMADAS = 10  # queimas mais recentes guardadas por célula
SUB = 3  # pontos por célula, em cada eixo
MAIORIA = 5  # de 9 pontos
FAIXA = 250  # linhas de células por passada


def mes_indice(ano, mes):
    return (ano - ANOS[0]) * 12 + mes


def main():
    publicar = "--publicar" in sys.argv
    meta = json.loads(META.read_text(encoding="utf-8"))
    g = meta["celulaGraus"]
    linhas, colunas = meta["linhas"], meta["colunas"]
    camadas = np.zeros((CAMADAS, linhas, colunas), dtype=np.uint8)
    n_queimas = np.zeros((linhas, colunas), dtype=np.uint8)
    ultimo_mes = 0

    fontes = [rasterio.open(str(ENTRADA).format(ano=ano)) for ano in ANOS]
    ref = fontes[0]
    for f in fontes[1:]:
        assert f.transform == ref.transform and f.shape == ref.shape, "anos com grades diferentes"
    t = ref.transform
    px, oeste_tif, norte_tif = t.a, t.c, t.f
    alto_tif, largo_tif = ref.height, ref.width

    # células da grade de combustível que o arquivo cobre
    c0 = max(0, int(np.floor((oeste_tif - meta["oeste"]) / g)))
    c1 = min(colunas, int(np.ceil((oeste_tif + largo_tif * px - meta["oeste"]) / g)))
    l0 = max(0, int(np.floor((meta["norte"] - norte_tif) / g)))
    l1 = min(linhas, int(np.ceil((meta["norte"] - (norte_tif - alto_tif * abs(t.e))) / g)))
    sub = (np.arange(SUB) + 0.5) / SUB
    lon = meta["oeste"] + (np.arange(c0, c1)[:, None] + sub[None, :]).ravel() * g
    col_tif = np.floor((lon - oeste_tif) / px).astype(np.int64)
    col_ok = (col_tif >= 0) & (col_tif < largo_tif)
    col_tif = np.clip(col_tif, 0, largo_tif - 1)
    print(f"células cobertas: colunas {c0}-{c1}, linhas {l0}-{l1}", flush=True)

    for la in range(l0, l1, FAIXA):
        lb = min(l1, la + FAIXA)
        lat = meta["norte"] - (np.arange(la, lb)[:, None] + sub[None, :]).ravel() * g
        lin_tif = np.floor((norte_tif - lat) / abs(t.e)).astype(np.int64)
        lin_ok = (lin_tif >= 0) & (lin_tif < alto_tif)
        lin_tif = np.clip(lin_tif, 0, alto_tif - 1)
        r0, r1 = int(lin_tif.min()), int(lin_tif.max()) + 1
        valido = lin_ok[:, None] & col_ok[None, :]
        # meses queimados, do mais novo ao mais antigo
        por_mes = []
        for ano, fonte in zip(ANOS, fontes):
            bloco = fonte.read(1, window=Window(0, r0, largo_tif, r1 - r0))
            amostra = bloco[(lin_tif - r0)[:, None], col_tif[None, :]]
            amostra[~valido] = 0
            for mes in range(1, 13):
                q = ((amostra >> (mes - 1)) & 1).astype(np.uint8)
                n = q.reshape(lb - la, SUB, c1 - c0, SUB).sum(axis=(1, 3))
                queimou = n >= MAIORIA
                if queimou.any():
                    ultimo_mes = max(ultimo_mes, mes_indice(ano, mes))
                por_mes.append((mes_indice(ano, mes), queimou))
        k = np.zeros((lb - la, c1 - c0), dtype=np.uint8)
        alvo = camadas[:, la:lb, c0:c1]
        for indice, queimou in sorted(por_mes, key=lambda p: -p[0]):
            for camada in range(CAMADAS):
                sel = queimou & (k == camada)
                alvo[camada][sel] = indice
            k[queimou] = np.minimum(k[queimou] + 1, 255)
        n_queimas[la:lb, c0:c1] = k
        print(f"linhas {la}-{lb}: {int((k > 0).sum())} células com queima", flush=True)

    for f in fontes:
        f.close()
    SAIDA.parent.mkdir(parents=True, exist_ok=True)
    camadas.tofile(SAIDA)
    valores, contagem = np.unique(n_queimas[n_queimas > 0], return_counts=True)
    distribuicao = {int(v): int(c) for v, c in zip(valores, contagem)}
    print("células por número de queimas desde 2020:", distribuicao)
    perdidas = int(sum(c for v, c in distribuicao.items() if v > CAMADAS))
    print(f"células com mais de {CAMADAS} queimas (as mais antigas ficam de fora): {perdidas}")
    ultimo = f"{ANOS[0] + (ultimo_mes - 1) // 12}-{(ultimo_mes - 1) % 12 + 1:02d}"
    descricao = {
        "fonte": "MapBiomas, Monitor do Fogo (cicatrizes mensais, Sentinel-2, 30 m), 2020 a " + ultimo,
        "oeste": meta["oeste"],
        "norte": meta["norte"],
        "celulaGraus": g,
        "colunas": colunas,
        "linhas": linhas,
        "camadas": CAMADAS,
        "mesBase": "2019-12",
        "ultimoMes": ultimo,
        "queimasPorCelula": distribuicao,
    }
    SAIDA_META.write_text(json.dumps(descricao, indent=2, ensure_ascii=False), encoding="utf-8")

    if publicar:
        PUBLICO.mkdir(parents=True, exist_ok=True)
        for antigo in PUBLICO.glob("c*_l*.png"):
            antigo.unlink()
        b = meta["bloco"]
        total = 0
        for bl in range(linhas // b):
            for bc in range(colunas // b):
                parte = camadas[0, bl * b : (bl + 1) * b, bc * b : (bc + 1) * b]
                if not parte.any():
                    continue  # bloco ausente = sem queima registrada
                arquivo = PUBLICO / f"c{bc}_l{bl}.png"
                Image.fromarray(parte, mode="L").save(arquivo, optimize=True)
                total += arquivo.stat().st_size
        publico = {k: v for k, v in descricao.items() if k not in ("camadas", "queimasPorCelula")}
        publico.update({"bloco": b, "passoCinza": 1})
        # minificado, como todo .json de public/dados (src/peso.test.js confere)
        (PUBLICO / "meta.json").write_text(json.dumps(publico, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        print(f"blocos publicados: {total / 1e6:.1f} MB")


if __name__ == "__main__":
    main()
