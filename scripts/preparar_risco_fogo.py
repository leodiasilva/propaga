"""Gera a camada opcional "Risco de Fogo (INPE)" publicada com o site: o Risco de
Fogo observado do dia mais recente, recortado para Roraima e pintado nas cinco
classes do próprio INPE. O dado é do Programa Queimadas (INPE); não é modelo do Propaga.

Fonte: https://dataserver-coids.inpe.br/queimadas/queimadas/riscofogo_meteorologia/observado/risco_fogo/
  (NetCDF diário de cerca de 11 MB para a América do Sul, grade de 0,01 grau, variável `rf` de 0 a 1)
Classes: Tabela 3.5 de "Método do cálculo do Risco de Fogo do Programa do INPE", versão 11 (2019).

Saída, em public/dados/risco_fogo/:
  risco_fogo.png   imagem com as classes (sem dado fica transparente), com as linhas
                   reamostradas para a projeção do mapa (Mercator)
  risco_fogo.json  a data do dado, os cantos da imagem, as classes e o crédito

Uso: python scripts/preparar_risco_fogo.py [--data 2026-12-11] [--arquivo caminho.nc]
Sem --data, tenta de ontem para trás, até 7 dias. Com --arquivo, lê o NetCDF já
baixado (a data continua vindo de --data ou do nome do arquivo).
"""

import argparse
import datetime as dt
import json
import re
import tempfile
import urllib.error
import urllib.request
from pathlib import Path

import netCDF4
import numpy as np
from PIL import Image

RAIZ = Path(__file__).resolve().parent.parent
SAIDA = RAIZ / "public" / "dados" / "risco_fogo"
BASE = "https://dataserver-coids.inpe.br/queimadas/queimadas/riscofogo_meteorologia/observado/risco_fogo"
NOME = "INPE_FireRiskModel_2.2_FireRisk_{d}.nc"
# a caixa do contorno de Roraima (public/dados/roraima.geojson), com pequena folga
OESTE, SUL, LESTE, NORTE = -64.9, -1.65, -58.8, 5.35
# limite de cima de cada classe (Tabela 3.5 do método do INPE); as cores são escolha do Propaga
CLASSES = [
    {"nome": "Mínimo", "faixa": "abaixo de 0,15", "ate": 0.15, "cor": "#8fbf6a"},
    {"nome": "Baixo", "faixa": "de 0,15 a 0,40", "ate": 0.40, "cor": "#f2e36b"},
    {"nome": "Médio", "faixa": "de 0,40 a 0,70", "ate": 0.70, "cor": "#f5a742"},
    {"nome": "Alto", "faixa": "de 0,70 a 0,95", "ate": 0.95, "cor": "#d9482b"},
    {"nome": "Crítico", "faixa": "acima de 0,95", "ate": 1.01, "cor": "#7a1230"},
]


def baixar(dia, destino):
    arquivo = NOME.format(d=f"{dia:%Y%m%d}")
    # o dia mais recente fica na raiz da pasta, antes de ir para a do ano
    for url in (f"{BASE}/{arquivo}", f"{BASE}/{dia:%Y}/{arquivo}"):
        try:
            with urllib.request.urlopen(url, timeout=180) as resposta, open(destino, "wb") as f:
                while bloco := resposta.read(1 << 20):
                    f.write(bloco)
            return url
        except (urllib.error.HTTPError, OSError):
            continue
    return None


def y_mercator(lat):
    return np.log(np.tan(np.pi / 4 + np.radians(lat) / 2))


