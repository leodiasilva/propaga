"""Junta os blocos PNG de combustível (e de altitude) em arquivos binários únicos.

A demo lê os blocos PNG de public/dados/combustivel/. A calibração roda no
Node e precisa ler janelas da grade muitas vezes; para isso este script grava
a grade inteira em dados/trabalho/combustivel.bin (um byte por célula, linha
a linha, a partir do canto noroeste) e copia o meta.json para o lado.

Uso:  python scripts/calibracao/montar_grade.py
Requer: numpy, pillow
"""

import json
import shutil
from pathlib import Path

import numpy as np
from PIL import Image

RAIZ = Path(__file__).resolve().parent.parent.parent
ORIGEM = RAIZ / "public" / "dados" / "combustivel"
DESTINO = RAIZ / "dados" / "trabalho"


def main():
    meta = json.loads((ORIGEM / "meta.json").read_text(encoding="utf-8"))
    b = meta["bloco"]
    grade = np.zeros((meta["linhas"], meta["colunas"]), dtype=np.uint8)
    for bl in range(meta["linhas"] // b):
        for bc in range(meta["colunas"] // b):
            arquivo = ORIGEM / f"c{bc}_l{bl}.png"
            if arquivo.exists():
                bloco = np.asarray(Image.open(arquivo), dtype=np.uint8) // meta["passoCinza"]
                # a derrubada do mapa de hoje volta a ser floresta: a calibração
                # aplica a derrubada datada de cada caso, sem olhar o futuro
                bloco[bloco == 5] = 2
                grade[bl * b : (bl + 1) * b, bc * b : (bc + 1) * b] = bloco
    DESTINO.mkdir(parents=True, exist_ok=True)
    grade.tofile(DESTINO / "combustivel.bin")
    shutil.copy(ORIGEM / "meta.json", DESTINO / "combustivel.meta.json")
    print(grade.shape, {int(k): int(n) for k, n in zip(*np.unique(grade, return_counts=True))})

    # altitude (TOPODATA), em float32 com NaN onde não há dado
    relevo = RAIZ / "public" / "dados" / "relevo"
    if (relevo / "meta.json").exists():
        altitude = np.full((meta["linhas"], meta["colunas"]), np.nan, dtype=np.float32)
        for bl in range(meta["linhas"] // b):
            for bc in range(meta["colunas"] // b):
                arquivo = relevo / f"c{bc}_l{bl}.png"
                if arquivo.exists():
                    rgb = np.asarray(Image.open(arquivo).convert("RGB"), dtype=np.float32)
                    bloco = np.where(rgb[..., 2] >= 128, rgb[..., 0] * 256 + rgb[..., 1], np.nan)
                    altitude[bl * b : (bl + 1) * b, bc * b : (bc + 1) * b] = bloco
        altitude.tofile(DESTINO / "altitude.bin")
        print("altitude:", f"{(~np.isnan(altitude)).mean() * 100:.0f}% com dado")


if __name__ == "__main__":
    main()
