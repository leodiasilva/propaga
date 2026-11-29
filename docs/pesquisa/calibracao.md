# Calibração com incêndios reais de Roraima

> **Sobre os nomes.** Este documento usa "cenário provável" e "pior caso", os nomes da época. Desde 29/11/2026 a tela e o README dizem "cenário de referência" e "cenários adversos" ([ADR 0008](../produto/decisoes/0008-revisao-da-validacao-e-limites-de-uso.md)).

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
6. **Parte do fogo observado foi combatida ou era manejo.** Em Roraima, 79% das ocorrências registradas pelas brigadas federais terminaram por combate direto. As brigadas também fazem centenas de queimas prescritas por ano em terras indígenas, cedo na estação seca. Nos dois casos o satélite vê um fogo mais lento que o fogo livre, e o multiplicador calibrado fica abaixo da velocidade sem combate. Os dados públicos do Ibama não trazem a posição de cada combate ou queima depois de 2021, então os casos não podem ser separados ([ibama-sisfogo.md](ibama-sisfogo.md)). O ajuste calibrado descreve, portanto, o fogo típico observado, com combate incluído. Um teste com os registros de combate do CBMRR (22/11, [ADR 0005](../produto/decisoes/0005-dados-de-combate-na-calibracao.md)) achou poucos casos que coincidem com eventos de satélite e um efeito pequeno, que não se distingue de zero dentro do mesmo evento (fator 1,2); o combate não explica a maior parte do erro.

## Calibração

Rodada em 21/11/2026 por `scripts/calibracao/calibrar.mjs`:

- **Otimização:** Nelder–Mead em escala log, com a derrubada datada (cada caso só vê cortes anteriores à própria data) e o relevo.
- **Treino:** 1.401 pares de até 3 h antes de 01/07/2025.
- **Teste:** 1.206 pares a partir dessa data, que o otimizador nunca viu. Em 871 deles o evento cresceu.
- **Erro:** média do erro logarítmico do avanço, limitado a 3.

### Duas variantes

| | Sem ajuste | A: tudo livre | B: vento e elipse da literatura (adotada) |
|---|---|---|---|
| Erro no treino | 1,29 | 0,59 | 0,65 |
| Erro no teste | 1,25 | 0,60 | 0,65 |
| Avanço entre a metade e o dobro do observado (teste) | 28% | 64% | 62% |
| Razão mediana simulado/observado (teste) | 1,86 | 1,20 | 1,21 |
| Erro de direção mediano (teste) | 68° | 92° | 80° |

Na variante A, três parâmetros pararam no limite: vento ×0,20, elipse ×0,37 e mata ×12. O otimizador "aprendeu" a desligar o vento e a deixar o fogo redondo. O motivo é a observação: a direção do crescimento visto pelo satélite é quase aleatória (item 4 acima), então o fogo redondo erra menos na média. Só que isso é fisicamente errado para o capim, em que o vento é o principal motor do fogo, e o erro de direção piorou (de 68° para 92°).

Por isso adotamos a **variante B**:
- vento e elipse ficam no valor da literatura (`--fixos vento,elipse`);
- só a velocidade de cada classe é calibrada;
- ela perde 2 pontos de acerto em relação à A, mas mantém a física e acerta melhor a direção.

### Multiplicadores adotados (variante B)

| Classe | Multiplicador | O que significa |
|---|---|---|
| Lavrado | ×0,28 | o modelo australiano de capim anda cerca de 3,5 vezes o fogo observado no lavrado, que é ralo, entremeado de solo exposto e, muitas vezes, combatido |
| Pasto e lavoura | ×0,29 | o mesmo padrão |
| Campo úmido | ×0,35 | o mesmo padrão |
| Floresta (com a mata seca) | ×12, no limite | de 2,4 a 6 m/min: a hipótese é que o que o satélite vê "na floresta" seja sobretudo borda, capoeira e corte pequeno que o DETER e o PRODES não mapeiam; não é fogo de sub-bosque em mata fechada |
| Derrubada recente | ×3,8 | só 8 casos com crescimento no teste; número frágil |

Na tela, o padrão é a mata automática pelos dias sem chuva (desde 22/11): ela barra o fogo até cerca de 4 dias sem chuva e depois queima com este multiplicador. O usuário também pode escolher "úmida" (sempre barra) ou "seca" (sempre queima).

### Acerto por classe no teste (variante B)

| Classe | Casos com crescimento | Dentro do dobro, calibrado | Dentro do dobro, sem ajuste | Razão mediana, calibrado |
|---|---|---|---|---|
| Lavrado | 416 | 60% | 23% | 1,15 |
| Floresta | 266 | 65% | 29% | 1,41 |
| Pasto | 138 | 67% | 43% | 1,12 |
| Campo úmido | 37 | 46% | 32% | 1,24 |
| Derrubada | 8 | 25% | 25% | 4,07 |

### Como ler esses números

- **O ajuste descreve o fogo como o satélite o vê,** com combate e manejo incluídos (item 6 acima). Para o fogo livre num dia de vento forte, a projeção calibrada tende a ser otimista. Por isso o pior caso fica sempre na tela.
- **A tela mostra o número do teste:** "Testado em 871 avanços reais de fogo vistos por satélite em Roraima desde 07/2025, que a calibração não viu. Em 62% deles, o avanço simulado ficou entre a metade e o dobro do observado (sem calibração: 28%)."
- **Arquivos:**
  - relatórios completos em `dados/trabalho/calibracao_A_livre.json` e `calibracao_B_fixos.json`, fora do git;
  - ajustes em uso em `src/motor/calibracao.json`.

## O pior caso: quanto ele cobre do fogo real

Medido em 21/11/2026 por `scripts/calibracao/espalhamento.mjs`, com os ajustes da variante B e os mesmos pares de até 3 h. A pergunta: em quantos casos o avanço do pior caso (o envelope de todos os cenários) alcança o avanço observado? A meta, definida antes de medir, foi **80% no treino**.

| Cenários | Cobertura no treino | Cobertura no teste | Pior caso ÷ observado (mediana, teste) |
|---|---|---|---|
| Só o provável | 49% | 64% | 1,21 |
| Provável e 4 variações de vento e umidade (erro da previsão) | 59% | 76% | 1,62 |
| As mesmas variações com o triplo da amplitude | 76% | 91% | 2,62 |
| Variações do tempo e fogo ×1,5 | 68% | 82% | 1,89 |
| **Variações do tempo e fogo ×2 (adotado)** | **80%** | **88%** | **2,41** |
| Variações do tempo e fogo ×2,5 | 87% | 93% | 3,02 |

O que isso ensinou:
- **O erro do motor é maior que o da previsão.** Variar só o vento e a umidade não alcança a meta, mesmo com o triplo da amplitude, que já sai do plausível (vento ×1,75 e giro de 60°). Na mata, quase nada muda, porque a velocidade sob o dossel não depende do vento nem da umidade do capim.
- **Por isso o pior caso ganhou um sexto cenário:** o clima provável com o fogo duas vezes mais rápido que o típico calibrado. Ele representa o fogo livre, sem combate, num dia pior que a média, como na seca de 2024. A mata úmida continua sem queimar nesse cenário.
- **O treino cobre menos que o teste** (80% contra 88%). A explicação mais provável é a seca extrema do começo de 2024, que está no período de treino, com fogo mais rápido que o típico.
- **Cobertura por classe no teste, com ×2:** floresta 94%, pasto 88%, lavrado 85%, campo úmido 81% e derrubada 88% (8 casos).

