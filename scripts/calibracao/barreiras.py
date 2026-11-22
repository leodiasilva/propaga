"""O fogo para nas estradas e nos rios? Estudo com os eventos de fogo do Censipam.

Método: perfil de densidade em volta do perímetro final de cada evento. Para
cada faixa de 200 m de distância ao perímetro (negativa dentro da área
queimada, positiva fora), mede a fração de células com estrada (por tipo) ou
rio (por tamanho), dividida pela mesma fração longe do fogo (de 1 a 3 km fora).

- Barreira: pouca estrada ou rio dentro da área queimada e um pico na borda.
- Sem efeito: densidade parecida dentro e fora.
- Ignição perto da estrada: mais estrada dentro do que fora.

O perímetro do Censipam é um buffer de 400 m em volta dos focos: a borda real
do fogo fica até 400 m para dentro da linha.

Entradas: dados/trabalho/casos.ndjson (perímetros), combustivel.bin (tipo de
vegetação dentro do evento), public/dados/territorio/rodovias.geojson
(SIGGARR) e dados/brutos/hidrografia/hidrografia_rr.geojson (ANA, pelo WFS do
BDQueimadas), baixadas por scripts/baixar_camadas_base.py; e, se existir,
dados/brutos/osm/estradas_rr.json (scripts/baixar_estradas_osm.py). Saída:
dados/trabalho/barreiras.json e tabela no terminal.
"""

import json
from collections import defaultdict
from pathlib import Path

import numpy as np
import shapely
from scipy.ndimage import distance_transform_edt
from shapely.geometry import shape

RAIZ = Path(__file__).resolve().parent.parent.parent
TRABALHO = RAIZ / "dados" / "trabalho"
FOLGA_M = 3000
FAIXA_M = 200
FAIXAS = np.arange(-2000, 3000 + FAIXA_M, FAIXA_M)
AREA_MINIMA_HA = 25
CLASSES_COMBUSTIVEL = {1: "lavrado", 2: "floresta", 3: "pasto", 4: "campo úmido", 5: "derrubada"}


def classe_da_estrada(props):
    revestimento = (props.get("revestimento") or "").lower()
    if revestimento.startswith("pavimentad"):
        return "SIGGARR pavimentada"
    if "prim" in revestimento:
        return "SIGGARR revestimento primário"
    tipo = props.get("tipo", "")
    if "federal" in tipo:
        return "rodovia federal"
    if "estadual" in tipo:
        return "rodovia estadual"
    return "vicinal (municipal)"


def classe_do_rio(props):
    area = props.get("nuareamont") or 0
    if area < 300:
        return "igarapé pequeno (< 300 km²)"
    if area < 3000:
        return "rio médio (300 a 3.000 km²)"
    return "rio grande (> 3.000 km²)"


ASFALTO = {"asphalt", "paved", "concrete", "concrete:plates", "paving_stones"}
TERRA = {"unpaved", "ground", "dirt", "gravel", "earth", "sand", "compacted", "fine_gravel", "grass"}


def classe_osm(tags):
    """Estrada do OpenStreetMap pela largura provável: asfaltada, de terra ou trilha."""
    tipo = tags.get("highway", "")
    sup = tags.get("surface", "")
    if sup in ASFALTO or (tipo in {"motorway", "trunk", "trunk_link"} and sup not in TERRA):
        return "OSM asfaltada"
    if tipo in {"track", "road"}:
        return "OSM trilha ou carreador"
    return "OSM estrada de terra"


def segmentos_osm(arquivo):
    saida = []
    for e in json.loads(arquivo.read_text(encoding="utf-8"))["elements"]:
        geo = e.get("geometry") or []
        c = classe_osm(e.get("tags", {}))
        for a, b in zip(geo[:-1], geo[1:]):
            saida.append((c, a["lon"], a["lat"], b["lon"], b["lat"]))
    return saida


