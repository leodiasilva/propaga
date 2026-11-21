# Calibração com incêndios reais de Roraima

Como o motor do Propaga foi testado e ajustado contra o fogo que os satélites viram em Roraima. Decisão na [ADR 0004](../produto/decisoes/0004-calibracao-com-eventos-reais.md).

## Os casos

- **Fonte:** camada de evolução por passagem de satélite do Painel do Fogo (Censipam), de junho de 2023 a novembro de 2026: 62.120 passagens sobre 17.366 eventos de fogo na região.
- **Caso:** um par de observações seguidas do mesmo evento, de 1 a 12 horas de intervalo. O motor parte do que cresceu desde a observação anterior (a frente ativa), com o clima horário da reanálise ERA5 (Open-Meteo), o combustível do MapBiomas e a altitude do TOPODATA. A simulação é comparada com o que o evento cresceu até a observação seguinte.
- **Comparação justa:** o perímetro do Censipam é um buffer de 400 m em torno de cada foco. A simulação recebe o mesmo buffer antes de medir a sobreposição.
- **Total:** 13.826 casos, 13.796 avaliáveis. Em 10.301 o evento cresceu pelo menos uma célula (111 m).

## Linha de base: o motor com os coeficientes da literatura

Avanço máximo do fogo além do perímetro inicial, mediana dos casos em que o evento cresceu. Razão = avanço simulado ÷ avanço observado (1 = acerto).

| Combustível na frente | Intervalo | Casos | Velocidade observada (m/min) | Velocidade simulada (m/min) | Razão |
|---|---|---|---|---|---|
| Lavrado | até 2 h | 742 | 7,6 | 27,4 | 3,1 |
| Lavrado | 8 a 13 h | 1.852 | 1,0 | 15,1 | 13,7 |
| Pasto | até 2 h | 278 | 4,7 | 7,0 | 1,4 |
| Pasto | 8 a 13 h | 1.063 | 0,6 | 2,1 | 3,1 |
| Campo úmido | até 2 h | 81 | 7,1 | 24,8 | 2,7 |
| Floresta | até 2 h | 559 | 4,4 | 1,4 | 0,3 |
| Floresta | 8 a 13 h | 3.299 | 0,7 | 0,4 | 0,5 |

Avaliar todos os casos leva 81 segundos em 14 núcleos.

## O que a linha de base ensinou

1. **O intervalo entre passagens decide o que a observação mede.** No lavrado, a velocidade observada cai de 7,6 m/min (pares de até 2 h) para 1,0 m/min (8 a 13 h). O fogo de capim não desacelera assim: ele apaga, ou para à noite, entre uma passagem e outra, e a passagem seguinte só vê o que restou ativo. Nos pares longos o avanço observado é um piso, não uma velocidade. **Por isso a calibração usa só pares de até 3 horas.**
2. **No lavrado o motor é rápido demais**, cerca de 3 vezes mesmo nos pares curtos. O modelo de capim da CSIRO foi feito para pastagens contínuas da Austrália, com carga de capim maior do que a do lavrado, que é ralo e entremeado de solo exposto e cupinzeiros.
3. **A "floresta" observada não é fogo de sub-bosque.** Fogo rasteiro em mata anda de 0,2 a 0,5 m/min; o observado em células que o MapBiomas 2025 marca como floresta é de 4,4 m/min nos pares curtos. A explicação mais provável é queima de derrubada: mata cortada no próprio ano, que o mapa anual ainda classifica como floresta. Ajustar o sub-bosque por esses casos daria um modelo errado para a mata em pé. O multiplicador da floresta sai da calibração, mas é tratado com cautela.
4. **A direção está certa, a observação é que é ruidosa.** O erro mediano de direção é de 66 a 100 graus, quase aleatório. Mas, nos 657 pares curtos de lavrado, o crescimento observado se concentra a favor do vento (153 casos entre 0 e 30 graus, contra cerca de 110 esperados sem relação com o vento), o que confirma a convenção de direção do motor. A "direção observada" é a média de focos espalhados, e por isso varia muito.
5. **A sobreposição (Sørensen) é quase nula**, de 0,02 na mediana. Os focos novos de uma passagem costumam aparecer em pontos isolados da borda, e não como uma faixa contínua. A métrica de forma não serve para estes dados; a calibração usa o avanço.
6. **Parte do fogo observado foi combatida ou era manejo.** Em Roraima, 79% das ocorrências registradas pelas brigadas federais terminaram por combate direto. As brigadas também fazem centenas de queimas prescritas por ano em terras indígenas, cedo na estação seca. Nos dois casos o satélite vê um fogo mais lento que o fogo livre, e o multiplicador calibrado fica abaixo da velocidade sem combate. Os dados públicos do Ibama não trazem a posição de cada combate ou queima depois de 2021, então os casos não podem ser separados ([ibama-sisfogo.md](ibama-sisfogo.md)). O ajuste calibrado descreve, portanto, o fogo típico observado, com combate incluído.

## Calibração

Seção preenchida quando a otimização terminar.
