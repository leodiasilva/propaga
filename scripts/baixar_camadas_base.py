"""Baixa as camadas-base que outros scripts leem de dados/brutos/ (fora do git):

- SIGGARR (FEMARH-RR): localidades e rodovias, do portal público
  https://siggarr.femarh.rr.gov.br/ (botão de download de cada camada, que sai
  de index.php?r=dados&c=<camada>.geojson). Lidas por
  scripts/preparar_territorio.py e scripts/calibracao/barreiras.py.
- Hidrografia de Roraima: base hidrográfica ottocodificada da ANA, pelo serviço
  WFS público do BDQueimadas (INPE), camada bdqueimadas:hidrografia. Lida por
  scripts/calibracao/barreiras.py e pela calibração (scripts/calibracao/lib.mjs).

Uso: python scripts/baixar_camadas_base.py
"""

import urllib.parse
import urllib.request
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
BRUTOS = RAIZ / "dados" / "brutos"

SIGGARR = "https://siggarr.femarh.rr.gov.br/index.php"
BDQUEIMADAS = "https://terrabrasilis.dpi.inpe.br/queimadas/geoserver/ows"

ARQUIVOS = {
    BRUTOS / "siggarr" / "localidades.geojson": f"{SIGGARR}?{urllib.parse.urlencode({'r': 'dados', 'c': 'localidades.geojson'})}",
    BRUTOS / "siggarr" / "rodovias.geojson": f"{SIGGARR}?{urllib.parse.urlencode({'r': 'dados', 'c': 'rodovias.geojson'})}",
    BRUTOS / "hidrografia" / "hidrografia_rr.geojson": BDQUEIMADAS
    + "?"
    + urllib.parse.urlencode(
        {
            "service": "WFS",
            "version": "2.0.0",
            "request": "GetFeature",
            "typeNames": "bdqueimadas:hidrografia",
            "outputFormat": "application/json",
            "srsName": "EPSG:4326",
            # Roraima com folga; no WFS 2.0 com este SRS a ordem é latitude, longitude
            "bbox": "-2.5,-66,6,-57.5,urn:ogc:def:crs:EPSG::4326",
        }
    ),
}


def main():
    for destino, url in ARQUIVOS.items():
        destino.parent.mkdir(parents=True, exist_ok=True)
        pedido = urllib.request.Request(url, headers={"User-Agent": "propaga-pesquisa/1.0"})
        with urllib.request.urlopen(pedido, timeout=600) as resposta:
            dados = resposta.read()
        destino.write_bytes(dados)
        print(f"{destino.relative_to(RAIZ)}: {len(dados) / 1e3:.0f} kB")


if __name__ == "__main__":
    main()
