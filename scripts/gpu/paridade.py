"""Prova de paridade: o motor em GPU dá a mesma hora de chegada que o do navegador?

Lê os casos gravados por scripts/gpu/despejar_paridade.mjs, roda
motor_gpu.simular e compara célula a célula com o resultado do motor JS.

Uso: python scripts/gpu/paridade.py [--precisao 64|32] [--lote 1]
"""

import argparse
import json
import sys
import time
from pathlib import Path

import numpy as np
import torch

sys.path.insert(0, str(Path(__file__).resolve().parent))
from motor_gpu import Vizinhanca, minutos_dos_passos, simular  # noqa: E402

RAIZ = Path(__file__).resolve().parent.parent.parent
PASTA = RAIZ / "dados" / "trabalho" / "gpu_paridade"


def carregar(caso, n_classes, n_viz):
    nome, n, h = caso["nome"], caso["n"], caso["nHoras"]
    ler = lambda sufixo, tipo: np.fromfile(PASTA / f"{nome}.{sufixo}.bin", dtype=tipo)  # noqa: E731
    return {
        "classes": ler("classes", np.uint8).reshape(n, n),
        "elevacao": ler("elevacao", np.float32).reshape(n, n) if caso["elevacao"] else None,
        "frente": ler("frente", np.int32),
        "chegada": ler("chegada", np.float64).reshape(n, n),
        "min_por_metro": ler("minpormetro", np.float32).reshape(h, n_classes, n_viz),
        "queima": ler("queima", np.uint8).reshape(h, n_classes).astype(bool),
    }


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--precisao", type=int, default=64)
    a = p.parse_args()
    dt = torch.float64 if a.precisao == 64 else torch.float32
    dev = torch.device("cuda")
    indice = json.loads((PASTA / "indice.json").read_text())
    viz = Vizinhanca(indice["vizinhos"])
    n_classes = indice["nClasses"]
    piores, tempos, iteracoes, celulas_diferentes = [], [], [], 0
    total_celulas_com_fogo = 0
    for caso in indice["casos"]:
        d = carregar(caso, n_classes, len(viz))
        n = caso["n"]
        classes = torch.from_numpy(d["classes"]).to(dev).unsqueeze(0)
        elev = torch.from_numpy(d["elevacao"]).to(dev, dt).unsqueeze(0) if d["elevacao"] is not None else None
        mpm = torch.from_numpy(d["min_por_metro"]).to(dev, dt).unsqueeze(0)
        queima = torch.from_numpy(d["queima"]).to(dev).unsqueeze(0)
        ign = torch.zeros(n * n, dtype=torch.bool, device=dev)
        frente = torch.from_numpy(d["frente"].astype(np.int64)).to(dev)
        # como no JS: só entra a célula da frente que queima em alguma hora
        cls_frente = classes.view(-1)[frente].long()
        queima_frente = queima[0][:, cls_frente].any(dim=0)
        ign[frente[queima_frente]] = True
        torch.cuda.synchronize()
        t0 = time.perf_counter()
        passos = minutos_dos_passos(viz, classes, elev, mpm, queima, caso["celula"])
        chegada, it = simular(viz, passos, ign.view(1, n, n), torch.tensor([caso["tempoMaximo"]], device=dev))
        torch.cuda.synchronize()
        tempos.append(time.perf_counter() - t0)
        iteracoes.append(it)
        gpu = chegada[0].double().cpu().numpy()
        js = d["chegada"]
        mesmo_alcance = np.isfinite(gpu) == np.isfinite(js)
        celulas_diferentes += int((~mesmo_alcance).sum())
        ambos = np.isfinite(gpu) & np.isfinite(js)
        total_celulas_com_fogo += int(np.isfinite(js).sum())
        dif = float(np.abs(gpu[ambos] - js[ambos]).max()) if ambos.any() else 0.0
        piores.append(dif)
        del passos
    print(f"casos: {len(piores)}  precisão: float{a.precisao}")
    print(f"células com alcance diferente: {celulas_diferentes} de {total_celulas_com_fogo} com fogo")
    print(f"maior diferença de hora de chegada: {max(piores):.6f} min (mediana por caso {np.median(piores):.2e})")
    print(f"GPU: {sum(tempos):.1f} s no total, {np.median(tempos) * 1000:.0f} ms por caso; iterações: mediana {np.median(iteracoes):.0f}, máx {max(iteracoes)}")
    print(f"JS (uma thread): {indice['milissegundosJs'] / 1000:.1f} s no total")


if __name__ == "__main__":
    main()
