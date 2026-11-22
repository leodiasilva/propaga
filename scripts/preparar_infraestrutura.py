"""Prepara as camadas de população e infraestrutura que o painel de impacto usa.

Saída, em public/dados/infraestrutura/:
  populacao.json               células da Grade Estatística do Censo 2022 (IBGE)
                               com gente: centro, lado (200 m ou 1 km) e pessoas
  escolas.geojson              estabelecimentos de ensino de Roraima, do CNEFE 2022 (IBGE)
  saude.geojson                estabelecimentos de saúde de Roraima, do CNES
                               (Ministério da Saúde), só os de atendimento ao público
  linhas_transmissao.geojson   linhas de transmissão existentes em Roraima e
                               arredores, do Webmap da EPE (base ANEEL e ONS)

Só ficam os campos que a tela mostra: nome e tipo. Nada de endereço, telefone,
CNPJ, e-mail, profissional ou paciente. Consultórios isolados e clínicas
privadas, que muitas vezes levam o nome de uma pessoa, ficam de fora.

Os arquivos brutos ficam em dados/brutos/<fonte>/ (fora do git); se já
existirem, não são baixados de novo.

Uso:  python scripts/preparar_infraestrutura.py
Requer: shapely, pyogrio
"""

import csv
import json
import math
import re
import time
import urllib.parse
import urllib.request
import zipfile
from pathlib import Path

import pyogrio
from shapely.geometry import box, mapping, shape
from shapely.ops import transform

RAIZ = Path(__file__).resolve().parent.parent
BRUTOS = RAIZ / "dados" / "brutos"
SAIDA = RAIZ / "public" / "dados" / "infraestrutura"
RORAIMA = RAIZ / "public" / "dados" / "roraima.geojson"

# Caixa de Roraima com folga: a janela da simulação passa da divisa.
CAIXA = (-65.2, -2.0, -58.5, 5.6)
CASAS = 5  # casas decimais das coordenadas dos pontos e linhas; cerca de 1 m
CASAS_POP = 4  # centro das células de população; cerca de 11 m
TOLERANCIA = 0.0005  # graus; cerca de 55 m, como as rodovias

UA = {"User-Agent": "Mozilla/5.0 (preparo de dados abertos)"}

# --- Grade Estatística do Censo 2022 ---------------------------------------
GRADE = "https://geoftp.ibge.gov.br/recortes_para_fins_estatisticos/grade_estatistica/censo_2022/grade_estatistica/"
# quadrantes de 500 km que cobrem a caixa (índice em grade_500km/BR500KM.zip)
QUADRANTES = [71, 72, 73, 81, 82, 83, 92, 93]

# --- CNEFE 2022 --------------------------------------------------------------
CNEFE = "https://ftp.ibge.gov.br/Cadastro_Nacional_de_Enderecos_para_Fins_Estatisticos/Censo_Demografico_2022/Arquivos_CNEFE/CSV/UF/14_RR.zip"
ESPECIE_ENSINO = "4"
NOMES_GENERICOS = {"", "ESCOLA", "ESCOLA MUNICIPAL", "ESCOLA ESTADUAL", "ESCOLA PUBLICA", "CRECHE", "CRECHE MUNICIPAL", "SALA ANEXO"}
NAO_E_ESCOLA = re.compile(r"\b(ABANDONAD|DESATIVAD|FECHAD)|^CASA$")
# Sem uma destas palavras, o nome pode ser só o de uma pessoa: fica o nome
# genérico com a localidade, para não publicar nome de pessoa com coordenada.
INSTITUICAO = re.compile(
    r"\b(ESC|ESCOLA|ESCOLINHA|ESCOLAR|CRECHE|COLEGIO|CENTRO|INSTITUTO|FACULDADE|UNIVERSIDADE|UNIDADE|"
    r"EDUCA\w*|EDUCANDARIO|ENSINO|CEI|CEMEI|EMEF|EE|EM|IFRR|UFRR|UERR|SESC|SENAI|SENAC|SESI|"
    r"FUNDACAO|NUCLEO|ANEXO|JARDIM|SEMINARIO|CURSO|INDIGENA)\b"
)

# --- CNES ------------------------------------------------------------------
CNES = "https://apidadosabertos.saude.gov.br/cnes/estabelecimentos"
# Só os tipos de atendimento ao público; ficam de fora consultórios
# isolados (22), clínicas e centros de especialidade (36), farmácias (43),
# apoio diagnóstico (39), unidades móveis (32, 40, 42) e serviços sem
# atendimento no local.
TIPOS_SAUDE = {
    1: "Posto de saúde",
    2: "Unidade básica de saúde",
    4: "Policlínica",
    5: "Hospital geral",
    7: "Hospital especializado",
    15: "Unidade mista de saúde",
    20: "Pronto-socorro geral",
    21: "Pronto-socorro especializado",
    61: "Centro de parto normal",
    62: "Hospital-dia",
    70: "Centro de atenção psicossocial",
    71: "Centro de apoio à saúde da família",
    72: "Unidade de atenção à saúde indígena",
    73: "Pronto atendimento",
}

