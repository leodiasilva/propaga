"""Guarda em disco as imagens Sentinel-2 do Painel do Fogo (Censipam) de cada evento de fogo.

As camadas sentinel_swir ("Fogo Ativo", B11-B8A-B4, 20 m) e sentinel_tci (cor
verdadeira, 10 m) só têm a imagem mais recente de cada órbita: cada passagem
nova apaga a anterior. Este script baixa o recorte de cada evento de Roraima,
em GeoTIFF na resolução nativa (WCS, EPSG:4674), e só baixa de novo quando a
passagem daquele lugar muda. Pode rodar várias vezes por dia.

Destino (fora do git):
  dados/brutos/sentinel2_painel/<id_evento>/perimetro.geojson
  dados/brutos/sentinel2_painel/<id_evento>/<AAAAMMDDTHHMMZ>/swir.tif
  dados/brutos/sentinel2_painel/<id_evento>/<AAAAMMDDTHHMMZ>/tci.tif
  dados/brutos/sentinel2_painel/<id_evento>/<AAAAMMDDTHHMMZ>/captura.json

A pasta leva a hora da passagem em UTC. captura.json é gravado por último: uma
pasta sem ele é uma captura incompleta e é refeita. Um evento que cresceu além
do recorte guardado também é refeito, na mesma pasta.

Uso:
  python scripts/censipam/capturar_sentinel2.py --dias 14           # uso de rotina: ativos, em observação e os
                                                                    # que tiveram passagem nos últimos 14 dias
  python scripts/censipam/capturar_sentinel2.py                     # só ativos e em observação
  python scripts/censipam/capturar_sentinel2.py --desde 2026-11-08  # desde uma data fixa, mesmo extintos
  python scripts/censipam/capturar_sentinel2.py --eventos 7223179,7219051

Só usa a biblioteca padrão do Python. Faz uma requisição por vez, com pausa
entre elas (--pausa, 1 s por padrão), e só pede o recorte de cada evento.
Crédito das imagens: contém dados Copernicus Sentinel modificados, processados
pelo Censipam (Painel do Fogo).
"""

import argparse
import datetime as dt
import json
import time
import urllib.parse
import urllib.request
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent.parent
SAIDA = RAIZ / "dados" / "brutos" / "sentinel2_painel"
GEOSERVER = "https://panorama.sipam.gov.br/geoserver/painel_do_fogo/ows"
CAIXA_RR = (-64.9, -1.7, -58.8, 5.4)  # oeste, sul, leste, norte
BRASILIA = dt.timezone(dt.timedelta(hours=-3))  # a grade de datas vem em GMT-3
UTC = dt.timezone.utc
GRAU_M = 111_320
FOLGA_M = 2000  # folga mínima em volta do perímetro
FOLGA_FRACAO = 0.30
RELER_GRADE_A_CADA = 25  # capturas novas
CAMADAS = {"swir": "painel_do_fogo__sentinel_swir", "tci": "painel_do_fogo__sentinel_tci"}
ATRIBUICAO = "Contém dados Copernicus Sentinel modificados, processados pelo Censipam (Painel do Fogo)"

conta = {"requisicoes": 0, "bytes": 0}


def baixar(url, pausa, tentativas=2):
    """Uma requisição por vez, com pausa depois de cada uma."""
    for i in range(tentativas):
        try:
            with urllib.request.urlopen(url, timeout=180) as r:
                dados = r.read()
            conta["requisicoes"] += 1
            conta["bytes"] += len(dados)
            time.sleep(pausa)
            return dados
        except Exception:
            time.sleep(5)
            if i == tentativas - 1:
                raise


def wfs(camada, pausa, **extra):
    q = {
        "service": "WFS", "version": "2.0.0", "request": "GetFeature",
        "typeNames": f"painel_do_fogo:{camada}", "outputFormat": "application/json",
        "srsName": "EPSG:4326", **extra,
    }
    return json.loads(baixar(f"{GEOSERVER}?{urllib.parse.urlencode(q)}", pausa))["features"]


