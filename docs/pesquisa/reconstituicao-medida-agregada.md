# Medida agregada da reconstituição

Rodada em 22/11/2026 por `scripts/reconstituicao/medida_agregada.mjs`: **300 eventos sorteados** do catálogo (5.651 eventos com 3 observações ou mais, em Roraima), **semente 20261122**, sem nenhum critério de qualidade. Os 300 foram reconstituídos; nenhum ficou de fora. A leitura é a de cada passagem (o motor parte do perímetro real e corre até a seguinte), com a área de influência do Censipam como domínio e os ajustes de `src/motor/calibracao.json`.

É a resposta a "vocês só mostraram os casos bons". **Leia a seção "O que cada medida mede" antes de citar qualquer número daqui.**

## Resultado (mediana e faixa de 25% a 75%)

| Medida | Fogo típico (com meia-vida de 4 h) | Fogo livre (sem meia-vida) |
|---|---|---|
| Erro de hora | 0,0 h (0,0 a 4,1) | 0,1 h (0,0 a 5,0) |
| Ordem de chegada (tau-b) | 0,47 (0,27 a 0,62) | 0,41 (0,22 a 0,59) |
| Velocidade, simulado ÷ real | **0,32×** (0,07 a 0,91) | **0,51×** (0,17 a 1,05) |
| Chegou a tempo (alcance) | 21% (7% a 47%) | 34% (14% a 61%) |

O fogo real ficou **entre o típico e o livre** (velocidade) em apenas **33 de 297 eventos (11%)**.

## Atualização de 23/11/2026: motor congelado (`calibracao.json` do commit 6ee46cd)

O motor foi congelado sem meia-vida (variante B). Com isso o cenário provável deixa de ser "fogo típico com noite e combate" e passa a supor o fogo ativo o tempo todo, e as duas leituras da reconstituição (fogo típico e fogo livre) viram uma só. Rodada de novo na mesma amostra (300 eventos, semente 20261122, todos reconstituídos), com o hash dos ajustes gravado no resultado.

| Medida (mediana; 25% a 75%) | Antes (`8d3bc16`, meia-vida de 4 h): típico | Antes: livre | **Agora (`6ee46cd`, sem meia-vida)** |
|---|---|---|---|
| Erro de hora, h | 0,00 (0,00 a 4,05) | 0,09 (0,00 a 4,96) | **0,09 (0,00 a 4,96)** |
| Ordem de chegada (tau-b) | 0,47 (0,27 a 0,62) | 0,41 (0,22 a 0,59) | **0,41 (0,22 a 0,59)** |
| Área nova simulada ÷ observada | 0,32 (0,07 a 0,91) | 0,51 (0,17 a 1,05) | **0,51 (0,17 a 1,05)** |
| Área nova observada coberta a tempo | 21% (7% a 47%) | 34% (14% a 61%) | **34% (14% a 61%)** |

- **O resultado de agora é igual ao do antigo "fogo livre":** as velocidades por classe da variante B coincidem com as de `8d3bc16`, então tirar a meia-vida leva exatamente a essa leitura.
- **"O fogo real ficou entre as duas leituras" deixa de existir:** com uma leitura só não há duas para comparar. O campo `entreAsDuas` do arquivo publicado (12 de 297) compara a razão com 1 e não tem esse significado; a ficha não o usa.
- **A leitura da seção seguinte vale do mesmo jeito:** a razão mede cobertura de área dentro da área de influência, não velocidade, e o ruído de posição do perímetro continua dominando a "área nova". Os números de diagnóstico (itens 1, 1b e 2) foram medidos com `8d3bc16` e ficam como estão; sem meia-vida, o avanço da cabeça sem domínio é o do antigo "fogo livre" (5,83 a 6,04 em 6 a 12 h).

## O que cada medida mede, e por que as duas diferem

A validação longa da calibração (`src/motor/calibracao.json`, `validacao.longos`) mede o **avanço da cabeça**: a maior distância que o fogo simulado anda a partir do perímetro, dividida pela observada. Sem o limite da área de influência, o motor **exagera**: 6,65 sem a meia-vida e 2,87 com ela, em pares de 6 a 12 h.

A medida agregada da reconstituição, "área nova simulada ÷ observada", mede outra coisa: quantas células novas observadas no intervalo a simulação cobre **dentro do domínio** (a área de influência do evento). Ela foi lida primeiro como velocidade ("o modelo anda devagar"), e **essa leitura estava errada**: a frase "coerente com o que a calibração já mostrava" também. As duas medidas não se contradizem; medem coisas diferentes. O diagnóstico abaixo, na mesma amostra de 300 eventos (semente 20261122), mostra por quê.

### 1. De onde vêm as células novas observadas (% das células novas de cada intervalo)

| Intervalo | Segmentos | Células | Sem combustível na grade | Não encosta no perímetro anterior (folga de 2 células) | Fora de 45° do vento | Alguma das três | Nenhuma |
|---|---|---|---|---|---|---|---|
| 1 a 3 h | 95 | 5.091 | 2% | **55%** | 65% | 87% | 13% |
| 3 a 6 h | 75 | 6.178 | 1% | **62%** | 81% | 92% | 8% |
| 6 a 12 h | 386 | 20.480 | 3% | **63%** | 73% | 92% | 8% |
| mais de 12 h | 396 | 16.551 | 2% | **63%** | 77% | 91% | 9% |