A tela mostra a cobertura do teste na nota dos cenários.

### Com a mata pelos dias sem chuva (padrão da tela desde 22/11)

Com a mata automática (seção seguinte), o cenário ×2 sozinho cobria 71% do treino e 76% do teste, porque a mata úmida barrava o fogo de borda. O sexto cenário passou a considerar também a mata queimando pela borda (serrapilheira em no máximo 15%, o valor da calibração). Nos casos com o dado do INPE:

| Pior caso, com a mata automática | Treino (1.176) | Teste (496) | Mata, no teste |
|---|---|---|---|
| Fogo ×2 sem mexer na mata | 71% | 76% | 67% |
| **Fogo ×2 e mata queimando pela borda (adotado)** | **81%** | **87%** | **94%** |

## Secura da mata: dias sem chuva do INPE

Até 21/11, a condição da mata era uma escolha manual ("úmida" barra o fogo, "seca" deixa queimar). Para tirar essa escolha do usuário, foram baixados os dias seguidos sem chuva do INPE (Programa Queimadas, grade de 11 km, de 08/2023 a 03/2026) e juntados a cada caso, no dia anterior ao início (`scripts/calibracao/dias_sem_chuva.py`).

**1. Quando o fogo em mata aparece.** Comparando os dias sem chuva no dia dos casos com o fundo (os mesmos locais em todos os 938 dias com dado; `secura_fundo.py`):

| Dias sem chuva | Floresta: casos | Fundo | Razão | Pasto: razão | Lavrado: razão |
|---|---|---|---|---|---|
| 0 | 11% | 38% | 0,29 | 0,23 | 0,49 |
| 1 a 3 | 17% | 28% | 0,63 | 0,78 | 0,82 |
| 4 a 7 | 29% | 20% | 1,45 | 1,58 | 1,40 |
| 8 a 15 | 28% | 11% | 2,56 | 2,25 | 1,38 |
| 16 a 30 | 12% | 3% | 3,74 | 3,74 | 1,88 |
| mais de 30 | 3% | 1% | 6,1 | 4,54 | 2,81 |

O fogo em mata é 3,4 vezes menos frequente que o esperado em dia de chuva, passa do esperado entre 4 e 7 dias sem chuva e chega a 6 vezes depois de um mês. A razão mistura duas coisas, a mata mais inflamável e as pessoas queimando mais nos dias secos, mas as duas apontam o mesmo limiar. Na mata o efeito é o mais forte; no lavrado, o mais fraco, porque o capim fino seca em horas.

**2. Quanto o fogo anda, uma vez aceso** (`secura.mjs`). Na mata, a fração dos fogos que avançaram sobe de 72% (dia de chuva) para 88% (8 a 30 dias), e a velocidade observada vai de 4,6 para 6,6 m/min. No lavrado não há tendência.

**3. O modelo adotado:** a umidade da serrapilheira cai em linha reta de 30% (dia de chuva) a 8% (12 dias sem chuva). Passa do limiar de queima (23%) com cerca de 4 dias, onde a razão do item 1 passa de 1.

**4. Os modos da tela nos mesmos casos** (`modos_da_mata.mjs`, ajustes da variante B):

| Modo da mata | Erro no teste | Dentro do dobro, teste | Mata: dentro do dobro | Mata: avanço falso onde o fogo parou (treino) |
|---|---|---|---|---|
| Sempre úmida (padrão até 21/11) | 0,89 | 49% | 31% | 0 m |
| **Automática pelos dias sem chuva (padrão)** | 0,74 | 57% | 51% | 267 m |
| Sempre seca | 0,59 | 66% | 72% | 442 m |

O "sempre seca" sai melhor nesses números por viés de amostra: todos os casos são fogos que existiram, e a métrica não vê a mata que não pegou fogo depois de chuva (item 1). Ele também inventa mais avanço onde o fogo parou. O automático corrige a maior parte do erro do padrão antigo sem perder a barreira da mata úmida. Uma calibração com a mata automática (variante D) chegou a erro 0,70 no teste, contra 0,65 da B, pelo mesmo viés; os multiplicadores da B ficam.

**5. Os dias sem chuva no navegador.** A demo não lê o NetCDF do INPE; conta os dias sem chuva na chuva diária do Open-Meteo. Com o limiar de 1 mm do INPE, a contagem do ERA5 concordava pouco com a do INPE (correlação de 0,21), porque a reanálise tem garoa demais. Com 3 mm, as duas concordam em 85% dos casos quanto a passar ou não dos 4 dias (78 pontos sorteados entre os casos). A tela mostra o número de dias e a condição da mata a cada simulação.

### Reteste fora da amostra (26/11)

Pedido depois do parecer de uma pesquisadora de fogo na Amazônia (26/11). A regra saiu dos casos de 08/2023 a 03/2026. O teste repete a comparação do item 1 só com os casos de **01/04/2026 a 25/11/2026**, que a regra não viu, e com o fundo restrito aos mesmos meses (`scripts/calibracao/secura_reteste.py --ate 2026-11-25`; intervalo de 90% por reamostragem dos casos). Antes, o NDSC foi completado até 25/11 e os dias sem chuva dos casos foram recalculados (`dias_sem_chuva.py`: 13.434 casos, eram 11.258).

| Dias sem chuva | Mata 2023-26 (definiu a regra) | Mata 2026 (teste) | Pasto 2026 | Lavrado 2026 |
|---|---|---|---|---|
| 0 | 0,32 | 0,44 (0,32 a 0,55) | 0,66 | 0,38 |
| 1 a 3 | 0,63 | 0,76 (0,59 a 0,92) | 0,58 | 0,56 |
| 4 a 7 | 1,44 | **1,33 (1,03 a 1,61)** | 1,12 | 1,12 |
| 8 a 15 | 2,51 | 2,68 (2,12 a 3,24) | 2,37 | 2,70 |
| 16 a 30 | 3,57 | 4,12 (2,81 a 5,42) | 8,82 | 2,82 |

Razão casos ÷ fundo; 194 casos de mata em 115 células de 11 km no teste, com 207 dias de fundo; 814 casos no período da regra.

- **A regra se mantém fora da amostra.** Na mata de 2026, a razão fica abaixo de 1 até 3 dias e passa de 1 na faixa de 4 a 7, com o intervalo de 90% acima de 1. Por dia, ela é 1,05 com 3 dias e 1,42 com 4. Com 8 dias ou mais, a razão é a mesma do período da regra.
- **Ressalva:** 44 dias do NDSC de 2026 não existem no servidor do INPE (os maiores buracos: 15 a 20/09 e 17 a 23/11). Uma primeira rodada, com o NDSC só até 16/11 e 147 dias de fundo, deu 1,17 (0,87 a 1,47) na faixa de 4 a 7: a mesma direção, com menos casos.

