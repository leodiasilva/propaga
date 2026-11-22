"""Quantos fogos o Painel do Fogo deixa de fora: detecções que não pertencem a nenhum evento.

O Censipam só cria um evento com 3 focos ou mais cujos buffers de 400 m se
cruzam e somam 1 km², e elimina o que cai inteiro na máscara de áreas urbanas
e industriais (FAQ, perguntas 2 e 8). Este script pega os focos brutos da
camada `tb_firms` (VIIRS e MODIS, sem esses cortes) em Roraima, separa os que
caem fora de todo evento e os agrupa pela mesma vizinhança (buffers de 400 m
que se tocam), sem o corte de área e sem a máscara.

Duas formas de uso:
  python scripts/censipam/fogos_fora_dos_eventos.py --horas 48
      ao vivo: focos das últimas N horas contra os eventos ativos e em
      observação (`mv_evento_filtro`)
  python scripts/censipam/fogos_fora_dos_eventos.py --de 2026-02-27 --ate 2026-03-05
      período passado: focos do período contra os eventos dos arquivos mensais
      em dados/brutos/censipam/ (baixados por scripts/calibracao/baixar_censipam.py);
      os fogos são agrupados dia a dia

"Urbano" é o foco a até 250 m do centro de uma célula de 200 m da Grade
Estatística do Censo 2022 (o IBGE usa células de 200 m nas áreas urbanas), lida
de public/dados/infraestrutura/populacao.json.

Saída (fora do git): dados/trabalho/fogos_pequenos/<nome>.json
Precisa de shapely. Faz uma requisição por vez ao Censipam.
"""

import argparse
import collections
import datetime as dt
import json
import math
import time
import urllib.parse
import urllib.request
from pathlib import Path

from shapely import STRtree, points
from shapely.geometry import Point, shape
from shapely.ops import unary_union

RAIZ = Path(__file__).resolve().parent.parent.parent
SAIDA = RAIZ / "dados" / "trabalho" / "fogos_pequenos"
EVENTOS_LOCAIS = RAIZ / "dados" / "brutos" / "censipam"
POPULACAO = RAIZ / "public" / "dados" / "infraestrutura" / "populacao.json"
LIMITE_RR = RAIZ / "public" / "dados" / "roraima.geojson"
WFS = "https://panorama.sipam.gov.br/geoserver/painel_do_fogo/ows"
CAIXA_RR = (-64.9, -1.7, -58.8, 5.4)
UTC = dt.timezone.utc
RAIO_M = 400  # buffer do Censipam em volta de cada foco
AREA_MINIMA_KM2 = 1.0  # corte do Censipam para criar um evento
MESMA_PASSAGEM_S = 180  # versões rápida e definitiva da mesma passagem
MESMO_FOCO_M = 150
GRAU_M = 111_320


def wfs(camada, **parametros):
    q = {"service": "WFS", "version": "1.0.0", "request": "GetFeature", "typeName": f"painel_do_fogo:{camada}",
         "outputFormat": "application/json", **parametros}
    with urllib.request.urlopen(f"{WFS}?{urllib.parse.urlencode(q)}", timeout=300) as r:
        dados = json.loads(r.read())
    time.sleep(1)
    return dados["features"]


