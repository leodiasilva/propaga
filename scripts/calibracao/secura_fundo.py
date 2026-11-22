"""Em quantos dias sem chuva o fogo aparece, comparado com o fundo?

Para cada classe da frente, compara a distribuição dos dias sem chuva no dia
dos casos de fogo com a distribuição de fundo: os dias sem chuva nos mesmos
locais, em todos os dias com dado do INPE. A razão entre as duas (casos ÷
fundo) diz quanto mais provável é ver fogo naquela faixa de secura. Controla o
local, porque o fundo usa os mesmos pontos.

Entrada: secura_casos.json (de secura.mjs), dias_sem_chuva_casos.json,
casos.ndjson e dados/brutos/inpe/ndsc/.
Saída: dados/trabalho/secura_fundo.json e tabela no terminal.
"""

import json
from pathlib import Path

import numpy as np

RAIZ = Path(__file__).resolve().parent.parent.parent
TRABALHO = RAIZ / "dados" / "trabalho"
NDSC = RAIZ / "dados" / "brutos" / "inpe" / "ndsc"
FAIXAS = [(0, 0), (1, 3), (4, 7), (8, 15), (16, 30), (31, 999)]


def main():
    casos = json.loads((TRABALHO / "secura_casos.json").read_text())
    dias = json.loads((TRABALHO / "dias_sem_chuva_casos.json").read_text())
    centros = {}
    with open(TRABALHO / "casos.ndjson", encoding="utf-8") as f:
        for linha in f:
            if linha.strip():
                c = json.loads(linha)
                centros[c["id"]] = (c["centro"]["lat"], c["centro"]["lon"])
    grade = json.loads((NDSC / "grade.json").read_text())
    lat, lon = np.array(grade["lat"]), np.array(grade["lon"])
    pilha = np.stack([np.load(a)["dados"] for a in sorted(NDSC.glob("*.npz"))])
    print(f"{pilha.shape[0]} dias de fundo")

    saida = {}
    for classe in ["LAVRADO", "PASTO", "FLORESTA", "CAMPO_UMIDO"]:
        ids = [c["id"] for c in casos if c["classe"] == classe and c["id"] in dias]
        valores = np.array([dias[i] for i in ids])
        celulas = {(int(np.abs(lat - centros[i][0]).argmin()), int(np.abs(lon - centros[i][1]).argmin())) for i in ids}
        fundo = np.concatenate([pilha[:, a, b] for a, b in celulas])
        fundo = fundo[fundo >= 0]
        linhas = []
        for de, ate in FAIXAS:
            pc = np.mean((valores >= de) & (valores <= ate)) if len(valores) else 0
            pf = np.mean((fundo >= de) & (fundo <= ate))
            linhas.append({"dias": f"{de}-{ate}", "casos": round(float(pc), 3), "fundo": round(float(pf), 3), "razao": round(float(pc / pf), 2) if pf else None})
        saida[classe] = {"casos": len(ids), "locais": len(celulas), "faixas": linhas}
        print(f"{classe} ({len(ids)} casos em {len(celulas)} células de 11 km)")
        for l in linhas:
            print(f"  {l['dias']:7} casos {l['casos']:.2f}  fundo {l['fundo']:.2f}  razão {l['razao']}")
    (TRABALHO / "secura_fundo.json").write_text(json.dumps(saida, indent=1))


if __name__ == "__main__":
    main()