# --- Linhas de transmissão -------------------------------------------------
EPE = "https://gisepeprd2.epe.gov.br/arcgis/rest/services/SMA/WMS_Webmap_EPE/MapServer/21/query"


def baixar(url, destino):
    if destino.exists():
        return destino
    destino.parent.mkdir(parents=True, exist_ok=True)
    pedido = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(pedido, timeout=600) as resposta:
        destino.write_bytes(resposta.read())
    return destino


def ler_json(url):
    pedido = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(pedido, timeout=120) as resposta:
        return json.loads(resposta.read().decode("utf-8"))


def arredondar(coordenadas, casas=CASAS):
    if isinstance(coordenadas[0], (int, float)):
        return [round(coordenadas[0], casas), round(coordenadas[1], casas)]
    return [arredondar(c, casas) for c in coordenadas]


def ponto(lon, lat, propriedades):
    return {
        "type": "Feature",
        "geometry": {"type": "Point", "coordinates": arredondar([lon, lat])},
        "properties": propriedades,
    }


def gravar(nome, conteudo):
    SAIDA.mkdir(parents=True, exist_ok=True)
    arquivo = SAIDA / nome
    arquivo.write_text(json.dumps(conteudo, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"{nome}: {arquivo.stat().st_size / 1024:.0f} kB")


def titulo(texto):
    """Nome em caixa de título, para não aparecer tudo em maiúsculas na tela."""
    pequenas = {"de", "da", "do", "das", "dos", "e", "em", "a", "o"}
    siglas = {"ubs", "upa", "caps", "eja", "ii", "iii", "iv", "uerr", "ufrr", "ifrr", "sesc", "senai", "senac", "hgr"}
    palavras = (texto or "").strip().lower().split()
    saida = []
    for i, p in enumerate(palavras):
        if p in siglas:
            saida.append(p.upper())
        elif p in pequenas and i:
            saida.append(p)
        else:
            saida.append(p.capitalize())
    return " ".join(saida)


def roraima():
    return shape(json.loads(RORAIMA.read_text(encoding="utf-8"))["features"][0]["geometry"])


# ---------------------------------------------------------------------------


def populacao(limite):
    pasta = BRUTOS / "ibge-grade"
    celulas = []
    total_rr = 0
    for q in QUADRANTES:
        arquivo = baixar(f"{GRADE}grade_id{q}.zip", pasta / f"grade_id{q}.zip")
        tabela = pyogrio.read_dataframe(
            f"/vsizip/{arquivo.as_posix()}/grade_id{q}.shp",
            columns=["ID_UNICO", "TOTAL"],
            bbox=CAIXA,
            where="TOTAL > 0",
        )
        for id_unico, pessoas, geometria in zip(tabela.ID_UNICO, tabela.TOTAL, tabela.geometry):
            centro = geometria.centroid
            if not (CAIXA[0] <= centro.x <= CAIXA[2] and CAIXA[1] <= centro.y <= CAIXA[3]):
                continue
            lado = 200 if id_unico.startswith("200M") else 1000
            celulas.append((round(centro.x, CASAS_POP), round(centro.y, CASAS_POP), lado, int(pessoas)))
            if limite.contains(centro):
                total_rr += int(pessoas)
    celulas.sort(key=lambda c: (-c[1], c[0]))
    gravar(
        "populacao.json",
        {
            "fonte": "IBGE, Grade Estatística do Censo Demográfico 2022",
            "campos": ["longitude", "latitude", "lado_m", "pessoas"],
            "celulas": [v for c in celulas for v in c],
        },
    )
    print(f"  {len(celulas)} células com gente na caixa; {total_rr} pessoas em células com centro em Roraima")
    return total_rr


def escolas(limite):
    arquivo = baixar(CNEFE, BRUTOS / "ibge-cnefe" / "14_RR.zip")
    feicoes = []
    with zipfile.ZipFile(arquivo) as z, z.open("14_RR.csv") as bruto:
        linhas = csv.DictReader((l.decode("utf-8", "replace") for l in bruto), delimiter=";")
        for linha in linhas:
            if linha["COD_ESPECIE"] != ESPECIE_ENSINO:
                continue
            nome = " ".join(linha["DSC_ESTABELECIMENTO"].split()).upper()
            if NAO_E_ESCOLA.search(nome):
                continue
            if nome in NOMES_GENERICOS or not INSTITUICAO.search(nome):
                nome = "" if nome not in NOMES_GENERICOS else nome
                lugar = titulo(linha["DSC_LOCALIDADE"])
                nome = f"{titulo(nome or 'escola')} ({lugar})" if lugar else titulo(nome or "escola")
            else:
                nome = titulo(nome)
            lon, lat = float(linha["LONGITUDE"]), float(linha["LATITUDE"])
            feicoes.append(ponto(lon, lat, {"nome": nome, "tipo": "Escola"}))
    # o mesmo estabelecimento pode aparecer em mais de um endereço vizinho
    unicas = {}
    for f in feicoes:
        lon, lat = f["geometry"]["coordinates"]
        unicas.setdefault((f["properties"]["nome"], round(lon, 3), round(lat, 3)), f)
    feicoes = list(unicas.values())
    gravar("escolas.geojson", {"type": "FeatureCollection", "features": feicoes})
    em_rr = sum(1 for f in feicoes if limite.contains(shape(f["geometry"])))
    print(f"  {len(feicoes)} escolas ({em_rr} dentro do limite estadual)")
    return len(feicoes)


def estabelecimentos_cnes():
    destino = BRUTOS / "cnes" / "estabelecimentos_rr.json"
    if destino.exists():
        return json.loads(destino.read_text(encoding="utf-8"))
    todos = []
    pagina = 0  # nesta API, "offset" é o número da página, não do registro
    while True:
        parametros = urllib.parse.urlencode({"codigo_uf": 14, "limit": 20, "offset": pagina})
        registros = ler_json(f"{CNES}?{parametros}")["estabelecimentos"]
        todos.extend(registros)
        if len(registros) < 20:
            break
        pagina += 1
        time.sleep(0.2)
    destino.parent.mkdir(parents=True, exist_ok=True)
    destino.write_text(json.dumps(todos, ensure_ascii=False), encoding="utf-8")
    return todos


def saude():
    feicoes = []
    for e in estabelecimentos_cnes():
        tipo = TIPOS_SAUDE.get(e.get("codigo_tipo_unidade"))
        lat = e.get("latitude_estabelecimento_decimo_grau")
        lon = e.get("longitude_estabelecimento_decimo_grau")
        # motivo de desabilitação preenchido: o estabelecimento não está ativo
        if not tipo or e.get("codigo_motivo_desabilitacao_estabelecimento") or lat is None or lon is None:
            continue
        if not (CAIXA[0] <= lon <= CAIXA[2] and CAIXA[1] <= lat <= CAIXA[3]):
            continue  # coordenada errada no cadastro
        nome = titulo(e.get("nome_fantasia") or e.get("nome_razao_social"))
        feicoes.append(ponto(lon, lat, {"nome": nome, "tipo": tipo}))
    gravar("saude.geojson", {"type": "FeatureCollection", "features": feicoes})
    print(f"  {len(feicoes)} estabelecimentos de saúde")
    return len(feicoes)


def em_km(geometria):
    """Projeção local simples (equirretangular), suficiente perto do equador."""
    return transform(lambda x, y, z=None: (x * 111.32 * math.cos(math.radians(y)), y * 110.57), geometria)


def nome_da_linha(nome):
    """'LT 500 kV Equador - Boa Vista, C1 (CD)' vira 'LT 500 kV Equador - Boa Vista': os circuitos seguem juntos."""
    return re.sub(r",\s*C\d+.*$", "", (nome or "").strip())


def linhas_transmissao(limite):
    destino = BRUTOS / "epe" / "linhas_transmissao_existentes.geojson"
    if not destino.exists():
        parametros = urllib.parse.urlencode(
            {
                "where": "1=1",
                "geometry": ",".join(map(str, CAIXA)),
                "geometryType": "esriGeometryEnvelope",
                "inSR": 4326,
                "spatialRel": "esriSpatialRelIntersects",
                "outFields": "Nome,Tensao,Ano_Opera,Extensao",
                "outSR": 4326,
                "f": "geojson",
            }
        )
        destino.parent.mkdir(parents=True, exist_ok=True)
        destino.write_text(json.dumps(ler_json(f"{EPE}?{parametros}"), ensure_ascii=False), encoding="utf-8")
    brutas = json.loads(destino.read_text(encoding="utf-8"))["features"]
    caixa = box(*CAIXA)
    por_nome = {}
    for f in brutas:
        p = f["properties"]
        nome = nome_da_linha(p["Nome"])
        por_nome.setdefault(nome, {"tensao": p["Tensao"], "geometrias": []})["geometrias"].append(shape(f["geometry"]))
    feicoes = []
    km_rr = 0.0
    for nome, dados in sorted(por_nome.items()):
        # circuitos paralelos (C1 e C2) seguem o mesmo traçado: fica o mais longo
        tracado = max(dados["geometrias"], key=lambda g: g.length).intersection(caixa)
        if tracado.is_empty:
            continue
        km_rr += em_km(tracado.intersection(limite)).length
        tracado = tracado.simplify(TOLERANCIA, preserve_topology=False)
        g = mapping(tracado)
        if g["type"] not in ("LineString", "MultiLineString"):
            continue
        feicoes.append(
            {
                "type": "Feature",
                "geometry": {"type": g["type"], "coordinates": arredondar(g["coordinates"])},
                "properties": {"nome": nome, "tipo": f"Linha de transmissão {dados['tensao']:.0f} kV"},
            }
        )
    gravar("linhas_transmissao.geojson", {"type": "FeatureCollection", "features": feicoes})
    print(f"  {len(feicoes)} linhas; {km_rr:.0f} km de traçado dentro de Roraima")
    return km_rr


def main():
    limite = roraima()
    populacao(limite)
    escolas(limite)
    saude()
    linhas_transmissao(limite)


if __name__ == "__main__":
    main()