- **Falta de combustível quase não explica nada** (1 a 3%).
- **Mais da metade das células novas (55 a 63%) não encosta no perímetro anterior:** o Censipam junta ao evento focos novos e saltos, e o satélite vê manchas novas soltas. A simulação parte da frente real e não alcança essas manchas no intervalo.
- 65 a 81% ficam fora do setor de 45° do vento: o crescimento observado é bem mais redondo do que uma elipse puxada pelo vento.

### 2. A mesma razão em três medidas, nos mesmos segmentos (mediana; % dos segmentos acima de 1)

Segmentos de 1 a 12 h, até 4 por evento. Fogo típico (com meia-vida) / fogo livre (sem).

| Intervalo | Reconstituição: área nova dentro do domínio | Sem domínio, em área (como a calibração mede a área) | Sem domínio, em avanço da cabeça (como a calibração mede o avanço) |
|---|---|---|---|
| 1 a 3 h (n=71) | 0,17 / 0,19 (0% acima de 1) | 5,00 / 5,68 (86% / 87%) | 1,00 / 1,20 (49% / 51%) |
| 3 a 6 h (n=42) | 0,05 / 0,08 (0%) | 9,92 / 14,03 (74% / 76%) | 1,93 / 2,37 (64% / 67%) |
| 6 a 12 h (n=289) | 0,08 / 0,25 (0%) | 14,45 / 37,26 (89% / 92%) | **2,41 / 6,04** (75% / 84%) |

- **Sem domínio, em avanço, o resultado reproduz a calibração:** 2,41 (típico) e 6,04 (livre) em 6 a 12 h, contra 2,87 e 6,65 da calibração. O motor exagera o avanço da cabeça e a área.
- **Dentro do domínio, a razão cai para 0,05 a 0,25 e nunca passa de 1,** em nenhum dos 289 segmentos de 6 a 12 h. Duas causas, medidas acima: o domínio limita o que a simulação pode cobrir (a área de influência), e a maior parte das células novas observadas é de manchas soltas que a propagação a partir da frente não alcança.

### 3. Hipótese do ruído de posição do perímetro (anel de 5 células)

O perímetro derivado do VIIRS tem incerteza de posição da ordem de 500 m (4 a 5 células da grade). Se for isso, parte da "área nova observada" é o perímetro tremendo e não o fogo andando: um anel fino em todas as direções em volta do perímetro anterior, inclusive contra o vento. Mesma amostra de 300 eventos, ajustes fixados no `calibracao.json` do commit `8d3bc16` (meia-vida de 4 h, a mesma versão dos números acima; o resultado grava o hash).

| Intervalo | Células novas a até 5 células do perímetro anterior | a favor do vento (setor de 45°) | no resto (inclusive contra o vento) |
|---|---|---|---|
| 1 a 3 h | **77%** | 23% | 53% |
| 3 a 6 h | **69%** | 14% | 55% |
| 6 a 12 h | **71%** | 15% | 55% |
| mais de 12 h | **72%** | 17% | 55% |

- **De 69 a 77% das células novas ficam no anel de 5 células,** e a maior parte delas (53 a 55% de todas as novas) fora do setor do vento: é o padrão de um anel redondo, e não de uma frente puxada pelo vento. Isso concorda com a hipótese.
- **Contando só o que está além do anel,** a razão simulado ÷ observado da reconstituição cai para **0,00** (mediana, fogo típico e livre) em todas as faixas, mas só em 21, 13 e 106 segmentos há célula observada além do anel (a amostra encolhe para um terço). A simulação, presa ao domínio, quase não alcança nada além de 5 células do perímetro anterior; o que está lá é, em grande parte, mancha solta (seção 1).
- O avanço sem domínio não muda com isso (2,41 e 5,83 em 6 a 12 h, contra 2,41 e 6,04 antes; a diferença vem de 3 eventos a mais lidos do cache).

**Leitura:** o ruído de posição explica a maior parte do que a reconstituição chama de "área nova", e por isso a razão da reconstituição tem pouco poder para julgar o motor no regime de menos de 500 m. Tirar o anel não a "conserta": deixa quase nada para medir. Essa é uma limitação da observação por satélite (perímetro de influência de 400 m em torno de focos de 375 m), não do motor. A frente do motor testa a mesma hipótese nos pares da calibração; os dois resultados devem ser lidos juntos.

### Conclusão

A razão "área nova simulada ÷ observada" da reconstituição **não é uma medida de velocidade e não pode ser lida como "o modelo é lento"**. O que ela mostra é a fração da área nova observada que a simulação, presa à área de influência, alcança a partir da frente real. A leitura de velocidade é a da calibração, e ela diz o contrário: o motor exagera o avanço da cabeça nos intervalos longos.

Para o produto: a ficha rotula as medidas pelo que medem ("área nova simulada ÷ observada", "área nova observada coberta a tempo") e não faz leitura de velocidade. Não foi rodada a variante com o fator de elipse em 0,6 e 0,4 (item 3 do pedido, opcional): o item 1 mostra que 55 a 63% do crescimento observado são manchas soltas, que uma elipse mais redonda não alcançaria a partir da frente.

## Limites

- A amostra é do catálogo, que tem eventos de 3 a 200 passagens; eventos curtos pesam tanto quanto os longos.
- O combustível é o MapBiomas 2025 mesmo para eventos de 2023 e 2024.
- A área de influência superestima eventos pequenos; a medida de eventos com cicatriz de imagem (vitrine) deve ser lida à parte.
