"""Prepara as camadas de território que o painel de impacto usa.

Saída, em public/dados/territorio/:
  terras_indigenas.geojson        Funai, pelo serviço WFS do Painel do Fogo (Censipam)
  unidades_conservacao.geojson    ICMBio (federais) e MMA/CNUC (estaduais), pelo mesmo serviço
  localidades.geojson             comunidades e vilas, do SIGGARR (FEMARH); fontes IBGE e FAB
  rodovias.geojson                federais, estaduais e vicinais, do SIGGARR (FEMARH)

As geometrias são simplificadas (cerca de 50 m) e ficam só os campos que a
tela mostra: nome e tipo. Nada de dado pessoal.

As camadas do SIGGARR são lidas de dados/brutos/siggarr/, baixadas antes do
portal público por scripts/baixar_camadas_base.py (o servidor não libera
leitura direta pelo navegador).

Uso:  python scripts/preparar_territorio.py
Requer: shapely
"""

import json
import urllib.parse
import urllib.request
from pathlib import Path

from shapely.geometry import mapping, shape

RAIZ = Path(__file__).resolve().parent.parent
SIGGARR = RAIZ / "dados" / "brutos" / "siggarr"
SAIDA = RAIZ / "public" / "dados" / "territorio"
WFS = "https://panorama.sipam.gov.br/geoserver/painel_do_fogo/ows"
CAIXA = "-64.9,-1.7,-58.8,5.4,EPSG:4326"
TOLERANCIA = 0.0005  # graus; cerca de 55 m
CASAS = 5  # casas decimais das coordenadas; cerca de 1 m


def baixar(camada):
    parametros = urllib.parse.urlencode(
        {
            "service": "WFS",
            "version": "2.0.0",
            "request": "GetFeature",
            "typeNames": f"painel_do_fogo:{camada}",
            "outputFormat": "application/json",
            "srsName": "EPSG:4326",
            "bbox": CAIXA,
            "count": "5000",
        }
    )
    pedido = urllib.request.Request(f"{WFS}?{parametros}", headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(pedido, timeout=300) as resposta:
        return json.loads(resposta.read().decode("utf-8"))["features"]


def arredondar(coordenadas):
    if isinstance(coordenadas[0], (int, float)):
        return [round(coordenadas[0], CASAS), round(coordenadas[1], CASAS)]
    return [arredondar(c) for c in coordenadas]


def feicao(geometria, propriedades, simplificar=True):
    forma = shape(geometria)
    if simplificar:
        forma = forma.simplify(TOLERANCIA, preserve_topology=True)
    if forma.is_empty:
        return None
    g = mapping(forma)
    return {
        "type": "Feature",
        "geometry": {"type": g["type"], "coordinates": arredondar(g["coordinates"])},
        "properties": propriedades,
    }


def gravar(nome, feicoes):
    feicoes = [f for f in feicoes if f]
    arquivo = SAIDA / f"{nome}.geojson"
    arquivo.write_text(
        json.dumps({"type": "FeatureCollection", "features": feicoes}, ensure_ascii=False, separators=(",", ":")),
        encoding="utf-8",
    )
    print(f"{nome}: {len(feicoes)} feições, {arquivo.stat().st_size / 1024:.0f} kB")


def nome_da_rodovia(codigo):
    """'ALG-060 -- Vic. Raimundão' vira 'ALG-060, vicinal Raimundão'; 'ALG-133 --' vira 'ALG-133'."""
    partes = [p.strip() for p in (codigo or "").split("--")]
    sigla = partes[0]
    resto = partes[1] if len(partes) > 1 else ""
    if resto.lower().startswith("vic."):
        resto = "vicinal " + resto[4:].strip()
    if not resto or resto.lower() == "vicinal" or resto.lower() == f"vicinal {sigla}".lower():
        return sigla
    return f"{sigla}, {resto}"


def titulo(texto):
    """Nome em caixa de título, para não aparecer tudo em maiúsculas na tela."""
    pequenas = {"de", "da", "do", "das", "dos", "e"}
    palavras = (texto or "").strip().lower().split()
    return " ".join(p if p in pequenas and i else p.capitalize() for i, p in enumerate(palavras))


def main():
    SAIDA.mkdir(parents=True, exist_ok=True)

    gravar(
        "terras_indigenas",
        [
            feicao(f["geometry"], {"nome": f["properties"]["terrai_nom"], "tipo": "Terra indígena"})
            for f in baixar("funai_terra_indigena")
            if f.get("geometry")
        ],
    )

    ucs = [
        feicao(
            f["geometry"],
            {"nome": titulo(f["properties"]["nome"]), "tipo": "Unidade de conservação federal"},
        )
        for f in baixar("icmbio_unidade_conservacao_federal")
        if f.get("geometry")
    ] + [
        feicao(
            f["geometry"],
            {
                "nome": titulo(f["properties"]["nome_uc"]),
                "tipo": f"Unidade de conservação {str(f['properties'].get('esfera') or '').lower()}".strip(),
            },
        )
        for f in baixar("mma_cnuc_unidade_conservacao")
        if f.get("geometry")
    ]
    gravar("unidades_conservacao", ucs)

    localidades = json.loads((SIGGARR / "localidades.geojson").read_text(encoding="utf-8"))["features"]
    gravar(
        "localidades",
        [
            feicao(
                f["geometry"],
                {"nome": f["properties"]["nome"], "municipio": f["properties"].get("municipio"), "tipo": "Localidade"},
                simplificar=False,
            )
            for f in localidades
            if f.get("geometry")
        ],
    )

    rodovias = json.loads((SIGGARR / "rodovias.geojson").read_text(encoding="utf-8"))["features"]
    gravar(
        "rodovias",
        [
            feicao(
                f["geometry"],
                {
                    "nome": nome_da_rodovia(f["properties"].get("codtrechor")),
                    "tipo": f"Rodovia {str(f['properties'].get('jurisdicao') or '').lower()}".strip(),
                    # pavimentado, revestimento primário ou desconhecido (as vicinais):
                    # o mais perto da largura que o SIGGARR informa (docs/pesquisa/barreiras.md)
                    "revestimento": f["properties"].get("revestimen") or "Desconhecido",
                },
            )
            for f in rodovias
            if f.get("geometry")
        ],
    )


if __name__ == "__main__":
    main()