**Mata de borda e de interior** (`secura_por_vizinhanca.py`, todo o período). O INPE dá à floresta de contato com a savana mais sensibilidade à secura que à ombrófila densa, e Uhl e Kauffman (1990) acharam 5 a 6 dias para a floresta explorada e mais de 30 para a primária, no Pará ([leituras](leituras-xaud-barni.md)). Os casos de mata foram separados pela vizinhança num raio de cerca de 3 km. Nos três grupos, a razão passa de 1 na faixa de 4 a 5 dias: 1,09 na borda do lavrado (258 casos), 1,47 na mata aberta pelo uso (289) e 1,28 no interior (461). **Os dados não pedem limiares diferentes; a regra continua uma só.** O "interior" a 3 km não é mata intacta, e a mata que não pegou fogo não vira caso.

### Os dias sem chuva da tela nos fogos de novembro (26/11)

A regra foi tirada, e a calibração e a validação foram medidas, com os dias sem chuva do INPE. A tela conta os dias na chuva do Open-Meteo (item 5). O registrador do acompanhamento ao vivo guarda a cada hora o número que a tela calculou para cada fogo ativo e os focos do INPE do momento, que trazem o número de dias sem chuva no ponto. `scripts/calibracao/concordancia_chuva_ao_vivo.py` compara os dois, fogo a fogo e dia a dia, com a mediana dos focos do INPE a até 11 km no mesmo dia.

| De 22 a 25/11/2026 | Valor |
|---|---|
| Fogos-dia comparados (147 fogos) | 234 |
| Do mesmo lado dos 4 dias | 79% (por dia: de 62% a 97%) |
| Tela úmida (menos de 4 dias), INPE seco | 48 |
| Tela seca, INPE úmido | 2 |
| Mediana dos dias: tela / INPE | 8 / 18 |
| Correlação | −0,07 |

Com 5 km em vez de 11, o quadro é o mesmo (78%; 44 contra 2). Dos 52 fogos-dia em que a tela deu a mata como úmida, o INPE dava 4 dias ou mais em 44, com mediana de 21. **O erro vai quase todo para o lado úmido, que é o lado perigoso:** a mata úmida segura o fogo no cenário provável. A concordância de 85% do item 5 foi medida com o ERA5 (arquivo) nos pontos da calibração; a tela usa a chuva recente do modelo de previsão, que nesta seca registra chuva que o INPE não vê.

O número por foco é o mesmo da grade do INPE que a calibração usou: em 1.094 focos de 2025 sorteados, igual em 60%, a até 1 dia em 87%, do mesmo lado dos 4 dias em 96%, com correlação de 0,94. O INPE preenche o número uma vez por dia, por volta das 8h UTC, para os focos da véspera; a camada de 48 h fica sem nenhum valor entre 0h e 8h UTC, e a do mês guarda os dias anteriores.

**Adotado no ramo `secura-pelo-inpe`:** a tela passa a ler os dias sem chuva dos focos do INPE perto do ponto, pela camada do mês do WFS do TerraBrasilis (uma consulta de cerca de 2,5 KB, 0,4 a 0,7 s), e fica com o Open-Meteo como reserva quando não há foco perto ou o INPE não responde. Motor, calibração e números da aba Confiança não mudam: a tela passa a usar a entrada com que eles foram medidos.

## Umidade do capim: McArthur contra o déficit de pressão de vapor

Variante C (`--umidade-capim dpv`): a umidade do capim morto pelo déficit de pressão de vapor, na forma exponencial de Resco de Dios e outros (2015), recalibrada do zero. Errou mais que McArthur no teste: erro 0,81 contra 0,65 e 55% dentro do dobro contra 62%. No lavrado, caiu de 60% para 46%. Fica a relação de McArthur.

## Tempo desde a última queima (MapBiomas Fogo)

Hipótese: o lavrado queimado há pouco tem pouco capim, e o fogo seguinte anda mais devagar. Testada em 22/11/2026.

**O dado.** As cicatrizes mensais do Monitor do Fogo (MapBiomas, Sentinel-2, 30 m), de janeiro de 2020 a outubro de 2026, exportadas do Earth Engine por `scripts/gee/exportar_fogo_mensal.js`. O `scripts/preparar_queimadas.py` leva as cicatrizes à grade de combustível (0,001 grau), com a mesma amostragem de 9 pontos por célula: a célula queimou no mês em que a maioria dos pontos queimou. Para cada célula ficam os 10 meses de queima mais recentes, e não só o último. Assim cada caso da calibração vê só as queimas de meses anteriores ao seu, como na derrubada datada. 2,9 milhões de células queimaram ao menos uma vez desde 2020; só 2.336 queimaram mais de 10 vezes e perdem as queimas mais antigas.

**1. Há sinal?** (`scripts/calibracao/analise_fatores.mjs`). Os ajustes da variante B foram rodados nos pares de até 3 h, de treino e de teste, em que o evento cresceu. Cada caso foi separado pela mediana dos meses desde a última queima no capim logo à frente do fogo: as células de capim de 1 a 6 células fora do perímetro inicial. O "log médio" é a média do logaritmo de simulado ÷ observado; acima de 0, o motor anda mais que o fogo real. Se a hipótese valesse, ele seria alto logo depois da queima e cairia com o tempo.

| Meses desde a última queima | Lavrado: casos | Lavrado: log médio | Lavrado: dentro do dobro | Pasto: casos | Pasto: log médio | Pasto: dentro do dobro |
|---|---|---|---|---|---|---|
| 1 a 6 | 6 | +0,34 | 17% | 8 | +0,42 | 63% |
| 7 a 12 | 71 | −0,05 | 56% | 10 | +0,19 | 60% |
| 13 a 24 | 150 | +0,02 | 61% | 22 | +0,13 | 68% |
| 25 a 48 | 133 | +0,14 | 62% | 44 | +0,05 | 59% |
| mais de 48 | 21 | −0,15 | 52% | 10 | +0,17 | 80% |
| nenhuma queima vista desde 2020 | 417 | 0,00 | 61% | 260 | −0,14 | 63% |

No lavrado não há tendência: o motor erra igual com o capim queimado há 1 ano ou nunca queimado. No pasto a tendência aparece, mas com poucos casos (40 até 24 meses). Os casos logo depois de uma queima são raros: 14 dos 1.152 de lavrado e pasto. Isso também é um efeito da carga: onde o capim queimou há pouco, o fogo quase não acontece, e o que nunca existiu não vira caso.

**2. O fator calibrável.** A carga do capim (lavrado, pasto e campo úmido) cresce em linha reta, de uma fração logo depois da queima até o teto em N meses (`fatorDaCarga` em `src/motor/taxa.js`). A faixa de tempo desde a queima vai nos bits de cima do código da célula, e o motor não ficou mais lento. A variante E (`--fixos vento,elipse --queima sim`) otimiza a fração inicial e N junto com as velocidades.

