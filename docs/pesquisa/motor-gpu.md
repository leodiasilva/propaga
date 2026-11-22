# Motor de propagação na GPU

Teste de 22/11/2026: vale a pena rodar o motor na GPU (NVIDIA RTX A4000, PyTorch 2.13 com CUDA 12.6) para acelerar a calibração e os conjuntos grandes de cenários?

## Como foi feito

- `scripts/gpu/motor_gpu.py` é uma cópia do motor de `src/motor/propagacao.js` em PyTorch. A conta é a mesma: hora de chegada pelo caminho mínimo em 96 direções, clima mudando hora a hora e declividade em cada passo. Só o método muda. Em vez do Dijkstra, que avança uma célula por vez, todas as células são relaxadas ao mesmo tempo até nada mais mudar (Bellman-Ford). Com tempos de percurso positivos, as duas formas chegam à mesma resposta.
- A vizinhança é lida do próprio JS (`VIZINHOS`, exportado por `propagacao.js`), para não haver duas versões.
- `scripts/gpu/despejar_paridade.mjs` grava 60 casos reais (40 pares curtos e 20 longos) com as entradas exatas do motor e a hora de chegada calculada pelo JS. `scripts/gpu/paridade.py` roda a GPU nos mesmos casos e compara.

## Resultado

**Paridade:** em 60 casos, nenhuma das 36.527 células com fogo teve alcance diferente. A maior diferença de hora de chegada foi de 0,0003 min, em precisão dupla. A cópia está correta.

**Desempenho** (`scripts/gpu/desempenho.py`, um caso curto repetido em lote):

| Precisão | Lote | Preparo dos passos | Propagação | Total por caso |
|---|---|---|---|---|
| float32 | 1 | 181 ms | 387 ms | 568 ms |
| float32 | 32 | 133 ms | 108 ms | 241 ms |
| float64 | 32 | 244 ms | 231 ms | 475 ms |
| **Motor JS, numa thread do processador** | | | | **8 ms** |

**A GPU fica cerca de 30 vezes mais lenta por caso.** O motivo está no problema, não na placa:

- O fogo de um par curto atinge algumas centenas de células numa janela de 160 mil (401 × 401).
- O Dijkstra só visita as células que o fogo alcança. A versão paralela calcula todas as células da janela, em 96 direções, a cada iteração.
- A conta útil é pequena e esparsa, o que favorece o processador. Com 14 núcleos, o motor JS avalia cerca de 2.600 casos em segundos.

Recortar a janela em torno do fogo reduziria a desvantagem, mas não a inverteria sem um trabalho grande. Para a calibração, o motor JS em paralelo no processador continua mais rápido. Tem ainda a vantagem de ser exatamente o código da demo.

## Onde a GPU ajuda

- Em modelos aprendidos com muitos dados, como o ciclo diário de atividade do fogo a partir dos 443 mil focos de todos os satélites do INPE em Roraima, ou uma correção aprendida do erro do motor.
- No processamento de imagens e rasters grandes (GOES, Sentinel-2).
- Num motor para fogos muito grandes ou para mapas de probabilidade com milhares de cenários em janelas inteiras, que é tema de pesquisa depois do concurso.

A cópia em PyTorch fica no repositório, provada igual ao motor do navegador, para esses usos.
