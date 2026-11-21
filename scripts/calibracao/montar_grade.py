"""Junta os blocos PNG de combustível num único arquivo binário.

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
                grade[bl * b : (bl + 1) * b, bc * b : (bc + 1) * b] = bloco
    DESTINO.mkdir(parents=True, exist_ok=True)
    grade.tofile(DESTINO / "combustivel.bin")
    shutil.copy(ORIGEM / "meta.json", DESTINO / "combustivel.meta.json")
    print(grade.shape, {int(k): int(n) for k, n in zip(*np.unique(grade, return_counts=True))})


if __name__ == "__main__":
    main()
