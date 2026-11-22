"""Cópia do motor de propagação do Propaga em PyTorch, para rodar na GPU.

É a mesma conta de src/motor/propagacao.js (hora de chegada pelo caminho
mínimo em 96 direções, com o clima mudando hora a hora e a declividade de
cada passo), mas resolvida de outro jeito: em vez do Dijkstra, que anda uma
célula por vez, todas as células são relaxadas ao mesmo tempo até nada mais
mudar (Bellman-Ford). Com tempos de percurso positivos e sem vantagem em
esperar, as duas formas chegam ao mesmo resultado. Assim a GPU calcula
muitos casos e muitos conjuntos de parâmetros de uma vez.

O motor do navegador continua sendo a referência: os números da tela saem
dele. Este aqui serve à pesquisa (calibração e conjuntos grandes de
cenários) e é conferido contra ele por scripts/gpu/paridade.py.

As taxas (minutos por metro por hora, classe e direção) chegam prontas, como
o motor JS as calcula; o cálculo das taxas na GPU fica em taxa_gpu.py.
"""

import math

import torch

DECLIVE_MAXIMO_GRAUS = 20.0  # src/motor/taxa.js
CLASSE_DE_BORDA = 255  # fora da grade: não queima


def fator_de_declive(dz, distancia):
    """O mesmo fatorDeDeclive de taxa.js; NaN (sem altitude) vale 1."""
    graus = torch.rad2deg(torch.atan(dz / distancia)).clamp(-DECLIVE_MAXIMO_GRAUS, DECLIVE_MAXIMO_GRAUS)
    sobe = torch.pow(2.0, graus / 10)
    c = torch.pow(2.0, -graus / 10)
    desce = c / (2 * c - 1)
    fator = torch.where(graus >= 0, sobe, desce)
    return torch.where(torch.isnan(dz), torch.ones_like(fator), fator)


class Vizinhanca:
    """Os vizinhos de propagacao.js (lidos do JS, para não haver duas versões)."""

    def __init__(self, vizinhos):
        self.lista = vizinhos
        self.raio = max(max(abs(v["dc"]), abs(v["dl"])) for v in vizinhos)

    def __len__(self):
        return len(self.lista)


def _recorte(p, raio, n, dl, dc):
    """Valor na célula (lin + dl, col + dc) para cada célula da grade n x n."""
    return p[..., raio + dl : raio + dl + n, raio + dc : raio + dc + n]


def minutos_dos_passos(viz, classes, elevacao, min_por_metro, queima, celula):
    """
    Minutos de cada passo, por hora, direção e célula de DESTINO.

    classes: [B, n, n] (uint8 ou long); elevacao: [B, n, n] float ou None
    min_por_metro: [B, H, 256, K]; queima: [B, H, 256] (bool)
    Devolve [B, H, K, n, n], com inf onde o passo é bloqueado ou a origem
    está fora da grade.
    """
    b, n, _ = classes.shape
    h = min_por_metro.shape[1]
    r = viz.raio
    dispositivo = min_por_metro.device
    cls = torch.nn.functional.pad(classes.long(), (r, r, r, r), value=CLASSE_DE_BORDA)
    if elevacao is not None:
        elev = torch.nn.functional.pad(elevacao, (r, r, r, r), value=float("nan"))
    saida = torch.empty((b, h, len(viz), n, n), dtype=min_por_metro.dtype, device=dispositivo)
    lote = torch.arange(b, device=dispositivo).view(b, 1, 1, 1)
    hora = torch.arange(h, device=dispositivo).view(1, h, 1, 1)
    for k, v in enumerate(viz.lista):
        dc, dl = v["dc"], v["dl"]
        # a origem do passo que chega a cada célula é (lin - dl, col - dc)
        soma = torch.zeros((b, h, n, n), dtype=min_por_metro.dtype, device=dispositivo)
        bloqueado = torch.zeros((b, h, n, n), dtype=torch.bool, device=dispositivo)
        for pc, pl, fracao in v["trechos"]:
            c = _recorte(cls, r, n, pl - dl, pc - dc).unsqueeze(1)  # [B,1,n,n]
            soma += fracao * min_por_metro[lote, hora, c, k]
            bloqueado |= ~queima[lote, hora, c]
        for pc, pl in v["cantos"]:
            c = _recorte(cls, r, n, pl - dl, pc - dc).unsqueeze(1)
            bloqueado |= ~queima[lote, hora, c]
        # origem fora da grade
        origem = _recorte(cls, r, n, -dl, -dc).unsqueeze(1)
        bloqueado |= origem == CLASSE_DE_BORDA
        metros = v["distancia"] * celula
        minutos = soma * metros
        if elevacao is not None:
            dz = elevacao - _recorte(elev, r, n, -dl, -dc)
            minutos = minutos / fator_de_declive(dz, metros).unsqueeze(1)
        saida[:, :, k] = torch.where(bloqueado, torch.full_like(minutos, math.inf), minutos)
    return saida


def simular(viz, passos, ignicao, tempo_maximo, max_iteracoes=100000):
    """
    Hora de chegada (minutos) por relaxação paralela.

    passos: [B, H, K, n, n] de minutos_dos_passos
    ignicao: [B, n, n] bool (células já em chamas)
    tempo_maximo: [B] em minutos
    Devolve ([B, n, n] com inf onde o fogo não chega, número de iterações).
    """
    b, h, k_total, n, _ = passos.shape
    r = viz.raio
    dt = passos.dtype
    inf = torch.tensor(math.inf, dtype=dt, device=passos.device)
    tmax = tempo_maximo.to(dt).view(b, 1, 1)
    # a ignição só vale onde há combustível em alguma hora (como no JS):
    # basta que algum passo saindo dela não seja bloqueado pela origem; o
    # chamador já filtra isso, aqui só zera o tempo
    chegada = torch.where(ignicao, torch.zeros((), dtype=dt, device=passos.device), inf).expand(b, n, n).clone()
    ultima_hora = h - 1
    for iteracao in range(1, max_iteracoes + 1):
        p = torch.nn.functional.pad(chegada, (r, r, r, r), value=math.inf)
        nova = chegada.clone()
        for k, v in enumerate(viz.lista):
            t = _recorte(p, r, n, -v["dl"], -v["dc"]).clone()  # chegada na origem
            ativo = torch.isfinite(t)
            if not bool(ativo.any()):
                continue
            passo_k = passos[:, :, k]  # [B,H,n,n]
            resto = torch.ones_like(t)
            resultado = torch.full_like(t, math.inf)
            for _ in range(h + 1):
                hora = torch.clamp(torch.floor(t / 60), max=ultima_hora).clamp(min=0).long()
                ultima = hora == ultima_hora
                fim = torch.where(ultima, inf, (hora + 1).to(dt) * 60)
                minutos = torch.gather(passo_k, 1, hora.unsqueeze(1)).squeeze(1)
                chega = t + resto * minutos
                pronto = ativo & (chega <= fim)
                resultado = torch.where(pronto, chega, resultado)
                ativo = ativo & ~pronto & ~ultima
                finito = torch.isfinite(minutos)
                resto = torch.where(ativo & finito, resto - (fim - t) / minutos, resto)
                t = torch.where(ativo, fim, t)
                ativo = ativo & (t <= tmax)
                if not bool(ativo.any()):
                    break
            resultado = torch.where(resultado <= tmax, resultado, inf)
            nova = torch.minimum(nova, resultado)
        if torch.equal(nova, chegada):
            return chegada, iteracao
        chegada = nova
    return chegada, max_iteracoes
