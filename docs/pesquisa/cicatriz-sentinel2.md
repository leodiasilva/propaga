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

## Fonte e licença

Dados Copernicus Sentinel, pelo índice STAC Earth Search (Element84), cenas em COG do catálogo AWS Open Data. Termos de uso do programa Copernicus: acesso livre, total e aberto (ver `docs/dados/fontes.md`). Até 26/11 só a cicatriz derivada era publicada, como contorno. Desde então cada evento de vitrine leva também um recorte da cena "depois" em falsa cor (B12, B8A e B4), em `public/dados/reconstituicao/imagens/`, para a tela mostrar a área queimada por baixo da simulação: o contorno sozinho sumia sob o fogo simulado. O aviso legal do programa Copernicus, lido em 26/11, permite reproduzir e distribuir, com o aviso de dados modificados.
