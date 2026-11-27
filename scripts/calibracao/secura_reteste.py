"""Reteste da regra dos 4 dias sem chuva fora da amostra que a definiu.

A regra da mata (umidade da serrapilheira passa do limiar de queima com cerca
de 4 dias sem chuva) saiu de secura_fundo.py com os dias sem chuva do INPE de
08/2023 a 03/2026. Aqui a mesma comparação é refeita só com os casos e o fundo
de um período que a regra não viu (padrão: de 01/04/2026 em diante), e com o
fundo restrito aos mesmos meses, para que a estação seca não se misture com a
chuvosa.

Pergunta: a razão casos ÷ fundo passa de 1 na mesma faixa (4 a 7 dias)?
Pergunta extra: onde a razão cruza 1, interpolando entre as faixas? E com
faixas mais finas (0, 1, 2, 3, 4, 5, 6, 7, 8 a 10, 11 a 15, ...)?

Entrada: secura_casos.json (classe da frente, de secura.mjs),
dias_sem_chuva_casos.json (de dias_sem_chuva.py, rodar de novo antes),
casos.ndjson e dados/brutos/inpe/ndsc/.
Saída: dados/trabalho/secura_reteste.json e tabela no terminal.

Uso: python scripts/calibracao/secura_reteste.py [--de 2026-04-01] [--ate 2026-11-16]
"""

import argparse
import datetime as dt
import json
from pathlib import Path

import numpy as np

RAIZ = Path(__file__).resolve().parent.parent.parent
TRABALHO = RAIZ / "dados" / "trabalho"
NDSC = RAIZ / "dados" / "brutos" / "inpe" / "ndsc"
FAIXAS = [(0, 0), (1, 3), (4, 7), (8, 15), (16, 30), (31, 999)]
FINAS = [(0, 0), (1, 1), (2, 2), (3, 3), (4, 4), (5, 5), (6, 6), (7, 7), (8, 10), (11, 15), (16, 999)]


def tabela(valores, fundo, faixas):
    linhas = []
    for de, ate in faixas:
        pc = float(np.mean((valores >= de) & (valores <= ate))) if len(valores) else 0.0
        pf = float(np.mean((fundo >= de) & (fundo <= ate))) if len(fundo) else 0.0
        linhas.append({"dias": f"{de}-{ate}", "casos": round(pc, 3), "fundo": round(pf, 3), "razao": round(pc / pf, 2) if pf else None})
    return linhas


def sorteio(valores, fundo, faixas, n=2000, semente=7):
    """Intervalo de 90% da razão por reamostragem dos casos (o fundo é grande)."""
    rng = np.random.default_rng(semente)
    razoes = []
    pf = np.array([np.mean((fundo >= de) & (fundo <= ate)) for de, ate in faixas])
    for _ in range(n):
        v = rng.choice(valores, size=len(valores), replace=True)
        pc = np.array([np.mean((v >= de) & (v <= ate)) for de, ate in faixas])
        razoes.append(np.where(pf > 0, pc / np.where(pf > 0, pf, 1), np.nan))
    r = np.array(razoes)
    return [[round(float(a), 2), round(float(b), 2)] for a, b in zip(np.nanpercentile(r, 5, axis=0), np.nanpercentile(r, 95, axis=0))]


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--de", default="2026-04-01")
    p.add_argument("--ate", default="2026-11-16")
    a = p.parse_args()
    de, ate = dt.date.fromisoformat(a.de), dt.date.fromisoformat(a.ate)

    casos = json.loads((TRABALHO / "secura_casos.json").read_text())
    dias = json.loads((TRABALHO / "dias_sem_chuva_casos.json").read_text())
    info = {}
    with open(TRABALHO / "casos.ndjson", encoding="utf-8") as f:
        for linha in f:
            if linha.strip():
                c = json.loads(linha)
                inicio = dt.datetime.fromisoformat(c["inicio"].replace("Z", "+00:00"))
                info[c["id"]] = ((inicio - dt.timedelta(hours=4)).date(), c["centro"]["lat"], c["centro"]["lon"])

    grade = json.loads((NDSC / "grade.json").read_text())
    lat, lon = np.array(grade["lat"]), np.array(grade["lon"])
    arquivos = [x for x in sorted(NDSC.glob("*.npz")) if de <= dt.datetime.strptime(x.stem, "%Y%m%d").date() <= ate]
    pilha = np.stack([np.load(x)["dados"] for x in arquivos])
    print(f"período {de} a {ate}: {pilha.shape[0]} dias de fundo")

    saida = {"periodo": [a.de, a.ate], "diasDeFundo": int(pilha.shape[0]), "classes": {}}
    for classe in ["FLORESTA", "PASTO", "LAVRADO", "CAMPO_UMIDO"]:
        ids = [c["id"] for c in casos if c["classe"] == classe and c["id"] in dias and c["id"] in info and de <= info[c["id"]][0] <= ate]
        if not ids:
            continue
        valores = np.array([dias[i] for i in ids])
        celulas = {(int(np.abs(lat - info[i][1]).argmin()), int(np.abs(lon - info[i][2]).argmin())) for i in ids}
        fundo = np.concatenate([pilha[:, x, y] for x, y in celulas])
        fundo = fundo[fundo >= 0]
        largas = tabela(valores, fundo, FAIXAS)
        ic = sorteio(valores, fundo, FAIXAS)
        for linha, intervalo in zip(largas, ic):
            linha["ic90"] = intervalo
        finas = tabela(valores, fundo, FINAS)
        saida["classes"][classe] = {"casos": len(ids), "locais": len(celulas), "faixas": largas, "finas": finas}
        print(f"\n{classe} ({len(ids)} casos em {len(celulas)} células de 11 km)")
        for l in largas:
            print(f"  {l['dias']:7} casos {l['casos']:.2f}  fundo {l['fundo']:.2f}  razão {l['razao']}  IC90 {l['ic90']}")
        print("  finas: " + "  ".join(f"{l['dias']}:{l['razao']}" for l in finas))
    nome = f"secura_reteste_{a.de}_{a.ate}.json"
    (TRABALHO / nome).write_text(json.dumps(saida, indent=1))
    print(f"\ngravado em dados/trabalho/{nome}")


if __name__ == "__main__":
    main()
