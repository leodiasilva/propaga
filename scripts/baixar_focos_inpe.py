"""Baixa os focos de calor de TODOS os satélites em Roraima, do BDQueimadas
(INPE), pelo serviço WFS público do TerraBrasilis.

Fonte: https://terrabrasilis.dpi.inpe.br/queimadas/geoserver/ows
Camadas dados_abertos:focos_<ano>_br_todosats e focos_ano_atual_br_todosats.
Cada foco traz satélite, data e hora (GMT), FRP, dias sem chuva, precipitação e
Risco de Fogo do INPE no ponto. Filtro: estado de Roraima (id_1 = 14).

Saída: dados/brutos/inpe_focos/focos_<ano>.csv (fora do git). Anos já
baixados são pulados; use --refazer para baixar de novo.

Uso: python scripts/baixar_focos_inpe.py [--anos 2023,2024,2025,ano_atual]
"""

import argparse
import csv
import json
import time
import urllib.parse
import urllib.request
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
SAIDA = RAIZ / "dados" / "brutos" / "inpe_focos"
WFS = "https://terrabrasilis.dpi.inpe.br/queimadas/geoserver/ows"
CAMPOS = [
    "foco_id", "data_hora_gmt", "satelite", "latitude", "longitude", "frp",
    "numero_dias_sem_chuva", "precipitacao", "risco_fogo", "municipio", "bioma", "vegetacao",
]
PAGINA = 20000


def pedir(parametros, tentativas=5):
    url = f"{WFS}?{urllib.parse.urlencode(parametros)}"
    for tentativa in range(tentativas):
        try:
            with urllib.request.urlopen(url, timeout=300) as r:
                return r.read()
        except OSError:
            time.sleep(10 * (tentativa + 1))
    raise RuntimeError(f"sem resposta: {url}")


def baixar_ano(ano, refazer=False):
    destino = SAIDA / f"focos_{ano}.csv"
    if destino.exists() and not refazer:
        print(f"{ano}: já baixado")
        return
    camada = f"dados_abertos:focos_{ano}_br_todosats"
    base = {"service": "WFS", "version": "2.0.0", "request": "GetFeature", "typeNames": camada, "CQL_FILTER": "id_1=14"}
    hits = pedir({**base, "resultType": "hits"}).decode("utf-8", "replace")
    total = int(hits.split('numberMatched="')[1].split('"')[0])
    parcial = destino.with_suffix(".parcial")
    with open(parcial, "w", newline="", encoding="utf-8") as f:
        escritor = csv.DictWriter(f, fieldnames=CAMPOS)
        escritor.writeheader()
        inicio = 0
        while inicio < total:
            dados = json.loads(pedir({**base, "outputFormat": "application/json", "count": PAGINA,
                                      "startIndex": inicio, "sortBy": "id_foco_bdq"}))
            feicoes = dados["features"]
            if not feicoes:
                break
            for feicao in feicoes:
                p = feicao["properties"]
                escritor.writerow({c: p.get(c) for c in CAMPOS})
            inicio += len(feicoes)
            print(f"{ano}: {inicio}/{total}", flush=True)
    parcial.replace(destino)


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--anos", default="2023,2024,2025,ano_atual")
    p.add_argument("--refazer", action="store_true")
    a = p.parse_args()
    SAIDA.mkdir(parents=True, exist_ok=True)
    for ano in a.anos.split(","):
        baixar_ano(ano, a.refazer)


if __name__ == "__main__":
    main()
