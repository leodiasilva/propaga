"""Baixa o produto de fogo do GOES-East (ABI L2 Fire/Hot Spot, FDCF, disco
inteiro, 2 km, a cada 10 min) nas horas dos casos longos de calibração, e
guarda só o recorte de Roraima.

O arquivo do disco inteiro tem de 1,7 a 3 MB; é lido na memória, recortado e
descartado. Fica no disco só o recorte (máscara e potência), alguns KB por hora.

Fonte: buckets públicos da NOAA na AWS, acesso HTTP anônimo, sem conta.
- noaa-goes16 até 06/04/2025 (GOES-16 era o GOES-East);
- noaa-goes19 a partir de 07/04/2025 (GOES-19 assumiu como GOES-East).

Seleção dos dias: em cada mês, os N dias com mais casos de 6 a 12 h
(--dias-por-mes, padrão 2). Em cada dia, a primeira imagem de cada hora,
de uma hora antes do início a uma hora depois do fim de cada caso.

Uso:
    python scripts/goes/baixar_fdc.py [--dias-por-mes 2] [--processos 6]

Saída: dados/brutos/goes/fdc/AAAAMMDDHH.npz e dados/brutos/goes/selecao.json.
"""

import argparse
import datetime as dt
import io
import json
import re
import sys
import threading
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import netCDF4
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
from goes import JANELA, TROCA_GOES19  # noqa: E402

RAIZ = Path(__file__).resolve().parent.parent.parent
CASOS = RAIZ / "dados" / "trabalho" / "casos.ndjson"
SAIDA = RAIZ / "dados" / "brutos" / "goes"
FDC = SAIDA / "fdc"
HORA = 3600
# a biblioteca do HDF5 não aceita duas leituras ao mesmo tempo: só o download é paralelo
LEITURA = threading.Lock()


def bucket(t):
    return "noaa-goes19" if t >= TROCA_GOES19 else "noaa-goes16"


def ler_casos_longos():
    casos = []
    with open(CASOS, encoding="utf-8") as f:
        for linha in f:
            if not linha.strip():
                continue
            # só o começo da linha; as geometrias ficam para series_goes.py
            cab = linha[:400]
            horas = float(re.search(r'"horas":([0-9.]+)', cab).group(1))
            if horas < 6:
                continue
            ini = re.search(r'"inicio":"([^"]+)"', cab).group(1)
            fim = re.search(r'"fim":"([^"]+)"', cab).group(1)
            casos.append({"id": re.search(r'"id":"([^"]+)"', cab).group(1), "inicio": ini, "fim": fim, "horas": horas})
    return casos


def epoca(iso):
    return dt.datetime.fromisoformat(iso.replace("Z", "+00:00")).timestamp()