| | B (adotada) | E: com a última queima |
|---|---|---|
| Erro no treino | 0,6453 | 0,6441 |
| Erro no teste | 0,6458 | 0,6392 |
| Dentro do dobro, treino | 64,5% | 63,4% |
| Dentro do dobro, teste | 61,5% | 62,0% |
| Lavrado, dentro do dobro (teste) | 60% | 59% |
| Pasto, dentro do dobro (teste) | 67% | 65% |
| Carga logo depois da queima | – | 51% |
| Meses até o teto | – | 24 |

A fração inicial e N terminaram praticamente onde o otimizador começou (50% e 24 meses). É o sinal de que o erro quase não muda com eles. Para separar o efeito do fator do efeito de o otimizador ter parado noutro ponto, `scripts/calibracao/sensibilidade_queima.mjs` rodou os mesmos multiplicadores com e sem o fator:

| Multiplicadores | Fator | Erro no treino | Erro no teste | Dentro do dobro, teste |
|---|---|---|---|---|
| B | sem | 0,6453 | 0,6458 | 61,5% |
| B | carga 50%, 24 meses | 0,6454 | 0,6410 | 61,7% |
| B | carga 20%, 12 meses | 0,6447 | 0,6435 | 61,7% |
| B | carga 50%, 48 meses | 0,6493 | 0,6421 | 62,1% |
| E | sem | 0,6477 | 0,6425 | 62,0% |
| E | carga 50%, 24 meses (a calibrada) | 0,6435 | 0,6392 | 62,0% |

**Decisão: não adotado.** O erro no teste caiu 0,0066, mas metade disso vem só de as outras velocidades terem parado noutro ponto (E sem o fator: 0,6425). O fator sozinho tira de 0,002 a 0,005 do erro no teste, não melhora o treino de forma consistente e não muda a fração dentro do dobro (62,0% com e sem ele). É uma queda do tamanho do ruído da otimização, num ajuste cujos parâmetros os dados não conseguem fixar. Adotá-lo traria mais uma grade para a demo, que envelhece a cada mês sem nova exportação do Earth Engine. O motor e a calibração ficam prontos para ele: `ajustes.queima` é opcional e, sem ele, nada muda. Se a exportação passar a cobrir mais anos, ou se houver mais casos de pasto, vale repetir a rodada E.

## Cura do capim pelo NDVI (MODIS)

A cura fixa em 95% é provisória. Testada em 22/11/2026 a cura medida por satélite.

**O dado.** NDVI do MODIS Terra (MOD13Q1 v6.1, 250 m, composições de 16 dias), pelo serviço WTSS do Brazil Data Cube (INPE), aberto e sem chave: uma série de 2015 a 2026 no centro de cada caso (`scripts/calibracao/baixar_ndvi.mjs`). Foram 2.425 pixels, 1 falha. Ficaram só os valores de qualidade boa ou marginal.

**A relação.** Verdor relativo (Burgan e Hartford, 1993), a forma que Newnham e outros (2011) avaliaram para a cura de pastagens com o MODIS. O NDVI do momento é posto entre o mais seco e o mais verde do mesmo pixel, os percentis 5 e 95 de 2015 a 2022, antes de todos os casos. A cura é 100 menos o verdor relativo (`curaPeloVerdor` em `src/clima.js`). Sem a regressão de campo de Newnham, que não existe para o lavrado, a cura é tomada direto do verdor relativo. Duas curas por caso (`scripts/calibracao/cura_ndvi.mjs`):
- **a do dia:** a composição mais recente que terminou ao menos 16 dias antes do caso, para a cicatriz do próprio evento não aparecer como capim seco;
- **a do mês:** a média do mesmo mês do ano de 2015 a 2022, que é o que a demo usaria sem dado ao vivo.

**1. O que o NDVI diz dos casos.** A cura do dia saiu em 2.138 dos 2.612 casos, com mediana de 47% (de 13% a 100% entre os percentis 10 e 90). A do mês teve mediana de 38%. São valores impossíveis para capim que está queimando. Na curva de cura do modelo da CSIRO, o capim com 50% de cura quase não propaga. O pixel de 250 m do lavrado mistura capim, arbustos, buritis, mata de galeria e solo. O verdor do pixel acompanha as plantas lenhosas, que ficam verdes na seca, e não o capim.

Os casos foram separados pela cura do dia, com a cura fixa de 95% no motor. Se o NDVI medisse a cura, o motor andaria demais onde ela é baixa:

| Cura pelo NDVI | Lavrado: casos | Lavrado: log médio | Pasto: casos | Pasto: log médio |
|---|---|---|---|---|
| abaixo de 60% | 548 | −0,06 | 147 | −0,24 |
| 60 a 75% | 53 | −0,07 | 34 | +0,16 |
| 75 a 90% | 22 | +0,19 | 26 | −0,08 |
| 90% ou mais | 29 | +0,13 | 109 | −0,04 |
| sem composição boa | 146 | +0,30 | 38 | +0,32 |

Não há relação: no lavrado, o motor anda até um pouco menos onde a cura pelo NDVI é baixa. O único sinal está na última linha. Quando falta composição boa, que é o caso do tempo nublado ou chuvoso, o motor anda cerca de 35% mais que o fogo real. É o efeito da chuva, e não do verdor do capim.

**2. A calibração.** Variante F (`--fixos vento,elipse --cura ndvi`), recalibrada do zero:

| | B (adotada, cura fixa de 95%) | F: cura do dia pelo NDVI |
|---|---|---|
| Erro no treino | 0,6453 | 1,0257 |
| Erro no teste | 0,6458 | 1,1608 |
| Dentro do dobro, treino | 64,5% | 50,0% |
| Dentro do dobro, teste | 61,5% | 41,4% |
| Lavrado, dentro do dobro (teste) | 60% | 24% |
| Pasto, dentro do dobro (teste) | 67% | 57% |

**Decisão: não adotado.** A cura pelo NDVI errou quase o dobro no teste. A climatologia mensal não foi calibrada: a cura dela é ainda mais baixa (mediana de 38%) e não muda de um caso para outro no mesmo mês, então não pode explicar o que a do dia não explicou. Por isso também não se montaram os blocos de climatologia para a demo. Fica a cura fixa de 95%, que no fim da seca descreve bem o capim do lavrado, e o multiplicador de cada classe absorve a diferença. Para a cura do capim vir de satélite seria preciso separar o capim das plantas lenhosas (por exemplo, com o NDVI do Sentinel-2 a 10 m só nas manchas de campo limpo) e calibrar com medidas de campo em Roraima.

## Pendências