def recortar(caminho):
    """Devolve o recorte (norte em cima), já com as linhas igualmente espaçadas em Mercator, e os limites."""
    with netCDF4.Dataset(caminho) as d:
        lat = np.asarray(d.variables["lat"][:])
        lon = np.asarray(d.variables["lon"][:])
        ilat = np.where((lat >= SUL) & (lat <= NORTE))[0]
        ilon = np.where((lon >= OESTE) & (lon <= LESTE))[0]
        dados = d.variables["rf"][0, ilat.min() : ilat.max() + 1, ilon.min() : ilon.max() + 1]
        lat, lon = lat[ilat], lon[ilon]
    valores = np.ma.filled(dados.astype("float32"), np.nan)
    passo = float(abs(lat[1] - lat[0]))
    sul, norte = float(lat.min()) - passo / 2, float(lat.max()) + passo / 2
    oeste, leste = float(lon.min()) - passo / 2, float(lon.max()) + passo / 2
    if lat[0] > lat[-1]:  # deixa a latitude crescente para o índice abaixo
        lat, valores = lat[::-1], valores[::-1]
    linhas = valores.shape[0]
    # centro de cada linha da imagem, do norte para o sul, igualmente espaçado em y de Mercator
    y = np.linspace(y_mercator(norte), y_mercator(sul), linhas * 2 + 1)[1::2]
    lat_da_linha = np.degrees(2 * np.arctan(np.exp(y)) - np.pi / 2)
    indice = np.clip(np.round((lat_da_linha - lat[0]) / passo).astype(int), 0, linhas - 1)
    return valores[indice], (oeste, sul, leste, norte)


def pintar(valores):
    rgba = np.zeros((*valores.shape, 4), dtype="uint8")
    contagem = []
    de = -np.inf
    for classe in CLASSES:
        dentro = (valores >= de) & (valores < classe["ate"]) if de != -np.inf else valores < classe["ate"]
        cor = classe["cor"].lstrip("#")
        rgba[dentro] = [int(cor[i : i + 2], 16) for i in (0, 2, 4)] + [255]
        contagem.append(int(dentro.sum()))
        de = classe["ate"]
    return rgba, contagem


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--data")
    p.add_argument("--arquivo")
    a = p.parse_args()
    SAIDA.mkdir(parents=True, exist_ok=True)

    with tempfile.TemporaryDirectory() as tmp:
        if a.arquivo:
            caminho = Path(a.arquivo)
            achado = re.search(r"(\d{8})", caminho.name)
            if not a.data and not achado:
                raise SystemExit("Com --arquivo, informe --data ou use o nome original do INPE (com a data).")
            dia = dt.date.fromisoformat(a.data) if a.data else dt.datetime.strptime(achado.group(1), "%Y%m%d").date()
            origem = f"{BASE}/{NOME.format(d=f'{dia:%Y%m%d}')}"
        else:
            hoje = dt.date.today()
            dias = [dt.date.fromisoformat(a.data)] if a.data else [hoje - dt.timedelta(days=n) for n in range(1, 8)]
            caminho = Path(tmp) / "rf.nc"
            for dia in dias:
                origem = baixar(dia, caminho)
                if origem:
                    break
            else:
                raise SystemExit("O servidor do INPE não entregou o Risco de Fogo de nenhum dos dias pedidos.")
        with netCDF4.Dataset(caminho) as d:
            titulo = getattr(d, "title", "")
        # o próprio arquivo diz de que dia é: confere com a data pedida
        if titulo and f"{dia:%Y%m%d}" not in titulo:
            raise SystemExit(f"O arquivo diz '{titulo}', e a data pedida é {dia}. Nada foi gravado.")
        valores, (oeste, sul, leste, norte) = recortar(caminho)

    rgba, contagem = pintar(valores)
    Image.fromarray(rgba, "RGBA").quantize(colors=8, method=Image.Quantize.FASTOCTREE).save(SAIDA / "risco_fogo.png", optimize=True)
    info = {
        "produto": "Risco de Fogo observado",
        "data": dia.isoformat(),
        "credito": "Risco de Fogo: Programa Queimadas, INPE",
        "fonte": origem,
        "metodo": "INPE, Método do cálculo do Risco de Fogo, versão 11 (2019), Tabela 3.5",
        "gerado": dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds"),
        "imagem": "risco_fogo.png",
        # cantos da imagem em [longitude, latitude]: noroeste, nordeste, sudeste, sudoeste
        "cantos": [[round(v, 4) for v in c] for c in ([oeste, norte], [leste, norte], [leste, sul], [oeste, sul])],
        "classes": [{k: c[k] for k in ("nome", "faixa", "cor")} for c in CLASSES],
    }
    # minificado, como todo .json de public/dados (src/peso.test.js confere)
    (SAIDA / "risco_fogo.json").write_text(json.dumps(info, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"Risco de Fogo de {dia}: {valores.shape[1]}x{valores.shape[0]} células; por classe: {contagem}; sem dado: {int(np.isnan(valores).sum())}")


if __name__ == "__main__":
    main()
