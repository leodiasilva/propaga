# Cicatriz de queima pelo Sentinel-2: triagem da vitrine

Rodada em 22/11/2026 por `scripts/reconstituicao/triagem_sentinel.py`, seguindo a regra da [ADR 0006](../produto/decisoes/0006-reconstituicao-por-passagem.md), escrita antes de qualquer medida da reconstituição.

## Como funciona

Para cada evento candidato (6 passagens ou mais, de 300 a 3.000 ha, centro em Roraima, de 01/2024 a 10/2026, repartidos entre os meses), o script procura no catálogo Earth Search (Element84) as cenas Sentinel-2 L2A da mesma órbita antes do início e depois do fim do evento (até 25 dias de cada lado), mascara nuvem e sombra com a camada SCL, e calcula a diferença de NBR (B8A e B12, 20 m) dentro e em volta do perímetro final do Censipam. Entre os pares possíveis, fica o de mais pixels válidos e menos dias entre as cenas.

## Regra de aceite (fixada antes de rodar)

- pelo menos **70%** dos pixels do perímetro válidos nas duas cenas;
- diferença de NBR acima de 0,10 em pelo menos **35%** do perímetro válido (cobertura);
- pelo menos **50%** da cicatriz detectada dentro do perímetro (pureza).

Nenhum critério usa a medida da reconstituição.

## Resultado

60 eventos candidatos: **8 aceitos**, 45 recusados com par de cenas, 6 sem cena antes ou depois, 1 com erro de leitura de cena.

Dos 45 recusados: 36 falharam na pureza, 21 na cobertura e 21 na nuvem (alguns em mais de um critério). A mediana dos pixels válidos foi de 75%.

| Evento | Início | Área | Passagens | Cena antes → depois | Válidos | Cobertura | Pureza |
|---|---|---|---|---|---|---|---|
| 4273479 | 10/02/2024 | 884 ha | 59 | 09/02 → 05/03/2024 | 75% | 58% | 70% |
| 4345887 | 05/03/2024 | 1.346 ha | 40 | 05/03 → 09/04/2024 | 95% | 63% | 69% |
| 4446709 | 09/04/2024 | 2.116 ha | 25 | 07/04 → 27/04/2024 | 77% | 60% | 94% |
| 4998227 | 08/10/2024 | 884 ha | 29 | 06/10 → 21/10/2024 | 96% | 36% | 61% |
| 5087901 | 01/11/2024 | 1.836 ha | 21 | 29/10 → 03/12/2024 | 72% | 57% | 60% |
| 6486251 | 17/02/2026 | 2.579 ha | 67 | 03/02 → 28/02/2026 | 81% | 52% | 67% |
| 6606749 | 06/04/2026 | 1.745 ha | 27 | 22/03 → 24/04/2026 | 94% | 41% | 64% |
| 7012682 | 02/10/2026 | 703 ha | 58 | 21/09 → 05/11/2026 | 100% | 39% | 91% |

Esses 8 são a vitrine, mesmo que a medida de reconstituição de algum deles saia ruim (a ficha mostra a medida como ela é).

## Leitura

- O contraste do fogo de capim no Sentinel-2 é fraco: só 13% dos candidatos passaram, e a pureza foi o critério que mais derrubou.
- Só 4 dos 8 aceitos têm menos de 20 dias entre as cenas; nos demais a rebrota pode já ter apagado parte do sinal, então a cicatriz detectada tende a ser menor que a real.
- A cicatriz usada no domínio é a detectada (diferença de NBR acima de 0,10) mais o que ficou sob nuvem, para o fogo não ser impedido de andar onde a imagem não enxerga.

## Os maiores de 2026 (26/11/2026)

A triagem acima sorteou eventos de 300 a 3.000 ha. A pedido do autor, para a vitrine mostrar incêndios grandes do ano, `scripts/reconstituicao/montar_maiores.py` tomou os **dez maiores eventos de 2026 do catálogo** (o de 22/11) que ainda não estavam na vitrine, na ordem da área, e aplicou a mesma regra de aceite, sem mudar nenhum limiar. A escolha foi pelo tamanho, antes de qualquer medida da reconstituição.

