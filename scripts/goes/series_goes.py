"""Série horária de pixels de fogo do GOES-East (2 km) em cada caso longo de
calibração (pares de passagens do Censipam de 6 a 12 h).

Para cada caso, os pixels do GOES são os que têm o centro a até 3 km do
perímetro final do evento (o perímetro do Censipam já inclui 400 m em volta de
cada foco; os 3 km cobrem o pixel de 2 km e o erro de posição do GOES). Em cada
hora, conta os pixels com fogo, a potência somada e os pixels com nuvem.

Entrada: dados/trabalho/casos.ndjson, dados/brutos/goes/selecao.json e
dados/brutos/goes/fdc/*.npz (de baixar_fdc.py).
Saída: dados/trabalho/goes_casos.json
    {id: {"idEvento", "pixels", "serie": [[hora ISO, fogo, fogo de baixa
    probabilidade, potência MW, nuvem, sem dado]]}}
    Hora sem imagem fica fora da série.

Uso:
    python scripts/goes/series_goes.py
"""

import datetime as dt
import json
import sys
from pathlib import Path

import numpy as np
import shapely
from shapely.geometry import shape

sys.path.insert(0, str(Path(__file__).resolve().parent))
from goes import FOGO, FOGO_BAIXA, LIMPO, NUVEM_MAX, NUVEM_MIN, latlon_da_grade  # noqa: E402

RAIZ = Path(__file__).resolve().parent.parent.parent
TRABALHO = RAIZ / "dados" / "trabalho"
GOES = RAIZ / "dados" / "brutos" / "goes"
RAIO_GRAUS = 3000 / 110574  # 3 km
HORA = 3600


def epoca(iso):
    return dt.datetime.fromisoformat(iso.replace("Z", "+00:00")).timestamp()


def main():
    selecao = json.loads((GOES / "selecao.json").read_text())
    ids = set(selecao["casos"])
    arquivos = sorted((GOES / "fdc").glob("*.npz"))
    if not arquivos:
        sys.exit("sem imagens; rode baixar_fdc.py")
    z = np.load(arquivos[0])
    lat, lon = latlon_da_grade(z["x"], z["y"], json.loads(str(z["projecao"])))
    grade_x = z["x"]

    cache = {}

    def quadro(t):
        if t not in cache:
            d = dt.datetime.fromtimestamp(t, dt.timezone.utc)
            f = GOES / "fdc" / f"{d:%Y%m%d%H}.npz"
            if f.exists():
                q = np.load(f)
                # a grade fixa tem de ser a mesma em todas as imagens
                assert np.allclose(q["x"], grade_x), f
                cache[t] = (q["mascara"], q["potencia"])
            else:
                cache[t] = None
        return cache[t]

    casos = []
    with open(TRABALHO / "casos.ndjson", encoding="utf-8") as f:
        for linha in f:
            if linha.strip() and linha[7:linha.index('"', 7)] in ids:
                casos.append(json.loads(linha))
    # em ordem de data, para guardar na memória só as imagens das últimas horas
    casos.sort(key=lambda c: c["inicio"])

    saida = {}
    for caso in casos:
        for k in [k for k in cache if k < epoca(caso["inicio"]) - 2 * HORA]:
            del cache[k]
        area = shape(caso["geometriaFim"]).buffer(RAIO_GRAUS)
        x0, y0, x1, y1 = area.bounds
        dentro = (lat >= y0) & (lat <= y1) & (lon >= x0) & (lon <= x1)
        li, ci = np.nonzero(dentro)
        ok = shapely.contains_xy(area, lon[li, ci], lat[li, ci])
        li, ci = li[ok], ci[ok]
        if len(li) == 0:
            continue
        serie = []
        t = int(epoca(caso["inicio"]) // HORA) * HORA - HORA
        while t <= epoca(caso["fim"]) + HORA:
            q = quadro(t)
            if q is not None:
                m = q[0][li, ci]
                p = q[1][li, ci]
                fogo = np.isin(m, FOGO)
                serie.append([
                    dt.datetime.fromtimestamp(t, dt.timezone.utc).strftime("%Y-%m-%dT%H:%MZ"),
                    int(fogo.sum()),
                    int(np.isin(m, FOGO_BAIXA).sum()),
                    round(float(p[fogo].sum()), 1),
                    int(((m >= NUVEM_MIN) & (m <= NUVEM_MAX)).sum()),
                    int(((m != LIMPO) & ~fogo & ~np.isin(m, FOGO_BAIXA) & ((m < NUVEM_MIN) | (m > NUVEM_MAX))).sum()),
                ])
            t += HORA
        saida[caso["id"]] = {"idEvento": caso["idEvento"], "pixels": int(len(li)), "serie": serie}

    (TRABALHO / "goes_casos.json").write_text(json.dumps(saida))
    com_fogo = sum(1 for c in saida.values() if any(s[1] for s in c["serie"]))
    print(f"{len(saida)} casos com série; {com_fogo} com fogo visto pelo GOES em alguma hora")


if __name__ == "__main__":
    main()