def segmentos(geojson, classificar):
    """Lista de (classe, x0, y0, x1, y1) de todas as linhas."""
    saida = []
    for f in geojson["features"]:
        g = f["geometry"]
        if not g:
            continue
        linhas = [g["coordinates"]] if g["type"] == "LineString" else g["coordinates"] if g["type"] == "MultiLineString" else []
        c = classificar(f["properties"])
        for linha in linhas:
            for (x0, y0, *_), (x1, y1, *_) in zip(linha[:-1], linha[1:]):
                saida.append((c, x0, y0, x1, y1))
    return saida


def rasterizar(segs, oeste, norte, g, largura, altura):
    """Grade booleana por classe com as células por onde as linhas passam."""
    grades = {}
    for c, x0, y0, x1, y1 in segs:
        passos = max(1, int(np.ceil(np.hypot(x1 - x0, y1 - y0) / (g / 3))))
        t = np.linspace(0, 1, passos + 1)
        col = np.floor((x0 + (x1 - x0) * t - oeste) / g).astype(int)
        lin = np.floor((norte - (y0 + (y1 - y0) * t)) / g).astype(int)
        ok = (col >= 0) & (col < largura) & (lin >= 0) & (lin < altura)
        if not ok.any():
            continue
        grade = grades.setdefault(c, np.zeros((altura, largura), bool))
        grade[lin[ok], col[ok]] = True
    return grades


