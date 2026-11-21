"""Baixa a evolução dos eventos de fogo do Censipam para a região de Roraima.

Lê a camada mv_indicadores_queimadas do Painel do Fogo (serviço WFS público),
mês a mês, e grava um GeoJSON por mês em dados/brutos/censipam/. Cada feição
é uma passagem de satélite sobre um evento, com o perímetro acumulado até ali.

O download é feito por janelas de tempo, sem ordenação: pedir páginas
ordenadas custa cerca de 30 segundos por página no servidor.

Uso:  python scripts/calibracao/baixar_censipam.py [AAAA-MM inicial] [AAAA-MM final]
"""

import json
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

WFS = "https://panorama.sipam.gov.br/geoserver/painel_do_fogo/ows"
CAIXA = (-64.9, -1.7, -58.8, 5.4)  # oeste, sul, leste, norte
CAMPOS = "id_evento,dt_passagem,q_focos,area_acumulada_ha,delta_area_ha,delta_t_horas,frp_med,id_status_evento,geom_acumulada"
DESTINO = Path(__file__).resolve().parent.parent.parent / "dados" / "brutos" / "censipam"


def meses(inicio, fim):
    ano, mes = map(int, inicio.split("-"))
    ano_f, mes_f = map(int, fim.split("-"))
    while (ano, mes) <= (ano_f, mes_f):
        proximo = (ano + 1, 1) if mes == 12 else (ano, mes + 1)
        yield f"{ano:04d}-{mes:02d}", f"{proximo[0]:04d}-{proximo[1]:02d}"
        ano, mes = proximo


def baixar(camada, mes, proximo):
    filtro = (
        f"BBOX(geom_acumulada,{CAIXA[0]},{CAIXA[1]},{CAIXA[2]},{CAIXA[3]},'EPSG:4326')"
        f" AND dt_passagem >= '{mes}-01T00:00:00Z' AND dt_passagem < '{proximo}-01T00:00:00Z'"
    )
    parametros = urllib.parse.urlencode(
        {
            "service": "WFS",
            "version": "2.0.0",
            "request": "GetFeature",
            "typeNames": f"painel_do_fogo:{camada}",
            "outputFormat": "application/json",
            "srsName": "EPSG:4326",
            "propertyName": CAMPOS,
            "CQL_FILTER": filtro,
            "count": "50000",
        }
    )
    pedido = urllib.request.Request(f"{WFS}?{parametros}", headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(pedido, timeout=600) as resposta:
        return json.loads(resposta.read().decode("utf-8"))


def main():
    inicio = sys.argv[1] if len(sys.argv) > 1 else "2023-06"
    fim = sys.argv[2] if len(sys.argv) > 2 else time.strftime("%Y-%m")
    camada = sys.argv[3] if len(sys.argv) > 3 else "mv_indicadores_queimadas"
    DESTINO.mkdir(parents=True, exist_ok=True)
    total = 0
    for mes, proximo in meses(inicio, fim):
        arquivo = DESTINO / f"{camada}_{mes}.json"
        if arquivo.exists():
            print(mes, "já baixado", flush=True)
            continue
        t0 = time.time()
        for tentativa in range(3):
            try:
                dados = baixar(camada, mes, proximo)
                break
            except Exception as erro:  # rede instável: tenta de novo
                print(mes, "falhou:", erro, flush=True)
                time.sleep(10)
        else:
            continue
        n = len(dados.get("features", []))
        total += n
        arquivo.write_text(json.dumps(dados), encoding="utf-8")
        print(f"{mes}: {n} passagens, {arquivo.stat().st_size / 1e6:.1f} MB, {time.time() - t0:.0f} s", flush=True)
        time.sleep(1)
    print("total", total)


if __name__ == "__main__":
    main()
