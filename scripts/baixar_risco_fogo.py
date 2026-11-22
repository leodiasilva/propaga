"""Baixa do INPE (Programa Queimadas) os dias sem chuva e o Risco de Fogo
observados, um arquivo por dia, e guarda só o recorte de Roraima.

Fonte: https://dataserver-coids.inpe.br/queimadas/queimadas/riscofogo_meteorologia/observado/
  - numero_dias_sem_chuva: NDSC, dias seguidos com chuva <= 1 mm (grade de 0,1 grau)
  - risco_fogo: Risco de Fogo do INPE, de 0 a 1 (grade de 0,01 grau)

Saída: dados/brutos/inpe/<camada>/AAAAMMDD.npz (recorte em int16 ou uint8) e
dados/brutos/inpe/<camada>/grade.json (latitudes e longitudes do recorte).
Arquivos já baixados são pulados; pode ser interrompido e retomado.

Uso: python scripts/baixar_risco_fogo.py [--de 2023-08-01] [--ate hoje] [--camadas ndsc,rf]
"""

import argparse
import datetime as dt
import json
import os
import tempfile
import threading
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import netCDF4
import numpy as np

RAIZ = Path(__file__).resolve().parent.parent
SAIDA = RAIZ / "dados" / "brutos" / "inpe"
BASE = "https://dataserver-coids.inpe.br/queimadas/queimadas/riscofogo_meteorologia/observado"
# Roraima com folga (graus)
LAT = (-2.5, 6.0)
LON = (-66.0, -57.5)
TRAVA = threading.Lock()

CAMADAS = {
    "ndsc": {
        "pasta": "numero_dias_sem_chuva",
        "arquivo": "INPE_FireRiskModel_2.2_NDWR_{d}.nc",
        "variavel": "ndsc120",
        # 2023 fica em subpastas por mês
        "caminho": lambda dia: f"{dia:%Y}/{dia:%Y_%m}/" if dia.year == 2023 else f"{dia:%Y}/",
        "inicio": dt.date(2023, 8, 1),
    },
    "rf": {
        "pasta": "risco_fogo",
        "arquivo": "INPE_FireRiskModel_2.2_FireRisk_{d}.nc",
        "variavel": "rf",
        "caminho": lambda dia: f"{dia:%Y}/",
        # 2023 só existe num zip anual de 4,2 GB
        "inicio": dt.date(2024, 1, 1),
    },
}


def baixar(url, destino, tentativas=4):
    for tentativa in range(tentativas):
        try:
            with urllib.request.urlopen(url, timeout=120) as resposta, open(destino, "wb") as f:
                while bloco := resposta.read(1 << 20):
                    f.write(bloco)
            return True
        except urllib.error.HTTPError as erro:
            if erro.code == 404:
                return False
            time.sleep(5 * (tentativa + 1))
        except OSError:
            time.sleep(5 * (tentativa + 1))
    return False


def recortar(caminho, nome, variavel):
    with netCDF4.Dataset(caminho) as d:
        lat = d.variables["lat"][:]
        lon = d.variables["lon"][:]
        ilat = np.where((lat >= LAT[0]) & (lat <= LAT[1]))[0]
        ilon = np.where((lon >= LON[0]) & (lon <= LON[1]))[0]
        dados = d.variables[variavel][0, ilat.min() : ilat.max() + 1, ilon.min() : ilon.max() + 1]
        grade = {"lat": lat[ilat].round(4).tolist(), "lon": lon[ilon].round(4).tolist()}
    valores = np.ma.filled(dados.astype("float32"), np.nan)
    if nome == "rf":
        # 0 a 1 em passos de 1/250; 255 = sem dado
        saida = np.where(np.isnan(valores), 255, np.clip(np.round(valores * 250), 0, 250)).astype("uint8")
    else:
        saida = np.where(np.isnan(valores), -1, np.round(valores)).astype("int16")
    return saida, grade


def um_dia(nome, dia):
    c = CAMADAS[nome]
    pasta = SAIDA / nome
    destino = pasta / f"{dia:%Y%m%d}.npz"
    if destino.exists():
        return "já"
    arquivo = c["arquivo"].format(d=f"{dia:%Y%m%d}")
    # o dia mais recente fica na raiz da pasta, antes de ir para a do ano
    urls = [f"{BASE}/{c['pasta']}/{c['caminho'](dia)}{arquivo}", f"{BASE}/{c['pasta']}/{arquivo}"]
    with tempfile.TemporaryDirectory() as tmp:
        bruto = Path(tmp) / arquivo
        if not any(baixar(u, bruto) for u in urls):
            return "falta"
        # a biblioteca do NetCDF não aceita duas threads ao mesmo tempo
        try:
            with TRAVA:
                dados, grade = recortar(bruto, nome, c["variavel"])
        except (OSError, RuntimeError, KeyError):
            return "falta"
    np.savez_compressed(destino, dados=dados)
    arquivo_grade = pasta / "grade.json"
    if not arquivo_grade.exists():
        arquivo_grade.write_text(json.dumps(grade))
    return "ok"


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--de", default="2023-08-01")
    p.add_argument("--ate", default=dt.date.today().isoformat())
    p.add_argument("--camadas", default="ndsc,rf")
    p.add_argument("--processos", type=int, default=4)
    a = p.parse_args()
    de, ate = dt.date.fromisoformat(a.de), dt.date.fromisoformat(a.ate)
    tarefas = []
    for nome in a.camadas.split(","):
        (SAIDA / nome).mkdir(parents=True, exist_ok=True)
        dia = max(de, CAMADAS[nome]["inicio"])
        while dia <= ate:
            tarefas.append((nome, dia))
            dia += dt.timedelta(days=1)
    contagem = {}
    faltas = []
    with ThreadPoolExecutor(a.processos) as equipe:
        for i, ((nome, dia), resultado) in enumerate(zip(tarefas, equipe.map(lambda t: um_dia(*t), tarefas))):
            contagem[resultado] = contagem.get(resultado, 0) + 1
            if resultado == "falta":
                faltas.append(f"{nome} {dia}")
            if (i + 1) % 50 == 0:
                print(f"{i + 1}/{len(tarefas)} {contagem}", flush=True)
    print("pronto", contagem)
    if faltas:
        print("sem arquivo no INPE:", ", ".join(faltas))


if __name__ == "__main__":
    main()
