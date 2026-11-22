"""Junta a cada caso de calibração os dias sem chuva e o Risco de Fogo do INPE
no centro do caso, no dia anterior ao início (hora de Boa Vista), para não
usar chuva que caiu depois do fogo.

Entrada: dados/trabalho/casos.ndjson e dados/brutos/inpe/{ndsc,rf}/ (de
scripts/baixar_risco_fogo.py).
Saída: dados/trabalho/dias_sem_chuva_casos.json ({id: dias}) e
dados/trabalho/risco_fogo_casos.json ({id: risco de 0 a 1}).
"""

import datetime as dt
import json
from pathlib import Path

import numpy as np

RAIZ = Path(__file__).resolve().parent.parent.parent
TRABALHO = RAIZ / "dados" / "trabalho"
INPE = RAIZ / "dados" / "brutos" / "inpe"


class Camada:
    def __init__(self, nome):
        self.pasta = INPE / nome
        grade = json.loads((self.pasta / "grade.json").read_text())
        self.lat = np.array(grade["lat"])
        self.lon = np.array(grade["lon"])
        self.cache = {}

    def valor(self, dia, lat, lon):
        if dia not in self.cache:
            arquivo = self.pasta / f"{dia:%Y%m%d}.npz"
            self.cache[dia] = np.load(arquivo)["dados"] if arquivo.exists() else None
        dados = self.cache[dia]
        if dados is None:
            return None
        i = int(np.abs(self.lat - lat).argmin())
        j = int(np.abs(self.lon - lon).argmin())
        return dados[i, j]


def main():
    ndsc = Camada("ndsc")
    rf = Camada("rf") if (INPE / "rf" / "grade.json").exists() else None
    dias, riscos = {}, {}
    with open(TRABALHO / "casos.ndjson", encoding="utf-8") as f:
        for linha in f:
            if not linha.strip():
                continue
            caso = json.loads(linha)
            inicio = dt.datetime.fromisoformat(caso["inicio"].replace("Z", "+00:00"))
            dia = (inicio - dt.timedelta(hours=4)).date() - dt.timedelta(days=1)
            lat, lon = caso["centro"]["lat"], caso["centro"]["lon"]
            v = ndsc.valor(dia, lat, lon)
            if v is not None and v >= 0:
                dias[caso["id"]] = int(v)
            if rf is not None:
                r = rf.valor(dia, lat, lon)
                if r is not None and r != 255:
                    riscos[caso["id"]] = round(float(r) / 250, 3)
    (TRABALHO / "dias_sem_chuva_casos.json").write_text(json.dumps(dias))
    (TRABALHO / "risco_fogo_casos.json").write_text(json.dumps(riscos))
    print(f"dias sem chuva em {len(dias)} casos; risco de fogo em {len(riscos)}")


if __name__ == "__main__":
    main()