def geotiff(camada, caixa, pausa):
    oeste, sul, leste, norte = caixa
    q = urllib.parse.urlencode({
        "service": "WCS", "version": "2.0.1", "request": "GetCoverage",
        "coverageId": CAMADAS[camada], "format": "image/tiff", "geotiff:compression": "DEFLATE",
    })
    q += f"&subset=Lat({sul:.6f},{norte:.6f})&subset=Long({oeste:.6f},{leste:.6f})"
    dados = baixar(f"{GEOSERVER}?{q}", pausa)
    if dados[:4] not in (b"II*\x00", b"MM\x00*"):
        raise RuntimeError(f"{camada}: resposta não é GeoTIFF: {dados[:200]!r}")
    return dados


def poligonos(geometria):
    """Lista de polígonos; cada um é a lista de anéis (o primeiro é o de fora)."""
    if not geometria:
        return []
    c = geometria["coordinates"]
    return [c] if geometria["type"] == "Polygon" else c


def limites(geometria):
    pontos = [p for pol in poligonos(geometria) for p in pol[0]]
    xs, ys = [p[0] for p in pontos], [p[1] for p in pontos]
    return min(xs), min(ys), max(xs), max(ys)


def no_anel(ponto, anel):
    x, y = ponto
    achou = False
    for a, b in zip(anel, anel[1:] + anel[:1]):
        if (a[1] > y) != (b[1] > y) and x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]:
            achou = not achou
    return achou


def contem(geometria, ponto):
    return any(no_anel(ponto, pol[0]) and not any(no_anel(ponto, furo) for furo in pol[1:])
               for pol in poligonos(geometria))


def cruzam(a, b):
    return a[0] < b[2] and a[2] > b[0] and a[1] < b[3] and a[3] > b[1]


def cantos(caixa):
    oeste, sul, leste, norte = caixa
    return [(oeste, sul), (oeste, norte), (leste, sul), (leste, norte)]


def ler_grade(pausa):
    """Grade de datas do Sentinel-2 sobre Roraima: polígonos por órbita, com a data da passagem."""
    return [g for g in wfs("sentinel2_footprint", pausa, bbox=",".join(map(str, CAIXA_RR)) + ",EPSG:4326")
            if g["geometry"]]


def datas_da(grade):
    return sorted({g["properties"]["dt_passagem"] for g in grade})


def hora_utc(dt_passagem):
    local = dt.datetime.strptime(dt_passagem, "%d-%m-%Y %H:%M").replace(tzinfo=BRASILIA)
    return local.astimezone(UTC)


def recorte(geometria):
    oeste, sul, leste, norte = limites(geometria)
    fx = max((leste - oeste) * FOLGA_FRACAO, FOLGA_M / GRAU_M)
    fy = max((norte - sul) * FOLGA_FRACAO, FOLGA_M / GRAU_M)
    return [round(v, 6) for v in (oeste - fx, sul - fy, leste + fx, norte + fy)]


