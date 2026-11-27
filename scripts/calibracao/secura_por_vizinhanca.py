"""A mata de interior precisa de mais dias sem chuva que a mata de borda?

O INPE dá à floresta de contato com a savana uma sensibilidade maior à secura
que à ombrófila densa (constante A de 2,0 contra 1,5, no método do Risco de
Fogo de 2019), e Uhl e Kauffman (1990) acharam 5 a 6 dias para a floresta
explorada e mais de 30 para a primária. A regra da tela é uma só para toda a
mata. Aqui os casos de fogo em mata são separados pela vizinhança, num raio de
cerca de 3 km do centro do caso, na grade de combustível:

- borda do lavrado: 10% ou mais de lavrado ou campo úmido;
- mata aberta pelo uso: menos de 10% de lavrado e 20% ou mais de pasto;
- interior: menos de 10% de lavrado e menos de 20% de pasto.

Para cada grupo, refaz a comparação de secura_fundo.py (dias sem chuva no dia
dos casos contra o fundo nas mesmas células do INPE) e procura onde a razão
passa de 1.

Entrada: secura_casos.json, dias_sem_chuva_casos.json, casos.ndjson,
combustivel.bin (+ meta) e dados/brutos/inpe/ndsc/.
Saída: dados/trabalho/secura_por_vizinhanca.json e tabela no terminal.
"""

import datetime as dt
import json
from pathlib import Path

import numpy as np

RAIZ = Path(__file__).resolve().parent.parent.parent
TRABALHO = RAIZ / "dados" / "trabalho"
NDSC = RAIZ / "dados" / "brutos" / "inpe" / "ndsc"
FAIXAS = [(0, 0), (1, 3), (4, 7), (8, 15), (16, 30), (31, 999)]
FINAS = [(0, 1), (2, 3), (4, 5), (6, 7), (8, 10), (11, 15), (16, 999)]
RAIO = 27  # células de 0,001 grau, cerca de 3 km
LAVRADO, FLORESTA, PASTO, CAMPO_UMIDO = 1, 2, 3, 4


def main():
    meta = json.loads((TRABALHO / "combustivel.meta.json").read_text())
    n = meta["colunas"]
    grade = np.memmap(TRABALHO / "combustivel.bin", dtype=np.uint8, mode="r", shape=(meta["linhas"], n))
    casos = json.loads((TRABALHO / "secura_casos.json").read_text())
    dias = json.loads((TRABALHO / "dias_sem_chuva_casos.json").read_text())
    centros = {}
    with open(TRABALHO / "casos.ndjson", encoding="utf-8") as f:
        for linha in f:
            if linha.strip():
                c = json.loads(linha)
                centros[c["id"]] = (c["centro"]["lat"], c["centro"]["lon"])

    # a classe está nos bits de baixo; os de cima guardam a faixa da última queima
    amostra = np.unique(grade[::97, ::97] & 0x0F)
    print("classes na grade (amostra):", amostra.tolist())

    grupos = {"borda do lavrado": [], "mata aberta pelo uso": [], "interior": []}
    for c in casos:
        if c["classe"] != "FLORESTA" or c["id"] not in dias or c["id"] not in centros:
            continue
        lat, lon = centros[c["id"]]
        lin = int((meta["norte"] - lat) / meta["celulaGraus"])
        col = int((lon - meta["oeste"]) / meta["celulaGraus"])
        if not (RAIO <= lin < meta["linhas"] - RAIO and RAIO <= col < n - RAIO):
            continue
        janela = grade[lin - RAIO : lin + RAIO + 1, col - RAIO : col + RAIO + 1] & 0x0F
        validas = janela[janela > 0]
        if validas.size == 0:
            continue
        lav = float(np.mean((validas == LAVRADO) | (validas == CAMPO_UMIDO)))
        pas = float(np.mean(validas == PASTO))
        if lav >= 0.10:
            grupos["borda do lavrado"].append(c["id"])
        elif pas >= 0.20:
            grupos["mata aberta pelo uso"].append(c["id"])
        else:
            grupos["interior"].append(c["id"])

    g = json.loads((NDSC / "grade.json").read_text())
    glat, glon = np.array(g["lat"]), np.array(g["lon"])
    pilha = np.stack([np.load(a)["dados"] for a in sorted(NDSC.glob("*.npz"))])
    print(f"{pilha.shape[0]} dias de fundo")

    saida = {}
    for nome, ids in grupos.items():
        valores = np.array([dias[i] for i in ids])
        celulas = {(int(np.abs(glat - centros[i][0]).argmin()), int(np.abs(glon - centros[i][1]).argmin())) for i in ids}
        fundo = np.concatenate([pilha[:, a, b] for a, b in celulas]) if celulas else np.array([])
        fundo = fundo[fundo >= 0]
        linhas = {}
        for rotulo, faixas in (("faixas", FAIXAS), ("finas", FINAS)):
            linhas[rotulo] = []
            for de, ate in faixas:
                pc = float(np.mean((valores >= de) & (valores <= ate))) if len(valores) else 0
                pf = float(np.mean((fundo >= de) & (fundo <= ate))) if len(fundo) else 0
                linhas[rotulo].append({"dias": f"{de}-{ate}", "casos": round(pc, 3), "fundo": round(pf, 3), "razao": round(pc / pf, 2) if pf else None})
        saida[nome] = {"casos": len(ids), "locais": len(celulas), "medianaDias": float(np.median(valores)) if len(valores) else None, **linhas}
        print(f"\n{nome}: {len(ids)} casos em {len(celulas)} células, mediana de {saida[nome]['medianaDias']} dias")
        for l in linhas["faixas"]:
            print(f"  {l['dias']:7} casos {l['casos']:.2f}  fundo {l['fundo']:.2f}  razão {l['razao']}")
        print("  finas: " + "  ".join(f"{l['dias']}:{l['razao']}" for l in linhas["finas"]))
    (TRABALHO / "secura_por_vizinhanca.json").write_text(json.dumps(saida, indent=1, ensure_ascii=False))


if __name__ == "__main__":
    main()
