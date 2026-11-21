"""Prepara o mapa de derrubada datada da região de Roraima.

Junta os polígonos de corte raso do DETER (alertas quase diários) e do PRODES
(mapeamento anual), ambos do INPE pelo serviço público do TerraBrasilis, e
grava, para cada célula da grade de combustível (0,001 grau), o mês do corte
mais recente. Mata derrubada não queima como floresta em pé: vira galhada seca
no chão, que o fogo atravessa depressa.

Saídas:
  dados/trabalho/derrubada.bin   uint16, um valor por célula: meses desde
                                 janeiro de 2000 (0 = sem corte registrado)
  dados/brutos/desmatamento/     respostas brutas do serviço, para conferência

Uso:  python scripts/preparar_desmatamento.py
Requer: rasterio, numpy, shapely
"""

import json
import urllib.parse
import urllib.request
from pathlib import Path

import numpy as np
from rasterio.enums import MergeAlg
from rasterio.features import rasterize
from rasterio.transform import from_origin
from shapely.geometry import shape

RAIZ = Path(__file__).resolve().parent.parent
META = RAIZ / "public" / "dados" / "combustivel" / "meta.json"
BRUTOS = RAIZ / "dados" / "brutos" / "desmatamento"
SAIDA = RAIZ / "dados" / "trabalho" / "derrubada.bin"
WFS = "https://terrabrasilis.dpi.inpe.br/geoserver/ows"
CAIXA = (-64.9, -1.7, -58.8, 5.4)
ANO_INICIAL = 2018

# classes do DETER que indicam corte raso (mata removida)
CORTE_DETER = {"DESMATAMENTO_CR", "DESMATAMENTO_VEG", "CS_DESORDENADO", "CS_GEOMETRICO"}


def mes_desde_2000(data):
    ano, mes = int(data[:4]), int(data[5:7])
    return (ano - 2000) * 12 + mes


def baixar(camada, filtro, campos, arquivo):
    destino = BRUTOS / arquivo
    if destino.exists():
        return json.loads(destino.read_text(encoding="utf-8"))["features"]
    parametros = urllib.parse.urlencode(
        {
            "service": "WFS",
            "version": "2.0.0",
            "request": "GetFeature",
            "typeNames": camada,
            "outputFormat": "application/json",
            "srsName": "EPSG:4326",
            "propertyName": campos,
            "CQL_FILTER": filtro,
            "count": "200000",
        }
    )
    with urllib.request.urlopen(f"{WFS}?{parametros}", timeout=900) as resposta:
        texto = resposta.read().decode("utf-8")
    destino.write_text(texto, encoding="utf-8")
    return json.loads(texto)["features"]


def main():
    BRUTOS.mkdir(parents=True, exist_ok=True)
    caixa = f"BBOX(geom,{CAIXA[0]},{CAIXA[1]},{CAIXA[2]},{CAIXA[3]},'EPSG:4326')"

    deter = baixar(
        "deter-amz:deter_amz",
        f"{caixa} AND view_date >= '{ANO_INICIAL}-01-01'",
        "classname,view_date,geom",
        "deter.json",
    )
    prodes = baixar(
        "prodes-legal-amz:yearly_deforestation",
        f"{caixa} AND year >= {ANO_INICIAL}",
        "year,image_date,main_class,geom",
        "prodes.json",
    )

    formas = []
    for f in deter:
        p = f["properties"]
        if p.get("classname") in CORTE_DETER and f.get("geometry") and p.get("view_date"):
            formas.append((f["geometry"], mes_desde_2000(p["view_date"])))
    n_deter = len(formas)
    for f in prodes:
        p = f["properties"]
        if not f.get("geometry"):
            continue
        # a data da imagem é quando o corte foi visto; sem ela, agosto do ano PRODES
        data = p.get("image_date") or f"{p.get('year')}-08-01"
        formas.append((f["geometry"], mes_desde_2000(data)))
    print(f"DETER: {n_deter} cortes; PRODES: {len(formas) - n_deter} polígonos", flush=True)

    meta = json.loads(META.read_text(encoding="utf-8"))
    transformacao = from_origin(meta["oeste"], meta["norte"], meta["celulaGraus"], meta["celulaGraus"])
    # uma passada só, do corte mais antigo ao mais recente: com a fusão por
    # substituição, cada célula fica com o mês do corte mais novo
    formas.sort(key=lambda par: par[1])
    grade = rasterize(
        ((shape(geometria), mes) for geometria, mes in formas),
        out_shape=(meta["linhas"], meta["colunas"]),
        transform=transformacao,
        fill=0,
        dtype="uint16",
        merge_alg=MergeAlg.replace,
    )
    SAIDA.parent.mkdir(parents=True, exist_ok=True)
    grade.tofile(SAIDA)
    com = grade > 0
    print(f"{com.sum()} células com corte registrado ({com.sum() * 1.23:.0f} ha, aproximado)")
    anos = (grade[com] - 1) // 12 + 2000
    valores, contagem = np.unique(anos, return_counts=True)
    print("células por ano do corte:", dict(zip(valores.tolist(), contagem.tolist())))


if __name__ == "__main__":
    main()