def selecionar(casos, dias_por_mes):
    por_dia = {}
    for c in casos:
        por_dia.setdefault(c["inicio"][:10], []).append(c)
    por_mes = {}
    for dia, lista in por_dia.items():
        por_mes.setdefault(dia[:7], []).append((dia, lista))
    dias = []
    for mes in sorted(por_mes):
        # mais casos primeiro; empate pela data, para a escolha ser repetível
        ordem = sorted(por_mes[mes], key=lambda x: (-len(x[1]), x[0]))
        dias.extend(d for d, _ in ordem[:dias_por_mes])
    escolhidos = [c for d in sorted(dias) for c in por_dia[d]]
    horas = set()
    for c in escolhidos:
        t = int(epoca(c["inicio"]) // HORA) * HORA - HORA
        while t <= epoca(c["fim"]) + HORA:
            horas.add(t)
            t += HORA
    return sorted(dias), escolhidos, sorted(horas)


def obter(url, tentativas=4):
    for i in range(tentativas):
        try:
            with urllib.request.urlopen(url, timeout=60) as r:
                return r.read()
        except Exception:
            if i == tentativas - 1:
                raise
            time.sleep(2 * (i + 1))


def primeira_imagem(t):
    """Chave da primeira imagem FDCF da hora t, no bucket do GOES-East da época."""
    d = dt.datetime.fromtimestamp(t, dt.timezone.utc)
    prefixo = f"ABI-L2-FDCF/{d.year}/{d.timetuple().tm_yday:03d}/{d.hour:02d}/"
    for b in (bucket(t), "noaa-goes16" if bucket(t) == "noaa-goes19" else "noaa-goes19"):
        xml = obter(f"https://{b}.s3.amazonaws.com/?list-type=2&prefix={prefixo}").decode()
        chaves = sorted(re.findall(r"<Key>([^<]+\.nc)</Key>", xml))
        if chaves:
            return b, chaves[0]
    return None, None


def baixar_hora(t):
    d = dt.datetime.fromtimestamp(t, dt.timezone.utc)
    destino = FDC / f"{d:%Y%m%d%H}.npz"
    if destino.exists():
        return "já tinha"
    b, chave = primeira_imagem(t)
    if not chave:
        return "sem imagem"
    bruto = obter(f"https://{b}.s3.amazonaws.com/{chave}")
    with LEITURA, netCDF4.Dataset("fdc", memory=bruto) as nc:
        l0, l1, c0, c1 = JANELA
        mascara = np.asarray(nc["Mask"][l0:l1, c0:c1]).astype(np.int16)
        potencia = np.ma.filled(nc["Power"][l0:l1, c0:c1], 0).astype(np.float32)
        p = nc["goes_imager_projection"]
        projecao = {k: float(getattr(p, k)) for k in (
            "perspective_point_height", "semi_major_axis", "semi_minor_axis", "longitude_of_projection_origin")}
        x = np.asarray(nc["x"][c0:c1], dtype=np.float64)
        y = np.asarray(nc["y"][l0:l1], dtype=np.float64)
        inicio = nc.time_coverage_start
    potencia[mascara > 35] = 0
    temporario = destino.with_suffix(".tmp.npz")
    np.savez_compressed(
        temporario, mascara=mascara, potencia=potencia, x=x, y=y,
        projecao=json.dumps(projecao), inicio=inicio, satelite=b.replace("noaa-", ""), chave=chave,
    )
    temporario.replace(destino)  # o arquivo só aparece completo
    return f"{len(bruto) / 1e6:.1f} MB"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dias-por-mes", type=int, default=2)
    ap.add_argument("--processos", type=int, default=6)
    a = ap.parse_args()

    casos = ler_casos_longos()
    dias, escolhidos, horas = selecionar(casos, a.dias_por_mes)
    FDC.mkdir(parents=True, exist_ok=True)
    (SAIDA / "selecao.json").write_text(json.dumps({
        "diasPorMes": a.dias_por_mes, "dias": dias, "casos": [c["id"] for c in escolhidos],
        "horas": len(horas)}, indent=1))
    print(f"{len(casos)} casos longos; {len(dias)} dias escolhidos, {len(escolhidos)} casos, {len(horas)} horas")

    t0 = time.time()
    feitos = 0
    mb = 0.0
    with ThreadPoolExecutor(a.processos) as ex:
        for t, r in ex.map(_seguro, horas):
            feitos += 1
            if r.endswith("MB"):
                mb += float(r.split()[0])
            elif r != "já tinha":
                print(dt.datetime.fromtimestamp(t, dt.timezone.utc).isoformat(), r, flush=True)
            if feitos % 50 == 0:
                print(f"{feitos}/{len(horas)} horas, {mb:.0f} MB lidos, {time.time() - t0:.0f} s", flush=True)
    print(f"pronto: {feitos} horas, {mb:.0f} MB lidos e descartados, {time.time() - t0:.0f} s")


def _seguro(t):
    try:
        return t, baixar_hora(t)
    except Exception as e:  # uma hora com falha não derruba o resto
        return t, f"falhou: {e}"


if __name__ == "__main__":
    main()
