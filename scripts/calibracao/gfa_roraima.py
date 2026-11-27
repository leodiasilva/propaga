"""Global Fire Atlas (Andela e outros, 2019; versão de 09/04/2024) em Roraima.

Referência independente do Painel do Fogo, sugerida no parecer de 26/11/2026.
O Atlas parte da área queimada do MODIS (MCD64A1, 500 m, dia da queima) e
separa incêndios individuais com área, duração, velocidade média da frente
(km/dia) e cobertura do solo (MCD12Q1). É diário: não valida 3, 6 nem 12 h.

Faz duas coisas:
1. recorta os pontos de ignição de 2002 a 2024 dentro de Roraima e resume área,
   duração e velocidade por ano e por cobertura, separando os anos de El Niño
   forte (temporadas 2015-16 e 2023-24) dos outros;
2. casa os incêndios do Atlas com os eventos do Painel do Fogo (catálogo da
   vitrine de incêndios passados, de 06/2023 a 02/2024) por lugar e data, e
   compara a área do evento do Censipam (área de influência dos focos) com a
   área queimada do Atlas.

Entrada: dados/brutos/gfa/SHP_ignitions.zip (Zenodo 11400062, CC BY 4.0),
public/dados/roraima.geojson e public/dados/reconstituicao/catalogo.json.
Saída: dados/trabalho/gfa_roraima.json (resumo) e gfa_censipam.json (pares).

Uso: python scripts/calibracao/gfa_roraima.py
"""

import datetime as dt
import json
from pathlib import Path

import numpy as np
import pyogrio
from shapely.geometry import Point, shape
from shapely.prepared import prep

RAIZ = Path(__file__).resolve().parent.parent.parent
ZIP = RAIZ / "dados" / "brutos" / "gfa" / "SHP_ignitions.zip"
TRABALHO = RAIZ / "dados" / "trabalho"
CAIXA = (-64.9, -1.6, -58.8, 5.3)
# MCD12Q1, classificação IGBP, pelo nome que vem no arquivo
COBERTURA = {
    "floresta": {"Evergreen Broadleaf forest", "Deciduous Broadleaf forest", "Evergreen Needleleaf forest", "Deciduous Needleleaf forest", "Mixed forest"},
    "savana": {"Woody savannas", "Savannas"},
    "campo": {"Grasslands"},
    "lavoura e mosaico": {"Croplands", "Cropland/Natural vegetation mosaic"},
    "alagado": {"Permanent wetlands"},
    "arbustiva": {"Closed shrublands", "Open shrublands"},
}
EL_NINO = {"2015-16", "2023-24"}


def temporada(d):
    """Agosto a julho, como na calibração."""
    a = d.year if d.month >= 8 else d.year - 1
    return f"{a}-{str(a + 1)[2:]}"


def grupo(classe):
    for nome, classes in COBERTURA.items():
        if classe in classes:
            return nome
    return "outra"


def data(v):
    if isinstance(v, (dt.date, dt.datetime)):
        return v if isinstance(v, dt.date) and not isinstance(v, dt.datetime) else v.date()
    return dt.date.fromisoformat(str(v)[:10])


def resumo(vals):
    v = np.array([x for x in vals if x is not None and np.isfinite(x)])
    if not len(v):
        return None
    return {
        "n": int(len(v)),
        "mediana": round(float(np.median(v)), 3),
        "p95": round(float(np.percentile(v, 95)), 3),
        "max": round(float(v.max()), 3),
    }