| Evento | Início | Área | Cena antes → depois | Válidos | Cobertura | Pureza | Resultado |
|---|---|---|---|---|---|---|---|
| 7156517 | 01/11/2026 | 5.379 ha | | | | | sem cena antes ou depois |
| 6497033 | 22/02/2026 | 5.320 ha | 18/02 → 28/02/2026 | 93% | 62% | 76% | **aceito** |
| 6516979 | 01/03/2026 | 4.572 ha | 28/02 → 22/03/2026 | 84% | 51% | 35% | recusado: pureza |
| 6501341 | 24/02/2026 | 4.469 ha | 18/02 → 22/03/2026 | 52% | 48% | 85% | recusado: nuvem |
| 7056438 | 08/10/2026 | 4.028 ha | 08/10 → 17/11/2026 | 23% | 57% | 51% | recusado: nuvem |
| 6493465 | 20/02/2026 | 3.322 ha | | | | | sem cena antes ou depois |
| 6540284 | 09/03/2026 | 3.117 ha | 28/02 → 22/03/2026 | 48% | 52% | 32% | recusado: nuvem e pureza |
| 7151250 | 31/10/2026 | 2.817 ha | 31/10 → 10/11/2026 | 80% | 67% | 70% | **aceito** |
| 6513187 | 28/02/2026 | 2.751 ha | 18/02 → 20/03/2026 | 41% | 79% | 28% | recusado: nuvem e pureza |
| 6475939 | 12/02/2026 | 2.630 ha | 03/02 → 18/02/2026 | 100% | 86% | 30% | recusado: pureza |

Dois aceitos em dez. A pureza baixa nos grandes incêndios de fevereiro e março vem das queimadas vizinhas: no pico da seca, a imagem mostra outras áreas queimadas em volta do perímetro do evento. As cicatrizes dos dois aceitos têm 4.939 ha (6497033) e 2.973 ha (7151250). A vitrine passa a ter dez eventos, e na tela os de 2026 e os maiores vêm primeiro.

### Os maiores de 2024 e de 2025

A mesma triagem, repetida nos dez maiores de cada ano que a tela consegue reconstituir (em 2024 há 11 eventos maiores ainda, de até 122.720 ha, que passam do limite de cálculo da tela e não foram candidatos).

| Ano | Evento | Início | Área | Cena antes → depois | Válidos | Cobertura | Pureza | Resultado |
|---|---|---|---|---|---|---|---|---|
| 2024 | 4441355 | 07/04 | 9.616 ha | 23/03 → 27/04 | 39% | 82% | 50% | recusado: nuvem |
| 2024 | 4277134 | 12/02 | 8.962 ha | 12/02 → 13/03 | 49% | 79% | 72% | recusado: nuvem |
| 2024 | 4341858 | 04/03 | 8.729 ha | 29/02 → 30/03 | 93% | 79% | 30% | recusado: pureza |
| 2024 | 4290827 | 18/02 | 8.313 ha | 17/02 → 10/03 | 25% | 76% | 81% | recusado: nuvem |
| 2024 | 4342159 | 04/03 | 7.732 ha | 22/02 → 07/04 | 59% | 90% | 33% | recusado: nuvem e pureza |
| 2024 | 4264307 | 05/02 | 7.364 ha | 23/01 → 13/03 | 62% | 80% | 61% | recusado: nuvem |
| 2024 | 4313013 | 24/02 | 6.190 ha | 24/02 → 09/04 | 99% | 74% | 51% | **aceito** |
| 2024 | 4359320 | 10/03 | 5.725 ha | 29/02 → 09/04 | 92% | 80% | 45% | recusado: pureza |
| 2024 | 4362837 | 11/03 | 5.331 ha | 17/02 → 07/04 | 58% | 88% | 36% | recusado: nuvem e pureza |
| 2024 | 4345176 | 05/03 | 4.987 ha | | | | | sem cena antes ou depois |
| 2025 | 5979108 | 20/09 | 1.826 ha | 16/09 → 03/10 | 91% | 82% | 62% | **aceito** |

Em 2025, dos outros nove candidatos (de 1.360 a 3.358 ha), quatro não tinham cena antes ou depois e cinco foram recusados por nuvem ou pureza; o detalhe de cada um está em `dados/trabalho/triagem_sentinel/triagem_maiores_2025.json`, fora do repositório. O 4313013 passou com 45 dias entre as cenas, então a rebrota pode ter apagado parte do sinal. A vitrine fecha com doze eventos.

## Fonte e licença

Dados Copernicus Sentinel, pelo índice STAC Earth Search (Element84), cenas em COG do catálogo AWS Open Data. Termos de uso do programa Copernicus: acesso livre, total e aberto (ver `docs/dados/fontes.md`). Até 26/11 só a cicatriz derivada era publicada, como contorno. Desde então cada evento de vitrine leva também um recorte da cena "depois" em falsa cor (B12, B8A e B4), em `public/dados/reconstituicao/imagens/`, para a tela mostrar a área queimada por baixo da simulação: o contorno sozinho sumia sob o fogo simulado. O aviso legal do programa Copernicus, lido em 26/11, permite reproduzir e distribuir, com o aviso de dados modificados.
