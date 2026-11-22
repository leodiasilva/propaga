"""Mede o desempenho do motor em GPU por tamanho de lote e precisão.

Repete um caso de paridade B vezes e mede, separadamente, o preparo dos
passos e a propagação. Uso: python scripts/gpu/desempenho.py
"""

import json
import sys
import time
from pathlib import Path

import numpy as np
import torch

sys.path.insert(0, str(Path(__file__).resolve().parent))
from motor_gpu import Vizinhanca, minutos_dos_passos, simular  # noqa: E402
from paridade import PASTA, carregar  # noqa: E402


def main():
    dev = torch.device("cuda")
    indice = json.loads((PASTA / "indice.json").read_text())
    viz = Vizinhanca(indice["vizinhos"])
    caso = next(c for c in indice["casos"] if c["nHoras"] <= 4)
    d = carregar(caso, indice["nClasses"], len(viz))
    n = caso["n"]
    for dt in (torch.float32, torch.float64):
        for b in (1, 8, 32):
            classes = torch.from_numpy(d["classes"]).to(dev).unsqueeze(0).expand(b, n, n).contiguous()
            elev = torch.from_numpy(d["elevacao"]).to(dev, dt).unsqueeze(0).expand(b, n, n).contiguous() if d["elevacao"] is not None else None
            mpm = torch.from_numpy(d["min_por_metro"]).to(dev, dt).unsqueeze(0).expand(b, -1, -1, -1).contiguous()
            queima = torch.from_numpy(d["queima"]).to(dev).unsqueeze(0).expand(b, -1, -1).contiguous()
            ign = torch.zeros(n * n, dtype=torch.bool, device=dev)
            ign[torch.from_numpy(d["frente"].astype(np.int64)).to(dev)] = True
            ign = ign.view(1, n, n).expand(b, n, n)
            tmax = torch.full((b,), float(caso["tempoMaximo"]), device=dev)
            for _ in range(2):  # a primeira rodada aquece
                torch.cuda.synchronize()
                t0 = time.perf_counter()
                passos = minutos_dos_passos(viz, classes, elev, mpm, queima, caso["celula"])
                torch.cuda.synchronize()
                t1 = time.perf_counter()
                _, it = simular(viz, passos, ign, tmax)
                torch.cuda.synchronize()
                t2 = time.perf_counter()
            print(f"{str(dt)[6:]:8} lote {b:3}: preparo {1000 * (t1 - t0) / b:7.1f} ms/caso, propagação {1000 * (t2 - t1) / b:7.1f} ms/caso ({it} iterações)")
            del passos
            torch.cuda.empty_cache()
    print(f"JS: {caso['msJs']:.0f} ms neste caso, numa thread")


if __name__ == "__main__":
    main()