def main():
    rr = shape(json.loads((RAIZ / "public" / "dados" / "roraima.geojson").read_text(encoding="utf-8"))["features"][0]["geometry"])
    rrp = prep(rr)
    fogos = []
    for ano in range(2002, 2025):
        caminho = f"/vsizip/{ZIP.as_posix()}/SHP_ignitions/GFA_v20240409_ignitions_{ano}.shp"
        try:
            gdf = pyogrio.read_dataframe(caminho, bbox=CAIXA)
        except Exception as erro:  # o ano pode faltar no pacote
            print(f"{ano}: {erro}")
            continue
        if ano == 2002:
            print("campos:", list(gdf.columns))
        for _, f in gdf.iterrows():
            p = f.geometry
            if p is None or not rrp.contains(Point(p.x, p.y)):
                continue
            fogos.append(
                {
                    "id": int(f["fire_ID"]) if "fire_ID" in f else None,
                    "lon": round(p.x, 5),
                    "lat": round(p.y, 5),
                    "inicio": str(data(f["start_date"])),
                    "fim": str(data(f["end_date"])),
                    "km2": float(f["size"]),
                    "dias": float(f["duration"]),
                    "kmDia": float(f["speed"]),
                    "km2Dia": float(f["spread"]),
                    "cobertura": grupo(str(f["landcover"])),
                    "classe": str(f["landcover"]),
                }
            )
        print(f"{ano}: {sum(1 for x in fogos if x['inicio'][:4] == str(ano))} incêndios em Roraima")

    # 1. resumo por temporada e cobertura
    # um pixel de 500 m por dia: a menor velocidade que o Atlas consegue medir
    piso = min(f["kmDia"] for f in fogos)
    saida = {
        "fonte": "Global Fire Atlas v20240409 (Zenodo 11400062, CC BY 4.0)",
        "incendios": len(fogos),
        "pisoKmDia": piso,
        "noPiso": round(sum(f["kmDia"] <= 0.47 for f in fogos) / len(fogos), 3),
        "porTemporada": {},
        "porCobertura": {},
    }
    for f in fogos:
        f["temporada"] = temporada(dt.date.fromisoformat(f["inicio"]))
    for t in sorted({f["temporada"] for f in fogos}):
        sel = [f for f in fogos if f["temporada"] == t]
        saida["porTemporada"][t] = {
            "incendios": len(sel),
            "km2Total": round(sum(f["km2"] for f in sel), 1),
            "kmDia": resumo([f["kmDia"] for f in sel]),
            "km2": resumo([f["km2"] for f in sel]),
        }
    for nome in list(COBERTURA) + ["outra"]:
        por = {}
        for rotulo, filtro in (("elNino", lambda f: f["temporada"] in EL_NINO), ("outros", lambda f: f["temporada"] not in EL_NINO)):
            sel = [f for f in fogos if f["cobertura"] == nome and filtro(f)]
            if sel:
                por[rotulo] = {
                    "incendios": len(sel),
                    "kmDia": resumo([f["kmDia"] for f in sel]),
                    "km2": resumo([f["km2"] for f in sel]),
                    "dias": resumo([f["dias"] for f in sel]),
                }
        if por:
            saida["porCobertura"][nome] = por

    # 2. casamento com o Painel do Fogo
    cat = json.loads((RAIZ / "public" / "dados" / "reconstituicao" / "catalogo.json").read_text(encoding="utf-8"))
    campos = cat["campos"]
    eventos = [dict(zip(campos, e)) for e in cat["eventos"]]
    minuto = lambda m: dt.datetime(1970, 1, 1) + dt.timedelta(minutes=m)
    limite = dt.date(2024, 2, 29)
    pares = []
    lat0 = np.array([f["lat"] for f in fogos])
    lon0 = np.array([f["lon"] for f in fogos])
    ini0 = np.array([dt.date.fromisoformat(f["inicio"]).toordinal() for f in fogos])
    fim0 = np.array([dt.date.fromisoformat(f["fim"]).toordinal() for f in fogos])
    for e in eventos:
        ini = (minuto(e["inicio"]) - dt.timedelta(hours=4)).date()
        fim = (minuto(e["fim"]) - dt.timedelta(hours=4)).date()
        if ini > limite or e["areaHa"] < 25:  # 25 ha: cerca de um pixel do MODIS
            continue
        raio = max(2.0, 2.0 * np.sqrt(e["areaHa"] / 100))  # km
        dist = np.hypot((lat0 - e["lat"]) * 111.0, (lon0 - e["lon"]) * 111.0 * np.cos(np.radians(e["lat"])))
        tempo = (ini0 <= fim.toordinal() + 2) & (fim0 >= ini.toordinal() - 2)
        idx = np.where((dist <= raio) & tempo)[0]
        pares.append(
            {
                "evento": e["id"],
                "areaCensipamHa": round(e["areaHa"], 1),
                "diasCensipam": (fim - ini).days + 1,
                "gfa": [fogos[i]["id"] for i in idx],
                "areaGfaHa": round(float(sum(fogos[i]["km2"] for i in idx)) * 100, 1),
                "diasGfa": max((fogos[i]["dias"] for i in idx), default=None),
            }
        )
    achados = [p for p in pares if p["gfa"]]
    razoes = [p["areaGfaHa"] / p["areaCensipamHa"] for p in achados]
    por_tamanho = {}
    for rotulo, de, ate in (("25 a 100 ha", 25, 100), ("100 a 500 ha", 100, 500), ("500 ha ou mais", 500, 1e12)):
        sel = [p for p in pares if de <= p["areaCensipamHa"] < ate]
        com = [p for p in sel if p["gfa"]]
        por_tamanho[rotulo] = {
            "eventos": len(sel),
            "comGfa": len(com),
            "razaoAreaGfaCensipam": resumo([p["areaGfaHa"] / p["areaCensipamHa"] for p in com]),
        }
    saida["casamento"] = {
        "eventosCensipam": len(pares),
        "comIncendioDoGfa": len(achados),
        "razaoAreaGfaCensipam": resumo(razoes),
        "porTamanho": por_tamanho,
        "razaoDuracaoGfaCensipam": resumo([p["diasGfa"] / p["diasCensipam"] for p in achados if p["diasGfa"]]),
    }
    (TRABALHO / "gfa_roraima.json").write_text(json.dumps(saida, indent=1, ensure_ascii=False))
    (TRABALHO / "gfa_censipam.json").write_text(json.dumps(pares, ensure_ascii=False))
    (TRABALHO / "gfa_incendios.json").write_text(json.dumps(fogos, ensure_ascii=False))
    print(json.dumps(saida, indent=1, ensure_ascii=False))


if __name__ == "__main__":
    main()
