"""Os dias sem chuva que a tela conta (Open-Meteo, dia chuvoso acima de 3 mm)
concordam com os do INPE nos fogos de verdade de novembro de 2026?

A concordância de 85% (quanto a passar ou não dos 4 dias) foi medida antes, em
78 pontos sorteados entre os casos da calibração, com o ERA5. A tela usa a
chuva recente do Open-Meteo, e o registrador do acompanhamento ao vivo grava,
a cada hora, os dias sem chuva que ela calculou para cada fogo ativo
(`rodada.json`) e os focos do INPE do momento (`focos_inpe.geojson`), que
trazem o número de dias sem chuva no ponto, calculado pelo INPE.

Para cada fogo e cada dia, compara o valor da tela com a mediana dos focos do
INPE a até 5 km do fogo, no mesmo dia (hora de Boa Vista). O NDSC em grade do
INPE ainda não cobre esses dias.

Entrada: dados/acompanhamento/*/rodada.json e focos_inpe.geojson.
Saída: tabela no terminal e dados/trabalho/concordancia_chuva_ao_vivo.json.
"""

import datetime as dt
import json
import sys
from pathlib import Path

import numpy as np

RAIZ = Path(__file__).resolve().parent.parent.parent
ACOMP = RAIZ / "dados" / "acompanhamento"
TRABALHO = RAIZ / "dados" / "trabalho"
LIMIAR = 4
# raio de busca dos focos (km); 5 por padrão, 11 é a célula do NDSC
RAIO_KM = float(sys.argv[1]) if len(sys.argv) > 1 else 5.0


def dia_local(texto):
    return (dt.datetime.fromisoformat(texto.replace("Z", "+00:00")) - dt.timedelta(hours=4)).date()


def main():
    # focos do INPE com dias sem chuva, sem repetir o mesmo foco entre rodadas
    focos = {}
    for arq in ACOMP.glob("*/focos_inpe.geojson"):
        for f in json.loads(arq.read_text(encoding="utf-8"))["features"]:
            p = f["properties"]
            v = p.get("numero_dias_sem_chuva")
            if v is None or v < 0:
                continue
            focos[p["foco_id"]] = (dia_local(p["data_hora_gmt"]), p["latitude"], p["longitude"], int(v))
    print(f"{len(focos)} focos do INPE com dias sem chuva")
    por_dia = {}
    for d, la, lo, v in focos.values():
        por_dia.setdefault(d, []).append((la, lo, v))
    por_dia = {d: np.array(x, dtype=float) for d, x in por_dia.items()}

    pares = {}
    for rodada in sorted(ACOMP.glob("*/rodada.json")):
        r = json.loads(rodada.read_text(encoding="utf-8"))
        if not r.get("instante"):
            continue
        dia = dia_local(r["instante"])
        if dia not in por_dia:
            continue
        a = por_dia[dia]
        for ev in r.get("projecoes", []):
            tela, p = ev.get("diasSemChuva"), ev.get("ponto")
            if tela is None or p is None:
                continue
            dist = np.hypot((a[:, 0] - p["lat"]) * 111.0, (a[:, 1] - p["lon"]) * 111.0 * np.cos(np.radians(p["lat"])))
            perto = a[dist <= RAIO_KM, 2]
            if len(perto):
                pares[(str(ev.get("id")), str(dia))] = (tela, float(np.median(perto)))
    if not pares:
        print("nenhum par")
        return
    t = np.array([x for x, _ in pares.values()])
    n = np.array([y for _, y in pares.values()])
    dias = sorted({d for _, d in pares})
    saida = {
        "pares": len(pares),
        "fogos": len({f for f, _ in pares}),
        "dias": [dias[0], dias[-1]],
        "mesmoLadoDos4Dias": round(float(np.mean((t >= LIMIAR) == (n >= LIMIAR))), 3),
        "telaSecaInpeUmida": int(np.sum((t >= LIMIAR) & (n < LIMIAR))),
        "telaUmidaInpeSeca": int(np.sum((t < LIMIAR) & (n >= LIMIAR))),
        "correlacao": round(float(np.corrcoef(t, n)[0, 1]), 2) if t.std() and n.std() else None,
        "medianaTela": float(np.median(t)),
        "medianaInpe": float(np.median(n)),
        "diferencaMediana": float(np.median(t - n)),
    }
    (TRABALHO / "concordancia_chuva_ao_vivo.json").write_text(json.dumps(saida, indent=1))
    print(json.dumps(saida, indent=1, ensure_ascii=False))


if __name__ == "__main__":
    main()