def ler_json(caminho):
    try:
        return json.loads(caminho.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return None


def gravar(caminho, dados):
    """Grava num arquivo temporário e troca o nome: não deixa arquivo pela metade."""
    temporario = caminho.with_suffix(caminho.suffix + ".parte")
    if isinstance(dados, bytes):
        temporario.write_bytes(dados)
    else:
        temporario.write_text(json.dumps(dados, ensure_ascii=False, indent=1), encoding="utf-8")
    temporario.replace(caminho)


def eventos_do_painel(pausa):
    """Eventos ativos e em observação de Roraima, com o perímetro atual."""
    eventos = {}
    for f in wfs("mv_evento_filtro", pausa, bbox=",".join(map(str, CAIXA_RR)) + ",EPSG:4326"):
        p = f["properties"]
        eventos[p["id_evento"]] = {
            "id": p["id_evento"], "status": p["id_status_evento"], "inicio": p["dt_minima"], "fim": p["dt_maxima"],
            "area_ha": round(p["area_total_evento"] * 100, 1), "geometria": f["geometry"],
        }
    return eventos


def eventos_com_passagem(desde, pausa):
    """Ids, datas e situação dos eventos de Roraima com passagem desde a data (sem geometria)."""
    oeste, sul, leste, norte = CAIXA_RR
    filtro = f"BBOX(geom_acumulada,{sul},{oeste},{norte},{leste}) AND dt_passagem>='{desde}T00:00:00Z'"
    linhas = wfs("mv_indicadores_queimadas", pausa, cql_filter=filtro,
                 propertyName="id_evento,dt_passagem,dt_min_evento,area_acumulada_ha,id_status_evento_atual")
    eventos = {}
    for f in linhas:
        p = f["properties"]
        e = eventos.setdefault(p["id_evento"], {
            "id": p["id_evento"], "status": p["id_status_evento_atual"], "inicio": p["dt_min_evento"],
            "fim": p["dt_passagem"], "area_ha": 0, "geometria": None,
        })
        e["fim"] = max(e["fim"], p["dt_passagem"])
        e["area_ha"] = max(e["area_ha"], round(p["area_acumulada_ha"], 1))
    return eventos


def perimetro_final(id_evento, pausa):
    """Perímetro da passagem de maior área de um evento que já saiu da lista do painel."""
    em_disco = ler_json(SAIDA / str(id_evento) / "perimetro.geojson")
    if em_disco and em_disco.get("geometry"):
        return em_disco["geometry"]
    linhas = wfs("mv_indicadores_queimadas", pausa, cql_filter=f"id_evento={id_evento}",
                 sortBy="area_acumulada_ha D", count=1)
    return linhas[0]["geometry"] if linhas else None


def capturar(evento, grade, pausa, agora):
    """Devolve 'nova', 'em disco' ou 'sem grade'."""
    geometria = evento["geometria"]
    oeste, sul, leste, norte = limites(geometria)
    centro = ((oeste + leste) / 2, (sul + norte) / 2)
    no_centro = [g for g in grade if contem(g["geometry"], centro)]
    if not no_centro:
        return "sem grade"
    passagem = max(no_centro, key=lambda g: hora_utc(g["properties"]["dt_passagem"]))
    quando = hora_utc(passagem["properties"]["dt_passagem"])

    pasta_evento = SAIDA / str(evento["id"])
    pasta = pasta_evento / quando.strftime("%Y%m%dT%H%MZ")
    anterior = ler_json(pasta / "captura.json")
    if anterior:
        o, s, l, n = anterior["caixa"]
        if o <= oeste and s <= sul and l >= leste and n >= norte:
            return "em disco"

    caixa = recorte(geometria)
    pasta.mkdir(parents=True, exist_ok=True)
    gravar(pasta_evento / "perimetro.geojson", {
        "type": "Feature", "geometry": geometria,
        "properties": {k: evento[k] for k in ("id", "status", "inicio", "fim", "area_ha")},
    })
    arquivos = {}
    for camada in CAMADAS:
        dados = geotiff(camada, caixa, pausa)
        gravar(pasta / f"{camada}.tif", dados)
        arquivos[camada] = {"arquivo": f"{camada}.tif", "bytes": len(dados), "cobertura": CAMADAS[camada]}

    inicio, fim = (dt.datetime.fromisoformat(evento[k].replace("Z", "+00:00")) for k in ("inicio", "fim"))
    gravar(pasta / "captura.json", {
        "id_evento": evento["id"], "status": evento["status"], "inicio": evento["inicio"], "fim": evento["fim"],
        "area_ha": evento["area_ha"], "centro": [round(v, 5) for v in centro],
        "caixa": caixa, "caixa_ordem": "oeste, sul, leste, norte", "crs": "EPSG:4674",
        "orbita": passagem["properties"]["orbita_relativa"],
        "dt_passagem": passagem["properties"]["dt_passagem"], "dt_passagem_fuso": "GMT-3",
        "dt_passagem_utc": quando.isoformat(timespec="minutes"),
        "dias_da_imagem_apos_inicio": round((quando - inicio).total_seconds() / 86400, 2),
        "dias_da_imagem_apos_fim": round((quando - fim).total_seconds() / 86400, 2),
        # o recorte pode pegar pedaços de outras órbitas, com outra data (conferido nos quatro cantos)
        "outras_passagens_no_recorte": sorted(
            {(g["properties"]["orbita_relativa"], g["properties"]["dt_passagem"]) for g in grade
             if g is not passagem and any(contem(g["geometry"], canto) for canto in cantos(caixa))}),
        "capturado_em": agora.isoformat(timespec="seconds"),
        "camadas": arquivos, "servico": GEOSERVER, "atribuicao": ATRIBUICAO,
    })
    return "nova"


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--desde", help="AAAA-MM-DD: inclui os eventos com passagem desde a data, mesmo extintos")
    ap.add_argument("--dias", type=int, default=0, help="o mesmo que --desde, contando N dias para trás a partir de hoje")
    ap.add_argument("--eventos", default="", help="só estes ids, separados por vírgula")
    ap.add_argument("--pausa", type=float, default=1.0, help="segundos entre requisições (padrão 1)")
    ap.add_argument("--limite", type=int, default=0, help="para depois de N capturas novas")
    args = ap.parse_args()

    comeco = time.time()
    agora = dt.datetime.now(UTC)
    SAIDA.mkdir(parents=True, exist_ok=True)

    if args.dias and not args.desde:
        args.desde = (agora - dt.timedelta(days=args.dias)).strftime("%Y-%m-%d")

    grade = ler_grade(args.pausa)
    datas_no_comeco = datas_da(grade)
    eventos = eventos_do_painel(args.pausa)
    if args.desde:
        for id_evento, e in eventos_com_passagem(args.desde, args.pausa).items():
            eventos.setdefault(id_evento, e)
    if args.eventos:
        pedidos = [int(i) for i in args.eventos.split(",")]
        eventos = {i: eventos.get(i) or {"id": i, "status": None, "inicio": None, "fim": None, "area_ha": None,
                                         "geometria": None} for i in pedidos}

    resultado = {"nova": 0, "em disco": 0, "sem grade": 0, "sem perímetro": 0, "fora de Roraima": 0, "falha": 0}
    falhas = []
    for evento in eventos.values():
        if args.limite and resultado["nova"] >= args.limite:
            break
        try:
            if not evento["geometria"]:
                evento["geometria"] = perimetro_final(evento["id"], args.pausa)
            if not evento["geometria"]:
                resultado["sem perímetro"] += 1
                continue
            if not evento["inicio"]:  # pedido por id, fora das listas: datas guardadas com o perímetro
                guardado = (ler_json(SAIDA / str(evento["id"]) / "perimetro.geojson") or {}).get("properties")
                if not guardado:
                    linhas = wfs("mv_indicadores_queimadas", args.pausa, cql_filter=f"id_evento={evento['id']}",
                                 propertyName="dt_passagem,dt_min_evento,area_acumulada_ha,id_status_evento_atual")
                    ps = [f["properties"] for f in linhas]
                    guardado = {"status": ps[0]["id_status_evento_atual"], "inicio": ps[0]["dt_min_evento"],
                                "fim": max(p["dt_passagem"] for p in ps),
                                "area_ha": round(max(p["area_acumulada_ha"] for p in ps), 1)}
                evento.update({k: guardado[k] for k in ("status", "inicio", "fim", "area_ha")})
            if not cruzam(limites(evento["geometria"]), CAIXA_RR):
                resultado["fora de Roraima"] += 1
                continue
            situacao = capturar(evento, grade, args.pausa, agora)
            resultado[situacao] += 1
            if situacao == "nova":
                print(f"  {evento['id']}: capturado", flush=True)
                # rodada longa: o mosaico pode trocar no meio; a grade é relida de tempos em tempos
                if resultado["nova"] % RELER_GRADE_A_CADA == 0:
                    grade = ler_grade(args.pausa)
        except Exception as erro:  # uma falha de rede não derruba a rodada; a próxima refaz
            resultado["falha"] += 1
            falhas.append(f"{evento['id']}: {str(erro)[:160]}")

    datas_no_fim = datas_da(ler_grade(args.pausa)) if resultado["nova"] else datas_no_comeco
    resumo = {
        "rodada": agora.isoformat(timespec="seconds"), "eventos": len(eventos), **resultado,
        "imagens_novas": resultado["nova"] * len(CAMADAS), "requisicoes": conta["requisicoes"],
        "megabytes": round(conta["bytes"] / 1e6, 2), "segundos": round(time.time() - comeco, 1),
        "passagens_na_grade": datas_no_fim,
        # se a grade mudou no meio, as capturas desta rodada perto da troca merecem conferência
        "grade_mudou_durante_a_rodada": datas_no_fim != datas_no_comeco,
    }
    with open(SAIDA / "rodadas.ndjson", "a", encoding="utf-8") as registro:
        registro.write(json.dumps(resumo, ensure_ascii=False) + "\n")
    print(json.dumps(resumo, ensure_ascii=False))
    for linha in falhas[:20]:
        print("  falha", linha)


if __name__ == "__main__":
    main()