- Recalibrar invalida a cobertura do pior caso: depois de cada nova calibração, rodar de novo `espalhamento.mjs` e atualizar `piorCasoCobre` em `src/motor/calibracao.json`.
- Separar a derrubada com mais casos: estender o período ou aceitar pares de até 6 h só para essa classe.
- Conferir a extensão total com as cicatrizes do MapBiomas e do SIGGARR.
- Os casos sem composição boa do MODIS (tempo nublado) são aqueles em que o motor mais anda além do real: vale testar a chuva das últimas horas ou dias como freio do capim.
- Comparar o motor com uma referência independente do perímetro do Painel do Fogo (área de influência dos focos, não área queimada): os eventos de fogo do INPE e o [Global Fire Atlas](https://zenodo.org/records/11400062). Este dá a velocidade média por dia, então só serve para horizontes de 24 h ou mais, e o registro público consultado em 26/11 vai até fevereiro de 2024.
- Testar outra medida de acerto além do "dentro do dobro": classes de avanço (baixo, médio, alto) ou o desvio em relação à incerteza de posição.


## Projeção de 6 e 12 h: o fogo típico enfraquece (22/11/2026)

> **Testado e não adotado.** A meia-vida (de 4 h e depois de 1,2 h, na variante I) foi adotada em caráter provisório e retirada na escolha final, mais abaixo: melhorava o acerto reproduzindo o piso de medida do satélite e errava para menos nos incêndios que seguem ativos. O motor em uso é a variante B, sem meia-vida.

A validação com o GOES (`docs/pesquisa/satelites-de-fogo.md`) mostrou que, nos pares de 6 a 12 h, o motor andava 6,7 vezes o observado: só 7,5% dentro do dobro. Foram testadas três explicações.

**1. Ciclo dia e noite** (`ajustes.ciclo`, curva medida em 112.894 focos do GOES em Roraima; `--ciclo sim`):
- Calibrado em todos os pares de até 12 h (variante G), acertou os longos (56%), mas estragou os curtos (24%): os longos são a maioria e puxaram o lavrado para ×0,09.
- Com peso igual para curtos e longos (variante G2, partindo de G), o otimizador levou o piso noturno ao máximo, ou seja, desligou o ciclo.
- **Não adotado.** A noite sozinha não explica a lentidão dos pares longos.

**2. Atrito de estradas e rios** (`ajustes.linhas`, `--linhas sim`, variante H, pares de até 3 h):
- Todos os atritos ficaram no mínimo (sem efeito), menos o das pavimentadas (×1,35). O erro não mudou (0,646).
- **Não adotado.** Em 3 h o fogo raramente chega a uma estrada; o efeito medido no estudo de barreiras aparece no perímetro final, ao longo de dias.
- Fica para testar nos pares longos, já com o enfraquecimento.

**3. Enfraquecimento com as horas** (`ajustes.decaimento`, `scripts/calibracao/decaimento.mjs`):
- A taxa cai à metade a cada N horas, por cima dos ajustes da variante B. Representa o fogo típico: combate, noite, umidade e fim do capim.

| Meia-vida | Treino: curtos | Treino: longos | Teste: curtos | Teste: longos | Teste: razão dos longos |
|---|---|---|---|---|---|
| sem | 64,5% | 7,1% | 61,5% | 7,5% | 6,65 |
| 2 h | 58,8% | 47,7% | 65,7% | 47,7% | 1,63 |
| 3 h | 60,9% | 33,9% | 65,9% | 34,5% | 2,31 |
| **4 h (adotada)** | **62,6%** | **27,0%** | **64,6%** | **27,3%** | **2,87** |
| 6 h | 63,6% | 19,4% | 63,9% | 20,1% | 3,65 |
| 12 h | 63,6% | 12,5% | 63,6% | 12,7% | 4,79 |

**Regra de adoção**, escrita antes do resultado, valendo no teste:
- (a) os longos sobem pelo menos 15 pontos;
- (b) os curtos não caem mais de 3 pontos;
- (c) o pior caso mantém 80% de cobertura ou mais.

**Escolha da meia-vida pelo treino:** 4 h é a mais curta que perde menos de 3 pontos nos curtos do treino. A de 2 h sairia melhor no teste, mas no treino derruba os curtos em 5,7 pontos, e escolhê-la seria ajustar pelo teste.

**Teste com 4 h:**
- (a) longos de 7,5% para 27,3%, +19,8 pontos ✓;
- (b) curtos de 61,5% para 64,6%, subiram ✓;
- (c) o pior caso, com a mata automática, cobre 82,3% dos avanços curtos no teste (era 87%; no treino, 76%) ✓.

**Correção do pior caso (passo 0, 22/11):** na primeira versão, só a variação de fogo duas vezes mais rápido ficava sem o enfraquecimento; as quatro variações de vento enfraqueciam, e o envelope encolheu (76% no treino, abaixo da meta de 80%). Pelo desenho, o provável é o fogo típico e o pior caso é o fogo livre. Por isso só o provável leva a meia-vida. Medido de novo (`espalhamento.mjs --mata auto --mata-seca-no-rapido 15`): o pior caso cobre **81,3% no treino e 86,7% no teste**, os mesmos valores de antes da meia-vida.

**O que muda:**
- O cenário provável descreve o fogo típico, com noite e combate.
- O cenário de fogo mais rápido não tem enfraquecimento nem atrito de linhas: cobre o fogo livre.
- A aba Confiança mostra o acerto por horizonte.
- A projeção de 12 h ainda exagera: 2,9 vezes o observado, na mediana.

### Velocidades e meia-vida calibradas juntas (variante I, adotada em 22/11)

Experimento 1 aprovado pela coordenação do projeto, com a regra de adoção fixada antes de medir. No teste:
- os longos sobem pelo menos 5 pontos sobre os 27,3%;
- os curtos ficam em 62% ou mais;
- o pior caso tem 80% ou mais no treino e no teste.

A calibração (`calibrar.mjs --fixos vento,elipse --max-horas 12 --decaimento sim --equilibrado sim --inicio B_fixos`, 80 avaliações) ajustou juntas a velocidade de cada vegetação e a meia-vida, no treino, com o erro médio entre pares curtos e longos.

| | Em uso (B + meia-vida de 4 h) | Variante I |
|---|---|---|
| Meia-vida | 4 h | **1,2 h** |
| Lavrado / pasto / campo úmido | ×0,28 / ×0,29 / ×0,35 | ×0,33 / ×0,35 / ×0,38 |
| Floresta / derrubada | ×12 / ×3,8 | ×12 (no limite) / ×4,5 (no limite) |
| Teste, curtos: dentro do dobro e razão | 64,6% e 1,06 | **64,5% e 0,83** ✓ |
| Teste, longos: dentro do dobro e razão | 27,3% e 2,87 | **59,3% e 1,09** ✓ (+32 pontos) |
| Pior caso, treino e teste | 81% e 87% | **84% e 90%** ✓ |

O fogo começa um pouco mais rápido e enfraquece bem mais cedo: na primeira hora, a taxa fica perto da do motor anterior; depois de 3 h, cai a menos de um sexto. É o retrato do fogo que o satélite vê, em que a maior parte do avanço acontece nas primeiras horas.

Por vegetação, curtos no teste: lavrado 59%, floresta 76%, pasto 64%, campo úmido 51%.

**Ressalvas:**
- floresta e derrubada pararam no limite do otimizador;
- a razão de 0,83 nos curtos mostra que o provável agora fica um pouco curto na primeira hora, e o pior caso cobre esse lado;
- em eventos grandes que seguem ativos por muitas horas, o provável fica curto (como no evento 6484309, na seção seguinte).

### A meia-vida subestima os eventos grandes? (22/11, só no treino)

A frente da reconstituição achou um evento grande (6484309, 2.042 ha, 23 observações) em que a meia-vida de 4 h faz o motor subestimar: razão de 0,57. A hipótese era de seleção: a meia-vida descreve o fogo típico, que inclui os que apagam, e um evento grande e longo é justamente o que não apagou. Conferido nos pares de 6 a 12 h do **treino**, por faixa de área do evento no início do par:

| Área inicial | Casos | Dentro do dobro, com meia-vida | Razão, com meia-vida | Razão, sem meia-vida |
|---|---|---|---|---|
| até 50 ha | 419 | 38,7% | 2,30 | 5,30 |
| 50 a 200 ha | 1.959 | 22,5% | 3,24 | 7,46 |
| 200 a 1.000 ha | 1.855 | 27,2% | 3,07 | 6,95 |
| mais de 1.000 ha | 917 | 30,6% | 2,75 | 5,71 |

**Sem sinal de troca:** em todas as faixas o motor ainda exagera nos pares longos, inclusive nos eventos com mais de 1.000 ha. O evento 6484309 é uma exceção. Uma meia-vida em dois níveis pela área inicial não se justifica. Na reconstituição de um evento conhecido, mostrar o "típico" e o "livre" lado a lado resolve o caso.

## O avanço observado tem um piso de medida? (22/11/2026)

Hipótese da pesquisa bibliográfica (`docs/pesquisa/teses-e-artigos.md`): o perímetro do Censipam vem de focos do VIIRS (pixel de 375 a 800 m), com incerteza de posição da ordem de 500 m. Se for assim, parte do "avanço" medido entre duas passagens é ruído, e não fogo andando. Os critérios foram fixados pela coordenação do projeto antes de medir. Script: `scripts/calibracao/piso_de_medida.mjs`, `piso_extra.mjs` e `piso_temporada.mjs`, com os ajustes da variante I salvo onde dito.

**1. Avanço observado por intervalo** (pares que cresceram; mediana e quartis, em metros):

| Vegetação | 1 a 2 h | 2 a 3 h | 3 a 6 h | 6 a 12 h | 6-12 h ÷ 1-2 h |
|---|---|---|---|---|---|
| Todas | 442 [312; 736] | 598 [313; 1.003] | 553 [331; 976] | 469 [312; 781] | **1,06** |
| Lavrado | 579 [377; 884] | 553 | 689 | 689 [442; 976] | **1,19** |
| Pasto | 377 [267; 553] | 534 | 469 | 378 [267; 644] | **1,00** |
| Floresta | 377 [267; 579] | 599 | 552 | 423 [267; 663] | **1,12** |
| Campo úmido | 625 | 663 | 891 | 709 | **1,13** |

Assinatura de piso (razão menor que 1,5) em todas as vegetações: o avanço medido quase não depende do intervalo.

**2. Nulos do ruído:**
- mata de 1 a 2 h, onde o teto físico é de 60 a 120 m: mediana de **377 m**, percentil 90 de 801 m (548 pares que cresceram);
- pares em que o GOES não viu fogo: mediana de 442 m, percentil 90 de 994 m (920);
- pares de menos de 30 min: não há (o menor intervalo é de 1 h).

O piso adotado nas medidas seguintes é **377 m**.

**3. No mesmo evento, cerca de 24 h contra cerca de 12 h** (924 cadeias de dois pares seguidos de 10 a 12 h): razão mediana de **1,18** [1,00; 1,78]; 533 m em cerca de 12 h e 735 m em cerca de 24 h. Uma meia-vida curta prevê perto de 1,1; horas de queima por dia, perto de 2.

**4. Quanto o piso pesa nos pares curtos que cresceram:**
- abaixo de 1 piso: 29% no treino e 46% no teste;
- abaixo de 2 pisos: 67% e **82%**.

No teste, só os pares acima de 2 pisos (157) medem um avanço que se distingue do ruído. Neles, a variante I acerta **49,7%** dentro do dobro, com razão de **0,50**: nos incêndios que andam de verdade, ela anda metade do observado.

**5. Colapso das faixas** (avanço projetado no fim de pares de 10 a 12 h ÷ avanço em 3 h, cenário provável, 400 pares de teste):
- B sem meia-vida: 3,68;
- B + 4 h: 2,06;
- **variante I: 1,18**, ou seja, o provável quase para depois de 3 h.

**6. Pares longos com fogo ativo no GOES** em pelo menos metade das horas (161 que cresceram, amostra do GOES):
- B: 12,4% dentro do dobro, razão 6,05;
- B + 4 h: 36,6% e 3,01;
- variante I: 47,8% e 1,13.

Mesmo nesses fogos o avanço observado em 6 a 12 h é pequeno, perto do piso. Por isso este teste sozinho não separa fogo lento de ruído.

**Por temporada** (agosto a julho; 2023-24 é o El Niño da série; 2026-27 vai de 08/2026 até agora, começo da seca). Pares curtos, dentro do dobro e razão:

| Motor | 2023-24 (El Niño) | 2024-25 | 2025-26 | 2026-27 |
|---|---|---|---|---|
| B, sem meia-vida | 62,8% e 0,97 | 67,6% e 0,95 | 65,8% e 1,09 | 50,8% e 1,83 |
| B + 4 h | 61,4% e 0,83 | 65,0% e 0,85 | 67,1% e 1,00 | 58,4% e 1,50 |
| Variante I | **52,3% e 0,60** | 60,6% e 0,71 | 62,4% e 0,77 | 69,6% e 1,14 |

Nos pares longos a variante I fica entre 59% e 64% em todas as temporadas, contra 24% a 28% do B + 4 h e 7% a 8% do B. O avanço observado na mata de 1 a 2 h cai de 423 m em 2023-24 para 267 m em 2026-27.

**Leitura:** o avanço observado tem um piso de medida de algumas centenas de metros. Essa é a mesma história do documento da reconstituição: de 69% a 77% das células novas ficam num anel de até cerca de 550 m do perímetro anterior, a maior parte fora do setor do vento (`docs/pesquisa/reconstituicao-medida-agregada.md`, seção 3). A meia-vida curta da variante I encaixa nesse piso e fica curta justamente nos incêndios que andam de verdade e na seca de El Niño de 2023-24. A escolha final do motor (seção seguinte) usa só os pares acima do piso.

## Escolha final do motor (22/11/2026; números congelados em 23/11)

Ano de El Niño forte: o boletim da NOAA de 12/11/2026 dá o Niño-3.4 em +2,5 °C e um El Niño forte a muito forte até janeiro a março de 2027. A coordenação do projeto fixou a regra antes de medir (`scripts/calibracao/escolha_final.mjs`):
- **População que decide:** os pares das secas de El Niño (dezembro de 2023 a abril de 2024, no treino; agosto a novembro de 2026, no teste), só com avanço observado acima do piso de 377 m; nos longos, só os que o GOES viu ativos em pelo menos metade das horas.
- **Critério:** vence a menor parcela de **erro perigoso** (simulado abaixo da metade do observado: manda a equipe tarde) nos longos ativos do El Niño de 2023-24.
- **Condições:** curtos de teste com 60% ou mais dentro do dobro; pior caso com 80% ou mais nas duas secas de El Niño.
- **Escolha e prova:** o parâmetro é escolhido só com 2023-24; agosto a novembro de 2026 é a prova.

| Candidato | El Niño 23-24, longos ativos: dobro / razão / perigoso | El Niño 23-24, curtos acima do piso: dobro / perigoso | Teste, curtos: dobro | Pior caso, El Niño 23-24 e 2026 |
|---|---|---|---|---|
| **B, sem meia-vida (escolhido)** | 13,0% / 5,65 / **1,6%** | 64,9% / 27,4% | 61,5% | 80,3% e 94,0% |
| B + meia-vida de 4 h | 39,0% / 2,80 / 3,3% | 58,8% / 36,2% | 64,6% | 80,3% e 94,0% |
| B + 4 h, mata sem meia-vida | 18,7% / 4,79 / 3,3% | 64,7% / 29,1% | 63,0% | 80,3% e 94,0% |
| Variante I (1,2 h) | 45,5% / 1,12 / **24,4%** | 44,7% / **52,6%** | 64,5% | 81,3% e 95,2% |
| Variante I, mata sem meia-vida | 19,5% / 4,60 / 4,1% | 63,4% / 31,6% | 63,0% | 81,3% e 95,2% |

Os longos ativos de 2023-24 são 123 pares; os curtos acima do piso, 481.

**Prova (agosto a novembro de 2026) com o B:** curtos acima do piso com 73,5% dentro do dobro e 8,4% de erro perigoso (83 pares). Os longos ativos são só 4 pares, pouco para medir.

**Teste inteiro com o B, pares curtos:**

| Pares | Casos | Dentro do dobro | Razão | Erro perigoso |
|---|---|---|---|---|
| Todos | 871 | 61,5% | 1,21 | 12,9% |
| Acima do piso | 469 | 72,5% | 0,91 | 19,6% |
| Acima de 2 pisos | 157 | 62,4% | 0,65 | 37,6% |

**Por que a meia-vida saiu:** ela levava os longos de 7,5% para 59,3% dentro do dobro, mas o teste do piso mostrou que isso vinha de reproduzir o ruído de posição. As faixas colapsavam: a de 12 h ficava só 18% maior que a de 3 h. Nos incêndios que andam de verdade, ela ficava curta.

**O que o B diz em 6 e 12 h:** supõe que o fogo segue ativo o tempo todo, e anda 6,65 vezes o observado nos pares longos. Boa parte desse "observado" é o piso. Em ano de El Niño forte, é a suposição prudente.

**Mesma história no documento da reconstituição** (`docs/pesquisa/reconstituicao-medida-agregada.md`, seção 3): de 69% a 77% das células novas entre passagens ficam a até cerca de 550 m do perímetro anterior, e a maior parte fora do setor do vento (53% a 55% de todas as novas, contra 14% a 23% a favor do vento). É um anel redondo de ruído de posição, e não uma frente puxada pelo vento, o mesmo piso que este documento mede pelo intervalo e pela mata.

Próxima melhoria registrada, depois do concurso: a seca acumulada na mata (recomendação A8 de `docs/pesquisa/teses-e-artigos.md`). Uma chuva isolada não deveria devolver a barreira quando os 30 dias anteriores somam pouca chuva.

## A mata que apaga à noite: testado e não adotado (23/11/2026)

Experimento pedido pelo autor para melhorar o acerto de 6 a 12 h, com a regra de adoção aprovada antes de medir ([documento](experimento-mata-a-noite.md)). A forma testada fazia a umidade da serrapilheira seguir a umidade de equilíbrio do ar hora a hora (Simard, 1968), com atraso de 10 h, só no cenário provável.

Nas noites da seca de El Niño de 2023-24, a mata não parou nenhuma hora. Nos longos do treino, o acerto foi de 7,1% para 7,5% e a razão, de 6,71 para 6,61. A regra pedia 10 pontos a mais e razão de no máximo 4,0. O experimento encerrou sem consultar o teste.

A noite da mata não explica o exagero de 6 a 12 h; a velocidade da mata no teto, calibrada em pares curtos dominados pelo piso de medida, explica. O caminho, depois do concurso, é calibrar com o piso dentro do modelo da medida.

## Quantas vezes o conjunto de teste foi consultado

Os números publicados são do conjunto de teste (casos de 07/2025 em diante), que nenhuma calibração usou para ajustar parâmetros. Mas ele foi **consultado** muitas vezes para comparar variantes, e cada consulta que leva a uma escolha deixa o número publicado um pouco mais otimista do que seria num conjunto nunca visto. Para o leitor julgar, a contagem até 22/11/2026:

| Consulta ao teste | Variantes medidas |
|---|---|
| Configurações do motor (sem ajuste, A, B, C com DPV, D com a mata pelos dias sem chuva, E com a última queima, F com a cura por NDVI, G e G2 com o ciclo dia e noite, H com o atrito de estradas e rios, I com velocidades e meia-vida juntas) | 11 |
| Meia-vida do enfraquecimento (sem, 2, 3, 4, 6, 8, 12 e 24 h) | 8 |
| Modos da mata na tela (sempre úmida, automática, sempre seca) | 3 |
| Pior caso (escalas do tempo, fogo mais rápido de ×1,5 a ×2,5, mata automática com e sem a borda, meia-vida nas variações e só no provável, variante I) | 16 |
| Escolha final (5 candidatos, no teste e na seca de agosto a novembro de 2026) | 5 |
| **Total** | **43** |

**O que foi escolhido olhando o teste, e o que não:**
- Os parâmetros de cada variante e a meia-vida de 4 h saíram do treino.
- A escolha entre variantes usou o teste como desempate, sempre com uma regra escrita antes de medir (por exemplo, a regra de adoção da meia-vida).
- O fator ×2 do pior caso e a meta de 80% foram fixados no treino. A escolha final (22/11) pôs duas condições medidas no teste: 60% dentro do dobro nos curtos e 80% de cobertura do pior caso na seca de 2026. Os cinco candidatos cumpriram as duas, então elas não mudaram a escolha.

Ao longo dessas escolhas, o número de 3 h chegou a 64,5% e o de 6 a 12 h, a 59,3%. A escolha final voltou ao B, com 61,5% e 7,5%, porque os números mais altos vinham em parte de reproduzir o piso de medida. Um conjunto de teste nunca consultado é a próxima validação: o **acompanhamento ao vivo** (`docs/pesquisa/acompanhamento-ao-vivo.md`) mede o motor em incêndios que ainda não aconteceram quando a projeção é gravada.

## O que a medida prova: comparação com uma constante (29/11/2026)

Revisão feita depois de uma auditoria externa do repositório. Três perguntas, respondidas nos pares curtos de teste com o motor adotado (`scripts/calibracao/linha_de_base_constante.mjs`).

**1. Quantos incêndios há por trás dos pares.** Os 13.826 pares vêm de 5.130 eventos. Nos pares de até 3 h, o treino tem 1.046 eventos e o teste, 959; nenhum evento aparece dos dois lados da data de corte. Os 871 pares de teste que cresceram vêm de 752 eventos, e os 469 acima do piso, de 431, com no máximo 4 pares por evento.

**2. A incerteza do número publicado.** Reamostrando os eventos (4.000 vezes), o intervalo de 95% do "dentro do dobro" é de 58,1% a 64,9% em todos os pares e de 68,5% a 76,4% acima do piso.

**3. O motor contra uma previsão sem modelo.** Prever sempre o mesmo avanço, sem vento, vegetação nem relevo:

| Pares curtos de teste | Motor adotado | Constante de 377 m (o piso) | Constante de 500 m |
|---|---|---|---|
| Todos os que cresceram (871) | 61,5% | **75,1%** | 73,6% |
| Acima do piso (469) | 72,5% | 66,5% | **83,6%** |

**Leitura.** A constante ganha do motor nos dois recortes. O avanço observado varia pouco de um par para outro (seção do piso de medida: a mediana quase não muda entre pares de 1 a 2 h e de 6 a 12 h), então qualquer previsão perto do centro dessa distribuição cai dentro do dobro na maior parte das vezes. O "dentro do dobro" descreve o tamanho do erro do motor, mas não mostra que ele prevê o avanço melhor que uma regra simples. Com estes dados, isso não pode ser mostrado nem negado: o que limita é a medida, que não separa fogo andando de ruído de posição.

**O que isso não muda:** o motor, os ajustes e os números do `calibracao.json`. **O que muda:** o README e a tela deixam de chamar o número de "acerto" e dizem o que ele mede. A resposta de verdade continua sendo a das pendências: uma referência independente do perímetro do Painel do Fogo, uma medida que leve o piso em conta e o acompanhamento ao vivo.

## Discriminação e direção nos pares de teste (29/11/2026)

Duas medidas que uma previsão constante não consegue ganhar, nos mesmos pares curtos de teste (`scripts/calibracao/discriminacao.mjs`; intervalos de 95% por reamostragem dos eventos).

**1. O motor ordena certo os fogos que andam mais e os que andam menos?** Correlação de postos de Spearman entre o avanço simulado e o observado (0 = nenhuma relação; 1 = ordem perfeita; uma previsão constante não ordena nada, e para ela a correlação nem se define):

| Pares | Casos | Correlação | Intervalo de 95% |
|---|---|---|---|
| Todos os que cresceram | 871 | 0,17 | 0,10 a 0,24 |
| Acima do piso | 469 | 0,19 | 0,09 a 0,28 |
| Lavrado | 416 | 0,16 | 0,07 a 0,27 |
| Floresta | 266 | 0,01 | −0,11 a 0,12 |
| Pasto | 138 | −0,02 | −0,20 a 0,17 |

Dividindo os 871 pares em terços pelo avanço simulado, a mediana simulada vai de 312 m a 937 m, e a observada, de 332 m a 442 m. A relação existe e é fraca: o motor triplica o avanço entre o terço menor e o maior, e o fogo observado cresce um terço. Ela vem do lavrado. **Na floresta e no pasto não há relação nenhuma.**

**2. O crescimento observado cai do lado que o motor projeta?** Diferença de direção entre o centro do crescimento observado e o do simulado, a partir da frente inicial (`lib.mjs`). Ao acaso, 25% dos pares ficariam a até 45° e 50% a até 90°:

| Pares | Casos | A até 45° | A até 90° |
|---|---|---|---|
| Todos os que cresceram | 854 | 29% (26% a 32%) | 55% (52% a 58%) |
| Acima do piso | 467 | 33% (28% a 37%) | 59% (54% a 63%) |
| Lavrado, acima do piso | 274 | 35% (30% a 41%) | 64% (58% a 69%) |
| Ao acaso | | 25% | 50% |

**Leitura.** Há sinal de direção, acima do acaso e fora do intervalo, e ele é pequeno: no melhor recorte, o lavrado acima do piso, 35% dos pares ficam a até 45°, contra 25% ao acaso. O motor tem alguma habilidade de ordenar e de apontar o lado no lavrado, onde o vento manda; na mata e no pasto, não mostrou nenhuma. Com a incerteza de posição do satélite, estes dados não dizem quanto dessa fraqueza é do motor e quanto é da medida.

Com esta medida e a da linha de base constante, o conjunto de teste foi consultado 45 vezes.

## Sensibilidade: e se a floresta andasse na velocidade da literatura? (29/11/2026)

Experimento sem adoção, para saber quanto do exagero de 6 a 12 h vem do multiplicador da floresta, que parou no teto do otimizador (×12,18). Os demais ajustes ficam como estão; muda só a floresta (`scripts/calibracao/sensibilidade_floresta.mjs`, pares de teste, mata a 15%).

| Medida (teste) | Adotado (×12,18) | Floresta ×3 | Literatura (×1) |
|---|---|---|---|
| Curtos, todos: dentro do dobro / razão / erro perigoso | 61,5% / 1,21 / 12,9% | 51,2% / 0,80 / 32,7% | 45,7% / 0,71 / 38,3% |
| Curtos, acima do piso | 72,5% / 0,91 / 19,6% | 56,3% / 0,71 / 37,5% | 55,0% / 0,68 / 38,8% |
| Curtos, só floresta (266) | 65,0% / 1,41 / 6,0% | 45,1% / 0,50 / 48,5% | 28,2% / 0,29 / 65,4% |
| Longos, todos (1.870) | 7,5% / 6,65 / 2,7% | 28,3% / 3,00 / 4,1% | 37,4% / 1,96 / 13,5% |
| Longos, só floresta (708) | 3,0% / 8,05 / 0,1% | 35,7% / 2,50 / 2,0% | 52,3% / 1,00 / 20,6% |
| Longos, outras classes (1.162) | 10,2% / 5,73 / 4,3% | 23,8% / 3,51 / 5,4% | 28,4% / 3,08 / 9,1% |
| Pior caso alcança o observado, curtos | 87,8% | 67,9% | 60,3% |

**Leitura.**

- **A floresta responde por boa parte do exagero de 6 a 12 h.** Com a velocidade da literatura, a razão dos pares longos cai de 6,65 para 1,96, e nos pares longos de floresta ela fica em 1,00.
- **Mas a mesma troca estraga as primeiras horas.** Nos pares curtos de floresta o motor passa a andar 0,29 do observado, o erro perigoso de todos os curtos triplica (de 13% para 38%) e o pior caso deixa de alcançar a meta de 80% (60%).
- **Os dois números não podem estar certos ao mesmo tempo,** e é isso que o piso de medida prevê: o avanço observado na mata é de cerca de 377 m tanto em 1 a 2 h quanto em 6 a 12 h. Uma velocidade alta acerta os pares curtos e exagera os longos; uma baixa faz o contrário. Nenhum valor único do multiplicador descreve o que o satélite mede, porque o que ele mede na mata é em boa parte posição, não avanço.
- **Por que o valor adotado fica:** entre errar para mais nas faixas longas, marcadas como alcance possível, e errar para menos nas primeiras horas, o projeto escolheu o primeiro, pela regra do erro perigoso (escolha final). Este experimento não muda essa escolha; mostra o preço dela.

O caminho depois do concurso segue o mesmo: pôr o piso dentro do modelo da medida, ou calibrar a mata com uma referência que não dependa da posição dos focos (cicatrizes do Sentinel-2).