def main():
    meta = json.loads((TRABALHO / "combustivel.meta.json").read_text())
    combustivel = np.fromfile(TRABALHO / "combustivel.bin", dtype=np.uint8).reshape(meta["linhas"], meta["colunas"])
    g = meta["celulaGraus"]
    estradas = segmentos(json.loads((RAIZ / "public/dados/territorio/rodovias.geojson").read_text(encoding="utf-8")), classe_da_estrada)
    rios = segmentos(json.loads((RAIZ / "dados/brutos/hidrografia/hidrografia_rr.geojson").read_text(encoding="utf-8")), classe_do_rio)
    osm = RAIZ / "dados/brutos/osm/estradas_rr.json"
    todos = estradas + rios + (segmentos_osm(osm) if osm.exists() else [])
    caixas = np.array([(min(x0, x1), min(y0, y1), max(x0, x1), max(y0, y1)) for _, x0, y0, x1, y1 in todos])

    # perímetro final de cada evento: a última observação
    finais = {}
    with open(TRABALHO / "casos.ndjson", encoding="utf-8") as f:
        for linha in f:
            if not linha.strip():
                continue
            c = json.loads(linha)
            atual = finais.get(c["idEvento"])
            if atual is None or c["fim"] > atual["fim"]:
                finais[c["idEvento"]] = {"fim": c["fim"], "geometria": c["geometriaFim"]}

    # acumuladores: [grupo de vegetação][classe] -> contagem por faixa
    celulas = defaultdict(lambda: np.zeros(len(FAIXAS) - 1))
    marcadas = defaultdict(lambda: defaultdict(lambda: np.zeros(len(FAIXAS) - 1)))
    eventos_usados = defaultdict(int)
    na_borda = defaultdict(lambda: defaultdict(int))
    sem_travessia = defaultdict(lambda: defaultdict(int))
    folga = FOLGA_M / 111320

    for evento in finais.values():
        poligono = shape(evento["geometria"])
        if poligono.is_empty:
            continue
        x0, y0, x1, y1 = poligono.bounds
        oeste, norte = x0 - folga, y1 + folga
        largura = int(np.ceil((x1 - x0 + 2 * folga) / g))
        altura = int(np.ceil((y1 - y0 + 2 * folga) / g))
        if largura * altura > 4_000_000:
            continue
        cols = oeste + (np.arange(largura) + 0.5) * g
        lins = norte - (np.arange(altura) + 0.5) * g
        xx, yy = np.meshgrid(cols, lins)
        dentro = shapely.contains_xy(poligono, xx, yy)
        area_ha = dentro.sum() * (g * 111320) ** 2 / 1e4
        if area_ha < AREA_MINIMA_HA:
            continue
        # vegetação dominante dentro do evento
        c0 = int(round((oeste - meta["oeste"]) / g))
        l0 = int(round((meta["norte"] - norte) / g))
        if c0 < 0 or l0 < 0 or c0 + largura > meta["colunas"] or l0 + altura > meta["linhas"]:
            continue
        veg = combustivel[l0 : l0 + altura, c0 : c0 + largura][dentro]
        veg = veg[veg > 0]
        if veg.size == 0:
            continue
        grupo = CLASSES_COMBUSTIVEL.get(int(np.bincount(veg).argmax()), "outro")
        # distância ao perímetro, em metros, negativa dentro
        metro = g * 111320 * np.cos(np.radians((y0 + y1) / 2)) ** 0.5
        dist = np.where(dentro, -distance_transform_edt(dentro), distance_transform_edt(~dentro)) * metro
        faixa = np.digitize(dist, FAIXAS) - 1
        valida = (faixa >= 0) & (faixa < len(FAIXAS) - 1)
        celulas[grupo] += np.bincount(faixa[valida], minlength=len(FAIXAS) - 1)
        eventos_usados[grupo] += 1

        perto = np.where((caixas[:, 2] >= oeste) & (caixas[:, 0] <= oeste + largura * g) & (caixas[:, 3] >= norte - altura * g) & (caixas[:, 1] <= norte))[0]
        grades = rasterizar([todos[i] for i in perto], oeste, norte, g, largura, altura)
        for classe, grade in grades.items():
            m = grade & valida
            marcadas[grupo][classe] += np.bincount(faixa[m], minlength=len(FAIXAS) - 1)
            # contagem simples: a linha passa na borda (de -600 a +200 m) e não entra fundo na área (< -600 m)?
            borda = (grade & (dist >= -600) & (dist <= 200)).any()
            if borda:
                na_borda[grupo][classe] += 1
                if not (grade & (dist < -600)).any():
                    sem_travessia[grupo][classe] += 1

    centros = (FAIXAS[:-1] + FAIXAS[1:]) / 2
    longe = (centros >= 1000) & (centros <= 3000)
    saida = {"faixas_m": centros.tolist(), "grupos": {}}
    for grupo in sorted(celulas, key=lambda k: -eventos_usados[k]):
        if eventos_usados[grupo] < 30:
            continue
        saida["grupos"][grupo] = {"eventos": eventos_usados[grupo], "classes": {}}
        print(f"\n{grupo}: {eventos_usados[grupo]} eventos")
        print("  classe".ljust(34) + "dentro(<-600)  borda(-600..0)  fora(0..400)  longe  | na borda  sem atravessar")
        for classe in sorted(marcadas[grupo]):
            dens = marcadas[grupo][classe] / np.maximum(celulas[grupo], 1)
            base = marcadas[grupo][classe][longe].sum() / max(celulas[grupo][longe].sum(), 1)
            if base == 0:
                continue
            razao = dens / base
            def media(sel):
                return marcadas[grupo][classe][sel].sum() / max(celulas[grupo][sel].sum(), 1) / base
            fundo = media(centros < -600)
            borda = media((centros >= -600) & (centros < 0))
            fora = media((centros >= 0) & (centros < 400))
            nb = na_borda[grupo][classe]
            st = sem_travessia[grupo][classe]
            saida["grupos"][grupo]["classes"][classe] = {
                "perfil": razao.tolist(), "dentro": fundo, "borda": borda, "foraPerto": fora,
                "eventosComALinhaNaBorda": nb, "semAtravessar": st,
            }
            print(f"  {classe:32}{fundo:10.2f}{borda:14.2f}{fora:14.2f}{1:8.2f}  | {nb:8d}  {st:8d} ({100 * st / max(nb, 1):.0f}%)")
    (TRABALHO / "barreiras.json").write_text(json.dumps(saida, ensure_ascii=False, indent=1), encoding="utf-8")


if __name__ == "__main__":
    main()
