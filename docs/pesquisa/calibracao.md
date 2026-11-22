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
| Floresta (com a mata seca) | ×12, no limite | de 2,4 a 6 m/min: o que o satélite vê "na floresta" é sobretudo borda, capoeira e corte pequeno que o DETER e o PRODES não mapeiam; não é fogo de sub-bosque em mata fechada |
| Derrubada recente | ×3,8 | só 8 casos com crescimento no teste; número frágil |

Na tela, a mata só queima quando o usuário escolhe "mata seca". Com a mata úmida (padrão), ela continua barrando o fogo, como na literatura.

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

## Umidade do capim: McArthur contra o déficit de pressão de vapor

Variante C (`--umidade-capim dpv`): a umidade do capim morto pelo déficit de pressão de vapor, na forma exponencial de Resco de Dios e outros (2015), recalibrada do zero. Errou mais que McArthur no teste: erro 0,81 contra 0,65 e 55% dentro do dobro contra 62%. No lavrado, caiu de 60% para 46%. Fica a relação de McArthur.

### Pendências

- Recalibrar invalida a cobertura do pior caso: depois de cada nova calibração, rodar de novo `espalhamento.mjs` e atualizar `piorCasoCobre` em `src/motor/calibracao.json`.
- Separar a derrubada com mais casos: estender o período ou aceitar pares de até 6 h só para essa classe.
- Conferir a extensão total com as cicatrizes do MapBiomas e do SIGGARR.
