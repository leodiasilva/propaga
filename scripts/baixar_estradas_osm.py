"""Baixa as estradas de Roraima do OpenStreetMap pela API Overpass, com tipo
de via, revestimento e largura quando informados.

Fonte: OpenStreetMap (ODbL), pela API Overpass. Tenta servidores-espelho
públicos com espera crescente entre as tentativas.

Saída: dados/brutos/osm/estradas_rr.json (fora do git).
Uso: python scripts/baixar_estradas_osm.py
"""

import json
import time
import urllib.parse
import urllib.request
from pathlib import Path

SAIDA = Path(__file__).resolve().parent.parent / "dados" / "brutos" / "osm" / "estradas_rr.json"
SERVIDORES = [
    "https://overpass.kumi.systems/api/interpreter",
    "https://overpass.private.coffee/api/interpreter",
    "https://overpass-api.de/api/interpreter",
]
CONSULTA = (
    '[out:json][timeout:900];way["highway"~"^(motorway|trunk|primary|secondary|tertiary|unclassified|track|road|'
    'primary_link|secondary_link|trunk_link)$"](-1.6,-64.9,5.3,-58.8);out tags geom;'
)


def main():
    SAIDA.parent.mkdir(parents=True, exist_ok=True)
    espera = 30
    for tentativa in range(12):
        servidor = SERVIDORES[tentativa % len(SERVIDORES)]
        pedido = urllib.request.Request(
            servidor,
            data=urllib.parse.urlencode({"data": CONSULTA}).encode(),
            headers={"User-Agent": "propaga-pesquisa/1.0", "Accept": "application/json"},
        )
        try:
            with urllib.request.urlopen(pedido, timeout=1000) as r:
                corpo = r.read()
            dados = json.loads(corpo)
            SAIDA.write_bytes(corpo)
            print(f"{len(dados['elements'])} vias de {servidor}")
            return
        except Exception as erro:  # noqa: BLE001
            print(f"tentativa {tentativa + 1} em {servidor}: {erro}; nova tentativa em {espera} s", flush=True)
            time.sleep(espera)
            espera = min(espera * 2, 600)
    raise SystemExit("nenhum servidor Overpass respondeu")


if __name__ == "__main__":
    main()