def focos_do_periodo(inicio, fim):
    oeste, sul, leste, norte = CAIXA_RR
    filtro = (f"BBOX(geom,{oeste},{sul},{leste},{norte}) AND dt_aquisicao>='{inicio:%Y-%m-%dT%H:%M:%SZ}'"
              f" AND dt_aquisicao<'{fim:%Y-%m-%dT%H:%M:%SZ}'")
    brutos = wfs("tb_firms", cql_filter=filtro,
                 propertyName="dt_aquisicao,dt_insercao,satelite,confidence,frp,daynight,version,geom")
    # A mesma detecção vem duas vezes quando a passagem tem a versão rápida (URT)
    # e a definitiva (NRT): mesmo satélite, hora a 1 ou 2 minutos e posição a até
    # 100 m. Fica a definitiva. Dois pixels vizinhos do VIIRS distam 375 m.
    focos = [{"lon": f["geometry"]["coordinates"][0], "lat": f["geometry"]["coordinates"][1],
              "hora": f["properties"]["dt_aquisicao"], "insercao": f["properties"]["dt_insercao"],
              "satelite": f["properties"]["satelite"], "confianca": f["properties"]["confidence"],
              "frp": f["properties"]["frp"], "dia": f["properties"]["daynight"] == "D",
              "versao": f["properties"]["version"]} for f in brutos]
    focos.sort(key=lambda f: ("URT" in (f["versao"] or ""), f["hora"]))
    quadras, unicos = collections.defaultdict(list), []
    for f in focos:
        instante = dt.datetime.fromisoformat(f["hora"].replace("Z", "+00:00")).timestamp()
        cx, cy = int(f["lon"] // 0.002), int(f["lat"] // 0.002)
        repetido = any(
            o["satelite"] == f["satelite"] and abs(o["instante"] - instante) <= MESMA_PASSAGEM_S
            and math.hypot((o["lon"] - f["lon"]) * GRAU_M, (o["lat"] - f["lat"]) * 110_574) <= MESMO_FOCO_M
            for dx in (-1, 0, 1) for dy in (-1, 0, 1) for o in quadras[(cx + dx, cy + dy)])
        if not repetido:
            f["instante"] = instante
            quadras[(cx, cy)].append(f)
            unicos.append(f)
    return unicos, len(brutos)


def eventos_ao_vivo():
    return [shape(f["geometry"]) for f in wfs("mv_evento_filtro", bbox=",".join(map(str, CAIXA_RR))) if f["geometry"]]


def eventos_locais(inicio, fim):
    """Maior perímetro de cada evento com passagem perto do período (arquivos mensais)."""
    de, ate = inicio - dt.timedelta(days=1), fim + dt.timedelta(days=1)
    meses = {(de + dt.timedelta(days=d)).strftime("%Y-%m") for d in range((ate - de).days + 1)}
    maior = {}
    for mes in sorted(meses):
        arquivo = EVENTOS_LOCAIS / f"mv_indicadores_queimadas_{mes}.json"
        if not arquivo.exists():
            raise SystemExit(f"Falta {arquivo}: rode scripts/calibracao/baixar_censipam.py")
        for f in json.loads(arquivo.read_text(encoding="utf-8"))["features"]:
            p = f["properties"]
            quando = dt.datetime.fromisoformat(p["dt_passagem"].replace("Z", "+00:00"))
            if not f["geometry"] or not (de <= quando <= ate):
                continue
            if p["area_acumulada_ha"] > maior.get(p["id_evento"], (-1, None))[0]:
                maior[p["id_evento"]] = (p["area_acumulada_ha"], f["geometry"])
    return [shape(g) for _, g in maior.values()]


def dentro_de_roraima(focos):
    """A caixa da consulta pega pedaços dos vizinhos: fica só o que cai no estado."""
    estado = unary_union([shape(f["geometry"]) for f in json.loads(LIMITE_RR.read_text(encoding="utf-8"))["features"]])
    arvore = STRtree([estado])
    pts = points([(f["lon"], f["lat"]) for f in focos])
    dentro = set(arvore.query(pts, predicate="intersects")[0].tolist()) if focos else set()
    return [f for i, f in enumerate(focos) if i in dentro]


def celulas_urbanas():
    c = json.loads(POPULACAO.read_text(encoding="utf-8"))["celulas"]
    return points([(c[i], c[i + 1]) for i in range(0, len(c), 4) if c[i + 2] == 200])


def em_metros(lon, lat, lat0):
    return lon * GRAU_M * math.cos(math.radians(lat0)), lat * 110_574


def agrupar(focos):
    """Junta os focos cujos buffers de 400 m se tocam (centros a até 800 m). Devolve listas de índices."""
    if not focos:
        return []
    lat0 = sum(f["lat"] for f in focos) / len(focos)
    pts = points([em_metros(f["lon"], f["lat"], lat0) for f in focos])
    pai = list(range(len(focos)))

    def raiz(i):
        while pai[i] != i:
            pai[i] = pai[pai[i]]
            i = pai[i]
        return i

    arvore = STRtree(pts)
    for a, b in zip(*arvore.query(pts, predicate="dwithin", distance=2 * RAIO_M)):
        pai[raiz(a)] = raiz(b)
    grupos = collections.defaultdict(list)
    for i in range(len(focos)):
        grupos[raiz(i)].append(i)
    return [(indices, unary_union([pts[i].buffer(RAIO_M) for i in indices]).area / 1e6) for indices in grupos.values()]


def medir(focos, eventos, urbanas, por_dia):
    arvore_eventos = STRtree(eventos) if eventos else None
    arvore_urbana = STRtree(urbanas)
    grau_250, grau_1km = 250 / GRAU_M, 1000 / GRAU_M
    for f in focos:
        p = Point(f["lon"], f["lat"])
        f["no_evento"] = bool(arvore_eventos is not None and len(arvore_eventos.query(p, predicate="intersects")))
        f["perto_de_evento"] = bool(arvore_eventos is not None and len(arvore_eventos.query(p, predicate="dwithin", distance=grau_1km)))
        f["urbano"] = bool(len(arvore_urbana.query(p, predicate="dwithin", distance=grau_250)))
        f["faixa_urbana"] = bool(len(arvore_urbana.query(p, predicate="dwithin", distance=grau_1km)))
    fora = [f for f in focos if not f["no_evento"]]

    blocos = collections.defaultdict(list)
    for f in fora:
        blocos[f["hora"][:10] if por_dia else "tudo"].append(f)
    fogos = []
    for bloco in blocos.values():
        for indices, km2 in agrupar(bloco):
            membros = [bloco[i] for i in indices]
            fogos.append({
                "deteccoes": len(membros), "area_km2": round(km2, 3),
                "lon": round(sum(m["lon"] for m in membros) / len(membros), 5),
                "lat": round(sum(m["lat"] for m in membros) / len(membros), 5),
                "primeira": min(m["hora"] for m in membros), "ultima": max(m["hora"] for m in membros),
                "satelites": sorted({m["satelite"] for m in membros}),
                "urbano": any(m["urbano"] for m in membros), "faixa_urbana": any(m["faixa_urbana"] for m in membros),
                "colado_em_evento": any(m["perto_de_evento"] for m in membros),
                "frp_max": max((m["frp"] or 0) for m in membros),
            })
    conta = lambda teste: sum(1 for g in fogos if teste(g))
    return {
        "focos": len(focos),
        "focos_em_evento": len(focos) - len(fora),
        "focos_fora_de_evento": len(fora),
        "fora_a_ate_1km_de_evento": sum(1 for f in fora if f["perto_de_evento"]),
        "fora_urbanos": sum(1 for f in fora if f["urbano"]),
        "fora_na_faixa_de_1km_de_area_urbana": sum(1 for f in fora if f["faixa_urbana"]),
        "focos_urbanos_no_total": sum(1 for f in focos if f["urbano"]),
        "fora_por_satelite": dict(collections.Counter(f["satelite"] for f in fora)),
        "fora_por_confianca": dict(collections.Counter(str(f["confianca"]) for f in fora if not str(f["confianca"]).isdigit())),
        "fogos_pequenos": len(fogos),
        "com_1_deteccao": conta(lambda g: g["deteccoes"] == 1),
        "com_2_deteccoes": conta(lambda g: g["deteccoes"] == 2),
        "com_3_ou_mais": conta(lambda g: g["deteccoes"] >= 3),
        "com_3_ou_mais_e_menos_de_1km2": conta(lambda g: g["deteccoes"] >= 3 and g["area_km2"] < AREA_MINIMA_KM2),
        "com_1km2_ou_mais": conta(lambda g: g["area_km2"] >= AREA_MINIMA_KM2),
        "urbanos": conta(lambda g: g["urbano"]),
        "na_faixa_urbana": conta(lambda g: g["faixa_urbana"]),
        "colados_em_evento": conta(lambda g: g["colado_em_evento"]),
        "longe_de_evento": conta(lambda g: not g["colado_em_evento"]),
        "longe_de_evento_com_2_ou_mais": conta(lambda g: not g["colado_em_evento"] and g["deteccoes"] >= 2),
    }, fogos


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--horas", type=int, help="ao vivo: últimas N horas")
    ap.add_argument("--de", help="AAAA-MM-DD (dia em UTC), início do período passado")
    ap.add_argument("--ate", help="AAAA-MM-DD, último dia do período passado")
    args = ap.parse_args()
    agora = dt.datetime.now(UTC)
    if args.de:
        inicio = dt.datetime.fromisoformat(args.de).replace(tzinfo=UTC)
        fim = dt.datetime.fromisoformat(args.ate).replace(tzinfo=UTC) + dt.timedelta(days=1)
        nome, eventos, por_dia = f"periodo_{args.de}_{args.ate}", eventos_locais(inicio, fim), True
    else:
        inicio, fim = agora - dt.timedelta(hours=args.horas or 48), agora + dt.timedelta(hours=1)
        nome, eventos, por_dia = f"ao_vivo_{args.horas or 48}h", eventos_ao_vivo(), False

    focos, brutos = focos_do_periodo(inicio, fim)
    na_caixa = len(focos)
    focos = dentro_de_roraima(focos)
    resumo, fogos = medir(focos, eventos, celulas_urbanas(), por_dia)
    resumo = {"rodada": agora.isoformat(timespec="seconds"), "de": inicio.isoformat(timespec="minutes"),
              "ate": fim.isoformat(timespec="minutes"), "eventos_considerados": len(eventos),
              "focos_brutos": brutos, "focos_unicos_na_caixa": na_caixa, "agrupados_por_dia": por_dia, **resumo}
    SAIDA.mkdir(parents=True, exist_ok=True)
    (SAIDA / f"{nome}.json").write_text(json.dumps({"resumo": resumo, "fogos": fogos}, ensure_ascii=False, indent=1), encoding="utf-8")
    print(json.dumps(resumo, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()
