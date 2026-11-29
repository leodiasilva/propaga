# Artigos científicos: números e regras para o Propaga

> **Notas de trabalho.** O levantamento bibliográfico foi feito com assistência de IA: a primeira pessoa ("li", "abri") e as siglas de confirmação indicam o que o agente abriu e leu. O autor revisou as conclusões que entraram no produto, não cada fonte.

Pesquisa de 21/11/2026. Complementa [sistemas-de-referencia.md](sistemas-de-referencia.md) e não repete o que está lá.

**Níveis de confirmação usados nas tabelas**

| Sigla | Significado |
|---|---|
| **TC** | Li o texto completo (PDF ou página aberta nesta pesquisa) |
| **R** | Li só o resumo na página do artigo ou do repositório |
| **S** | Fonte secundária aberta por mim (boletim técnico, código oficial, reportagem que cita o dado) |
| **B** | Só o trecho devolvido pelo buscador; a página não abriu. **Não confirmado** |
| **C** | Conta nossa a partir de números da fonte. Não está escrito na fonte |

Regra: nada marcado **B** ou **C** entra no código sem conferência.

---

## 1. O que muda no Propaga

Em ordem de efeito na projeção.

| # | Parâmetro | Hoje no código | Sugestão | Efeito | Fonte |
|---|---|---|---|---|---|
| 1 | Fator de cura do capim (`fatorCura` em `taxa.js`) | Função de Cheney (1998): `1,12 / (1 + 59,2·exp(−0,124·(C−50)))`. Quase zero abaixo de 50% | Função de Cruz et al. (2015): `1,036 / (1 + 103,989·exp(−0,0996·(C−20)))`, e zero abaixo de 20% | Com 60% de cura o fator sobe de 0,06 para 0,35 (6 vezes). Com 70%, de 0,19 para 0,60. Com 80%, de 0,46 para 0,82. Igual a 1,0 em 100% (contas nossas) | CSIRO PyroPage 6 (TC); código CSIRO Spark (S) |
| 2 | Taxa do fogo de sub-bosque (`taxaFloresta`) | Rampa linear de 0,2 m/min (no limiar de 23%) a 0,5 m/min (serrapilheira seca) | Equação medida por Ray et al. (2005): `taxa = 0,043 + 0,838·exp(−0,107·U)` em m/min, U = umidade da serrapilheira em %. Zero acima de 23% | No limiar a taxa cai de 0,20 para 0,12 m/min. Com 10% fica 0,33. Com 5% fica 0,53. O teto de 0,5 se mantém coerente | Ray et al. 2005 (TC) |
| 3 | Declividade | Não existe | Aclive: `taxa × 2^(θ/10)`, θ em graus (dobra a cada 10°). Declive: `taxa × c/(2c−1)`, com `c = 2^(|θ|/10)`. Limitar θ a ±20°. Usar a declividade **na direção do avanço** (a aresta do Dijkstra) | 10° de aclive dobra a taxa; 20° quadruplica. Declive tende a metade, nunca a zero | McArthur (1967) e Sullivan et al. (2014), via CSIRO PyroPage 1 (TC) e Spark (S) |
| 4 | Lavrado com árvores (savana parque e arborizada) | Mesma taxa do campo aberto | Multiplicar a taxa do capim natural por 0,5 em savana arborizada aberta e 0,3 em vegetação mais fechada | Reduz a taxa à metade ou a um terço onde há dossel freando o vento | Código CSIRO Spark, que cita Cheney e Sullivan (2008) (S). Não li o livro |
| 5 | Classe "floresta" única | Uma só taxa | Separar floresta primária de floresta alterada (explorada, queimada antes, capoeira). A primária propagou em média 0,07 m/min; a alterada, 0,19 a 0,26 m/min | Fogo anda 3 a 4 vezes mais rápido em mata já degradada | Ray et al. 2005 (TC); Barni et al. 2021 (TC) |
| 6 | Umidade do capim (`umidadeDoCapim`) | `9,58 − 0,205·T + 0,138·UR`, com piso 2 e teto 30 | Manter a equação. Corrigir o comentário: é a tabela de McArthur (1960) posta em equação por Cheney et al. (1989), não "McArthur 1966". Documentar que piso e teto são nossos | Nenhum na conta. Erro médio da equação: 2 pontos de umidade | CSIRO PyroPage 19 (TC) |
| 7 | Razão comprimento/largura (`ELIPSE`) | `1,1·V^0,464`, teto 8 | Manter. Corrigir a origem no comentário: vem do sistema canadense FBP (combustível O-1, capim), não de Cheney | Nenhum. O teto 8 só atua acima de 72 km/h de vento (conta nossa) | Código cffdrs do Serviço Florestal do Canadá (S); CSIRO Spark (S) |
| 8 | Capim natural × pastejado, coeficientes de vento e umidade | Ver seção 5 | Manter. Conferem | Nenhum | CSIRO Spark (S) |

Ponto de atenção para a ADR: os itens 1, 2 e 3 mudam o resultado. O item 1 é o maior, porque o lavrado passa boa parte da estação seca parcialmente curado.

---

## 2. Fogo no lavrado de Roraima

| Achado | Número ou regra | Fonte | Nível |
|---|---|---|---|
| Área queimada por ano, média de todas as savanas | 38 ± 12% (faixa de 27 a 85% conforme o tipo) | Barbosa e Fearnside 2005a | TC (pré-print) |
| Por tipo | Campo limpo estépico 85 ± 6%; campo sujo estépico 57 ± 14%; savana arborizada típica 27 ± 17% | idem | TC |
| Por ano | 1997/98 (El Niño) 53%; 1998/99 (La Niña) 30%; 1999/2000 (normal) 36% | idem | TC |
| Intervalo de retorno do fogo | 2,5 anos em média | idem | TC |
| Sazonalidade da área queimada | ago-set 7,1%; out-nov 23,3%; dez-jan 39,1%; fev-mar 28,6%; abr-mai 2,1%; jun-jul 0%. De outubro a março: 90,9% | idem | TC |
| Previsão de área queimada por bimestre (campo limpo e sujo) | `Y = 11,801 − 4,254·ln(X)`. Y = % queimado no bimestre; X = chuva média em mm/dia. n = 18, explica 66% | idem | TC |
| Causa | Antrópica. Maior recorrência perto de sedes de fazenda e comunidades indígenas | idem | TC |
| Fogo atravessa estrada | Sim, com material aceso levado pelo vento | idem | TC |
| Área do lavrado | Cerca de 40.000 km², maior bloco contínuo de savana da Amazônia | idem | TC |
| Período crítico no estado | 95% dos incêndios entre outubro e abril (MapBiomas Fogo, 1985 a 2023) | IPAM 2025 | TC |
| Anos críticos | 1998, 2003, 2007, 2010, 2015/16, 2019 e 2024 | IPAM 2025 | TC |
| 2024, área queimada | 2.517.096 ha no ano, 66% acima de 2023 (1.511.154 ha). Fonte original: Monitor do Fogo, MapBiomas | Portal Amazônia 2025 | S |
| 2024, focos | 5.358 no ano, recorde desde 1998. Fevereiro: 2.057, cinco vezes a média do mês; recorde anterior 1.347 (fev/2007) | Portal Amazônia 2025; NASA 2024 | S |
| Janeiro de 2024 | 413.170 ha queimados, 95% em formação campestre | MapBiomas, citado em reportagem | B |

---

## 3. Comportamento do fogo em capim nativo

| Achado | Número ou regra | Fonte | Nível |
|---|---|---|---|
| Carga de combustível no lavrado, campo limpo e sujo | 1.627 a 4.045 kg/ha (1,6 a 4,0 t/ha) de biomassa aérea total | Barbosa e Fearnside 2005b | TC (pré-print) |
| Idem, savana parque | 6.127 a 8.038 kg/ha | idem | TC |
| Idem, savana arborizada | 10.246 a 11.731 kg/ha (cerca de 80% é árvore, que quase não queima) | idem | TC |
| Fração consumida pelo fogo (fator de combustão) | Combustível fino: acima de 80% em todos os tipos. Árvores e arbustos: abaixo de 5%. Total: 81,9% em campo limpo, 16,3% em savana arborizada | idem | TC |
| Queimas experimentais em *Trachypogon spicatus* (Currais, PI, maio de 2021, fim das chuvas) | 40 parcelas de 10 × 2 m. Vento de 0,26 a 2,0 m/s (média 1,2). Chama de 50 a 191 cm. Tempo para queimar 10 m: 205 a 740 s | Juvanol et al. 2024 | TC |
| Idem, taxa de propagação | 0,8 a 2,9 m/min | idem | C (10 m ÷ tempo de queima) |
| Idem, o que mais explica o fogo | Vento | idem | TC |
| Cerrado sentido restrito, Chapada das Mesas (MA), 31 queimas de 1 ha ou mais | Fim da seca (UR 19 a 29%, vento 1,7 a 2,4 m/s): 0,53 a 0,75 m/s (32 a 45 m/min); 2.833 a 3.717 kW/m | Moura et al. 2026 | TC (página do artigo) |
| Idem, início da seca de dia (UR 45 a 48%) | 0,26 a 0,57 m/s (16 a 34 m/min); 1.570 a 4.400 kW/m | idem | TC |
| Idem, início da seca à tardinha (UR 58 a 66%, vento 0,5 a 0,7 m/s) | 0,11 a 0,22 m/s (7 a 13 m/min); 640 a 1.339 kW/m | idem | TC |
| Idem, carga e consumo | 0,36 a 0,58 kg/m² (3,6 a 5,8 t/ha); consumo de 81 a 89% do fino | idem | TC |
| Idem, fração morta do combustível | Cerca de 55% no início da seca e 74% no fim (citando Rissi et al. 2017) | idem | TC |
| Idem, poder calorífico usado | 15.500 kJ/kg | idem | TC |
| Variável que mais explica taxa e intensidade no Cerrado (65 parcelas de vários estudos) | Déficit de pressão de vapor | Gomes et al. 2019 | R |
| Estação da queima sozinha não muda o fogo; pesa a combinação de fração morta e carga | Qualitativo | Rissi et al. 2017 | R |
| Capim australiano, queimas experimentais | Totalmente curado: 41,7 a 102 m/min. Parcialmente curado: 2,8 a 43,5 m/min. Propagou com cura de até 20% | Cruz et al. 2015 | R |
| Ordem de grandeza do modelo de Cheney contra o Cerrado | Com T = 36,8 °C, UR = 29% e vento de 8,6 km/h, o Cheney "natural" dá cerca de 33 m/min. O medido foi 45 m/min | Moura et al. 2026 + nossa conta | C. O artigo não informa a altura do vento, então é só ordem de grandeza |

Leitura: o modelo de Cheney fica na faixa certa para capim brasileiro bem seco. As parcelas pequenas de Juvanol (10 × 2 m, capim ainda verde) andam bem mais devagar, o que é esperado e reforça a troca da função de cura.

Altura de chama e intensidade para o lavrado de Roraima: **não encontrado**.

---

## 4. Incêndios florestais em Roraima

| Achado | Número ou regra | Fonte | Nível |
|---|---|---|---|
| 1997/98, área total queimada | 38.144 a 40.678 km² (16,9% do estado) | Barbosa e Fearnside 1999 | TC (tradução dos autores) |
| 1997/98, floresta primária | 11.394 a 13.928 km². Floresta densa: 2.657 km² (2,5% do que havia). Floresta não densa: 8.737 km² (17,5%) | idem | TC |
| 1997/98, savanas | 22.583 km² (58,4% do que havia) | idem | TC |
| 1997/98, árvores mortas na floresta | 7,9% dos indivíduos com DAP acima de 10 cm; 23,3 t/ha de biomassa arbórea morta (9,5%) | idem | TC |
| 2015/16, sul de Roraima (área de estudo de 6.657 km²) | 682,2 km² de fogo de sub-bosque, 12,6% da floresta restante | Barni et al. 2021 | TC |
| 2015/16, biomassa | 26,4 milhões de Mg atingidos; 5,9 milhões de Mg mortos | idem | TC |
| Exploração madeireira agrava | Vulnerabilidade 265,5% maior em área e 400,7% em biomassa. Um hectare explorado tem 85,9% mais chance de fogo "muito forte" | idem | TC |
| Por onde o fogo entra | Queima de derrubada, pasto e roça na borda. Fogo seguiu a BR-174 e vicinais. 89,3% do fogo em área explorada ficou a até 1.200 m da borda da floresta | idem | TC |
| 2015/16, norte da Amazônia | 38% da área (86.200 km²) com anomalia de fogo de 1 desvio ou mais. Distância a estradas e El Niño são as variáveis mais fortes | Fonseca et al. 2017 | B |
| 2000 a 2010 | 97,7% da floresta queimada estava na zona de influência da savana | Barni et al. 2015 | B |
| Fogo recorrente (1998, 2003, 2007) | Leva à "secundarização" da floresta, com aumento de *Cecropia* | Xaud et al. 2013 | B |
| Fevereiro de 2024 | Incêndios que saíram de pasto e de derrubada e andaram centenas de km². Seca desde meados de 2023, El Niño. Emergência em 9 municípios | NASA Earth Observatory 2024 | S |
| Fogo de sub-bosque, primeira queima em floresta madura | Chama de cerca de 10 cm, avanço de 0,25 m/min (citando Cochrane e Schulze 1999) | Ray et al. 2005 | TC |
| 300 fogos experimentais em Paragominas (PA), seca de 2002 | Médias: capoeira 0,257 ± 0,034 m/min; floresta explorada e queimada 0,185 ± 0,023; floresta madura 0,067 ± 0,019. Máximos: 0,93; 0,63; 0,43 m/min | idem | TC |
| Limiar de umidade da serrapilheira | 23%. Dos fogos que precisaram ser apagados à mão, 93% ocorreram abaixo disso | idem | TC |
| Segundo limiar: déficit de pressão de vapor no sub-bosque | 0,75 kPa. Acima: 0,20 m/min previsto. Abaixo: 0,05 m/min | idem | TC |
| Taxa em função da umidade | `taxa = 0,043 + 0,838·exp(−0,107·U)`, R² = 0,45. Previsto: 0,26 m/min entre 5 e 23%; 0,05 m/min acima | idem | TC. Os sinais sumiram na extração do PDF; reconstituí pelo texto ("exponencial negativa") e conferi com as médias previstas, que batem |
| Altura de chama | 19,6 cm na floresta madura; 38,1 cm na explorada e queimada | idem | TC |
| O que controla a secura do sub-bosque | Altura do dossel, índice de área foliar e dias desde a chuva explicam 65% do déficit de vapor | idem | TC |
| Outro experimento (Alta Floresta, MT, 2001) | 0,14 a 0,35 m/min; chama de até 30 cm; 29,5% das árvores mortas em 2 anos | Carvalho et al. 2010 | R |

Passagem do lavrado para a mata, com taxa ou limiar medido em Roraima: **não encontrado**. O que há é o padrão espacial (zona de influência da savana, bordas, áreas exploradas).

---

## 5. Conferência dos coeficientes

**Atualização de 29/11/2026:** as equações de vento, umidade e cura de Cheney et al. (1998) foram conferidas no guia aberto de Cruz, Gould, Alexander, Sullivan, McCaw e Matthews (2015), *A guide to rate of fire spread models for Australian vegetation* (CSIRO e AFAC, <https://research.csiro.au/firemodelsguide>), p. 28 a 30, equações 3.5 a 3.9. Todas conferem com o código, inclusive os três coeficientes da função de cura (equação 3.9), que abaixo aparecem como "não confirmado". O guia atribui a equação da umidade do capim (3.8) ao gráfico de McArthur (1966), e não à tabela de 1960. O texto abaixo é o de 21/11.

O artigo de Cheney, Gould e Catchpole (1998) é pago e não abriu. A conferência foi feita contra a biblioteca de modelos do CSIRO Spark (código oficial da mesma instituição) e contra os boletins CSIRO PyroPage. É fonte secundária confiável, mas não é o artigo.

### (a) Modelo de capim de Cheney et al. (1998)

| Item | Fonte (CSIRO Spark) | Nosso código | Resultado |
|---|---|---|---|
| Limiar de vento | 5 km/h, vento a 10 m | `VENTO_LIMIAR: 5` | **Confere** |
| Natural, vento < 5 | `R = 0,054 + 0,269·V` | `base 0,054; linear 0,269` | **Confere** |
| Natural, vento ≥ 5 | `R = 1,4 + 0,838·(V−5)^0,844` | `patamar 1,4; potencia 0,838; EXPOENTE 0,844` | **Confere** |
| Pastejado ou roçado, vento < 5 | `R = 0,054 + 0,209·V` | `base 0,054; linear 0,209` | **Confere** |
| Pastejado ou roçado, vento ≥ 5 | `R = 1,1 + 0,715·(V−5)^0,844` | `patamar 1,1; potencia 0,715` | **Confere** |
| Umidade ≤ 12% | `exp(−0,108·U)` | igual (usa `<` em vez de `≤`) | **Confere**. A diferença no 12 exato é nula: as duas expressões dão 0,274 |
| Umidade > 12%, vento ≤ 10 | `0,684 − 0,0342·U` | igual (usa `< 10`) | **Confere** |
| Umidade > 12%, vento > 10 | `0,547 − 0,0228·U` | igual | **Confere** |
| Cura | Spark usa a função **nova** de Cruz et al. (2015): `1,036 / (1 + 103,989·exp(−0,0996·(C−20)))`, zero abaixo de 20% | Função antiga: `1,12 / (1 + 59,2·exp(−0,124·(C−50)))` | **Não confere com a prática atual.** A antiga subestima: fogos com cura entre 50 e 80% andaram até 10 vezes mais que o previsto (PyroPage 6, TC) |
| Coeficientes da função antiga (1,12; 59,2; 0,124) | Não aparecem em nenhuma fonte aberta | no código | **Não confirmado.** Indício a favor: dão 1,00 em 100% de cura. Se a troca do item 1 for feita, a dúvida some |
| Pasto rapado ("eaten out") | `0,027 + 0,1045·V` e `0,55 + 0,3575·(V−5)^0,844` | não existe | Disponível se for útil para pasto muito baixo (S) |
| Unidade | km/h, convertido para m/s no Spark | km/h convertido para m/min | **Confere** |

Faixa de validade (resumo do artigo, via buscador, **B**): três tipos de pasto; relação linear abaixo de 5 km/h e potência com expoente menor que 1 acima.

### (b) Umidade do combustível morto de McArthur

Fonte (CSIRO PyroPage 19, TC): `MC = 9,58 − 0,205·T + 0,138·RH`, MC em % do peso seco, T em °C e RH em %, medidos a 1,2 m.

| Item | Fonte | Nosso código | Resultado |
|---|---|---|---|
| Equação | `9,58 − 0,205·T + 0,138·RH` | igual | **Confere** |
| Origem | Tabela de McArthur (1960) posta em equação por Cheney, Gould e Hutchings (1989). Modelo "AM60" | Comentário diz "McArthur (1966)" | **Atribuição diferente.** O Spark também escreve 1966; o PyroPage, que é o documento de avaliação, diz 1960 e 1989 |
| Piso 2% e teto 30% | Não existem na fonte | `Math.min(30, Math.max(2, ...))` | **Acréscimo nosso.** Razoável, mas precisa estar escrito como decisão nossa |
| Desempenho | Melhor de 6 modelos em 5 locais do leste da Austrália; erro médio absoluto de 2 pontos; bom tanto secando quanto umedecendo | n/a | Sustenta o uso |
| Limite | Vale para capim **totalmente curado**; só usa T e UR | n/a | No lavrado parcialmente verde, o efeito do verde entra pelo fator de cura, não aqui |
| Altura da medição | 1,2 m | Open-Meteo entrega a 2 m | Diferença pequena; aceitar |

### (c) Razão comprimento/largura da elipse

| Item | Fonte | Nosso código | Resultado |
|---|---|---|---|
| Equação para capim | `LB = 1,1·V^0,464`, V em km/h | `FATOR 1,1; EXPOENTE 0,464` | **Confere** |
| Origem | Sistema canadense FBP, combustível O-1 (capim): equação 80 de Forestry Canada (1992), corrigida em Wotton et al. (2009). O Spark atribui o ajuste a Taylor (1997) | Comentário não cita origem | Corrigir o comentário |
| Vento fraco | cffdrs: LB = 1 se V < 1 km/h. Spark: LB = 1 se V < 5 km/h | `max(1, ...)`, sem limiar | **Confere com o cffdrs.** Difere do Spark, que deixa o fogo circular até 5 km/h (a 5 km/h a equação já dá 2,3) |
| Teto | Não há teto nas fontes | `RAZAO_MAXIMA: 8` | **Acréscimo nosso.** Só atua acima de 72 km/h (conta nossa) |

A equação do FBP não foi lida no relatório impresso (GLC-X-10); foi lida no código-fonte do pacote cffdrs, mantido pelo Serviço Florestal do Canadá (**S**).

---

## 6. Efeito da declividade

| Achado | Número ou regra | Fonte | Nível |
|---|---|---|---|
| Aclive | `Rs = Rf × e^(0,069·θ) = Rf × 2^(θ/10)`, θ em graus. Dobra a cada 10° | McArthur (1967), formalizado por Noble et al. (1980), em CSIRO PyroPage 1 | TC |
| Declive, regra antiga | Metade a cada 10° de descida. Erra: em terreno ondulado deixa o fogo 4 a 8 vezes mais lento que no plano | idem | TC |
| Declive, regra atual ("kataburn") | `Rs = Rf × 2^(−θ/10) / (2·2^(−θ/10) − 1)`, θ negativo. Estabiliza perto de metade da taxa do plano | Sullivan et al. 2014, em CSIRO PyroPage 1 | TC (boletim); artigo não lido |
| Faixa do gráfico recomendado | −30° a +20° | idem | TC |
| Limite prático | O Spark limita a ±20° | CSIRO Spark | S |
| Qual declividade usar | A da direção de avanço do fogo, não a máxima da encosta | PyroPage 1 e Spark | TC e S |

No lavrado plano o efeito é nulo. Passa a pesar nas serras e na borda norte (Pacaraima, Uiramutã, Amajari).

---

## 7. Painel do Fogo do Censipam

| Achado | Número ou regra | Fonte | Nível |
|---|---|---|---|
| Situação dos eventos | Ativo: houve detecção nas últimas 24 h. Em observação: mais de 24 h sem detecção. Extinto: 5 dias sem detecção. Extinto por fusão: dois ou mais eventos se sobrepõem | Mojica et al. 2024 (RA'EGA) | TC |
| Atualização | Tempo próximo do real; cobre o Brasil e o bioma amazônico dos países vizinhos | idem | TC |
| Campos do evento | Área, persistência (duração), quantidade de detecções, entre outros | idem | TC |
| Sensores | VIIRS (S-NPP, NOAA-20, NOAA-21) e MODIS (Aqua, Terra) | FAQ do Painel do Fogo | B (a página deu erro 404) |
| Formação do evento | Raio de 400 m em torno de cada foco. Evento nasce quando pelo menos 3 raios se cruzam. O FAQ cita ainda área de 1 km² ou mais | FAQ e boletins semanais do Censipam | B |
| Por que 400 m | Cobre a incerteza de posição do pixel VIIRS de 375 m. Não é a área que está queimando | Nota informativa BDI Censipam | B |
| Comparação com ocorrências dos bombeiros (12 estados, **inclui o CBMRR**) | De 32.695 ocorrências com coordenada, só 136 (0,42%) caíram dentro de um evento do Painel | Mojica et al. 2024 | TC |
| Comparação com o ICMBio (2022) | 369 de 1.513 registros (24,39%) cruzaram com evento | idem | TC |
| Conclusão dos autores | Baixa correspondência espacial. De quase 90 mil ocorrências, menos de 1% pôde ser comparado. O resultado "não deve ser interpretado como comportamento padrão" | idem | TC |
| Motivos apontados | Mais da metade dos registros dos bombeiros não tinha coordenada. Combate rápido entre duas passagens de satélite não gera detecção. Bombeiros atendem muito fogo urbano, fora do escopo do Painel | idem | TC |
| Tamanho mínimo usado no estudo | Só eventos acima de 1 km² | idem | TC |

**Atenção:** o artigo da RA'EGA não mede acurácia (omissão, comissão, erro de perímetro). Mede a coincidência com registros de campo, e conclui que os registros de campo é que são fracos. Avaliação de acurácia do perímetro ou da hora do evento: **não encontrado**. Os dois números de artigo que aparecem na revista (94052 e 95566) são o mesmo texto, em português e em inglês.

Há um trabalho do mesmo grupo sobre a frequência de detecção combinando satélite geoestacionário e polar (Bernini et al., SBSR 2023), citado no artigo. Não localizei o texto.

---

## 8. Validação com satélite

| Achado | Regra | Fonte | Nível |
|---|---|---|---|
| Medida de discrepância espacial entre simulação e focos ativos | Absoluta (SpD) e relativa (NRSpD). Testada em 9 grandes incêndios de Portugal (2003 a 2012) com FARSITE e MODIS. Mesmo com pixel grosseiro, o MODIS capta a dinâmica do avanço | Sá et al. 2017 | B |
| Verossimilhança da detecção | Probabilidade de o satélite detectar, em função da hora de chegada simulada em cada célula. Combina modelo de queima, regressão logística e erro de posição gaussiano. Serve também para estimar o ponto de ignição | Haley et al. 2018 | R |
| Hora de chegada reconstruída de VIIRS + hora de ignição do GOES | Rede generativa treinada em simulações. Sørensen médio de 0,81 contra perímetros de aeronave em 5 incêndios | Shaddy et al. 2025 | R (pré-print) |
| Comparação com perímetros diários derivados de satélite, em milhares de casos | Método usado para avaliar o simulador canadense W.I.S.E. | Artigo no Int. J. Wildland Fire, 2026 | B |

Roteiro que sai daí para o Propaga, sem inventar método:

1. Rodar a simulação a partir do primeiro evento do Painel do Fogo.
2. Para cada foco VIIRS posterior, ler a hora de chegada simulada na célula mais próxima, com tolerância de 375 m a 2 km.
3. Calcular o erro de hora de chegada (simulada menos observada) e a fração de focos dentro da mancha simulada em cada passagem.
4. Calcular o Sørensen entre a mancha simulada e a área do evento do Painel na mesma hora.
5. Usar o GOES só para a hora de início, não para a forma (pixel de cerca de 2 km).

Limite conhecido: o VIIRS passa poucas vezes por dia, então o erro de hora só pode ser medido em janelas de várias horas.

---

## 9. Impacto

| Achado | Número | Fonte | Nível |
|---|---|---|---|
| Carbono liberado por queima no lavrado | 551 a 1.474 kg C/ha, conforme o tipo. Campo limpo 850; campo sujo 854; savana parque 1.474; savana arborizada 614 | Barbosa e Fearnside 2005b | TC |
| Idem, em CO2 | 2,0 a 5,4 t CO2/ha | idem | C (× 44/12; superestima, pois parte sai como CO e CH4) |
| Valor do inventário nacional (savana do Brasil central) | 2.909 kg C/ha. É 2 a 5 vezes o medido em Roraima | idem | TC |
| 1997/98, carbono total afetado | 45,63 milhões de t C: 18,90 por combustão, 26,21 por decomposição posterior, 0,52 em carvão | Barbosa e Fearnside 1999 | TC |
| 1997/98, gases | 60,8 milhões de t de CO2; 0,18 a 0,22 de CH4; 4,42 a 5,56 de CO. Equivalente: 17,7 a 18,0 milhões de t C | idem | TC |
| 1997/98, média por hectare queimado (todas as classes) | Cerca de 12 t C/ha | idem | C (45,1 milhões de t ÷ 3,81 milhões de ha) |
| Biomassa de referência | Floresta densa 320 t/ha; não densa 279; savanas 24; pasto 89 | idem | TC |
| Floresta queimada em 2015/16 | Perda média de 84,0 a 86,5 Mg/ha de biomassa. Na floresta ombrófila explorada e queimada, 138 Mg/ha | Barni et al. 2021 | TC |
| Idem, em carbono | Cerca de 40 t C/ha comprometidos | C (supondo metade da biomassa em carbono; a fração não foi tirada do artigo) |
| Fogo de sub-bosque fica fora do inventário nacional | O inventário brasileiro não conta emissões de incêndio de sub-bosque | Barni et al. 2021 | TC |
| Fevereiro de 2024 | Brasil emitiu mais de 4,1 milhões de t de carbono por fogo, maior fevereiro desde 2003. Cerca de metade veio de Roraima (Copernicus CAMS) | NASA Earth Observatory 2024 | S |
| Território protegido | 62% de Roraima: 46% em terras indígenas e 14% em unidades de conservação | IPAM 2025 | TC |
| Lavrado em terra indígena | Cerca de 55% do lavrado está nas TIs Raposa Serra do Sol e São Marcos | Artigo sobre os lavrados, via buscador | B |
| Flora e fauna do lavrado | 576 espécies de plantas ou mais; 23 de anfíbios, 14 de lagartos, 34 de serpentes; dois lagartos exclusivos do lavrado | Vários, via buscador | B |

Argumento de "emissões evitadas" que os números sustentam: um hectare de **floresta** queimada compromete da ordem de 10 vezes ou mais o carbono de um hectare de **lavrado** queimado (40 contra 0,6 a 1,5 t C/ha), e o lavrado rebrota em um ou dois anos. O ganho do Propaga está em avisar quando o fogo do lavrado vai encostar na mata com a serrapilheira abaixo do limiar. Cuidado: as duas contas por hectare são nossas (**C**) e precisam de revisão antes de irem para a tela.

---

## 10. Lacunas

O que não achei e depende de dado de campo ou do autor do projeto.

1. **Grau de cura do lavrado ao longo da estação seca.** Nenhuma curva publicada para *Trachypogon* em Roraima. Com a função nova, a cura passa a mandar no resultado. Pergunta ao especialista: em que mês o lavrado está 50%, 80% e 100% seco? Muda entre campo limpo, campo sujo e campo úmido?
2. **Taxa de propagação medida no lavrado.** Não há queima experimental publicada em Roraima com taxa, chama e intensidade. Os dados brasileiros são do Piauí e do Maranhão. Pergunta: velocidade típica da cabeça com vento fraco, moderado e forte.
3. **Lavrado é "natural" ou "pastejado" no modelo de Cheney?** A carga medida (1,6 a 4,0 t/ha) é baixa e boa parte do lavrado tem gado. A escolha muda a taxa em cerca de 20%.
4. **Umidade da serrapilheira da mata.** O limiar de 23% e a equação existem, mas não há como obtê-la da previsão do tempo. Ray et al. ligam a secura ao déficit de vapor, à altura do dossel e aos dias sem chuva; não há fórmula pronta para Roraima. Hoje o valor entra à mão.
5. **Passagem do lavrado para a mata.** Não achei taxa nem limiar medido na borda. Falta saber o papel de buritizais, matas de galeria e ilhas de mata.
6. **Coeficientes originais da cura de Cheney (1,12; 59,2; 0,124).** Não confirmados em fonte aberta. Só importa se a função antiga for mantida.
7. **Fator de 0,5 e 0,3 para savana com árvores.** Vem do código do Spark, que cita Cheney e Sullivan (2008). O livro não foi lido, e a regra foi feita para o norte da Austrália.
8. **Acurácia do Painel do Fogo.** Não há estudo publicado de erro de perímetro ou de hora. A metodologia (raio de 400 m, 3 focos) só foi vista em trecho de buscador; o FAQ oficial deu erro 404. Confirmar com o Censipam.
9. **Área queimada de 2023/24 por classe (floresta × lavrado) em artigo revisado.** Só achei reportagens com dados do MapBiomas. Evento de 2003: nenhum número aberto.
10. **Ciclo diário.** Nenhum artigo dá a hora em que o fogo do lavrado acelera e "deita". O modelo de umidade responde a T e UR hora a hora, mas falta conferir com a experiência.
11. **Emissão por hectare de floresta em Roraima.** As tabelas por hectare de Barbosa e Fearnside (1999) não vieram na página aberta. O valor de 40 t C/ha é conta nossa.
12. **Biodiversidade e terras indígenas.** Os números estão só em trecho de buscador. Abrir o artigo dos lavrados antes de citar.

---

## 11. Referências

**Abertas e lidas (TC, R ou S)**

- Barbosa, R. I.; Fearnside, P. M. (1999). Incêndios na Amazônia brasileira: estimativa da emissão de gases do efeito estufa pela queima de diferentes ecossistemas de Roraima na passagem do evento "El Niño" (1997/98). *Acta Amazonica* 29(4): 513-534. Tradução atualizada dos autores: https://inct-servamb.inpa.gov.br/publ_livres/Preprints/Mss%20preprints/acta-engl1-with%20tables.htm
- Barbosa, R. I.; Fearnside, P. M. (2005a). Fire frequency and area burned in the Roraima savannas of Brazilian Amazonia. *Forest Ecology and Management* 204(2-3): 371-384. Pré-print: https://inct-servamb.inpa.gov.br/publ_livres/Preprints/2005/burnt%20area%20sav%20v_10-eng.htm
- Barbosa, R. I.; Fearnside, P. M. (2005b). Above-ground biomass and the fate of carbon after burning in the savannas of Roraima, Brazilian Amazonia. *Forest Ecology and Management* 216(1-3): 295-316. DOI 10.1016/j.foreco.2005.05.042. Pré-print: https://inct-servamb.inpa.gov.br/publ_livres/2005/Savanna%20Biomass%20engl.%20v.20-w%20tables%20&%20fig.pdf
- Barni, P. E.; Rego, A. C. M.; Silva, F. C. F.; Lopes, R. A. S.; Xaud, H. A. M.; Xaud, M. R.; Barbosa, R. I.; Fearnside, P. M. (2021). Logging Amazon forest increased the severity and spread of fires during the 2015-2016 El Niño. *Forest Ecology and Management* 500: 119652. https://www.alice.cnptia.embrapa.br/alice/bitstream/doc/1136752/1/Barnietal2021-ForestEcology.pdf (um dos autores é do CBMRR e da Defesa Civil estadual)
- Carvalho, J. A. et al. (2010). Understorey fire propagation and tree mortality on adjacent areas to an Amazonian deforestation fire. *International Journal of Wildland Fire* 19(6): 795-799. DOI 10.1071/WF08047 (resumo)
- Cruz, M. G.; Gould, J. S.; Kidnie, S.; Bessell, R.; Nichols, D.; Slijepcevic, A. (2015). Effects of curing on grassfires: II. Effect of grass senescence on the rate of fire spread. *International Journal of Wildland Fire* 24: 838-848. DOI 10.1071/WF14146 (resumo)
- CSIRO (2015). Kataburn: predicting downslope rate of fire spread. *CSIRO PyroPage* 1. https://research.csiro.au/pyropage/wp-content/uploads/sites/17/2016/03/CSIRO-PyroPage-Issue-1r2-Kataburn.pdf
- CSIRO (2015). Improving the prediction of rate of fire spread in partially cured grasslands. *CSIRO PyroPage* 6. https://research.csiro.au/pyropage/wp-content/uploads/sites/17/2016/03/CSIRO-PyroPage-Issue-6-Improved-grass-curing-function.pdf
- CSIRO (2018). Evaluation of grass dead fuel moisture content models. *CSIRO PyroPage* 19. https://research.csiro.au/pyropage/wp-content/uploads/sites/17/delightful-downloads/2018/07/CSIRO-PyroPage-Issue-19-Evaluating-grass-FMC-models.pdf
- CSIRO Spark, biblioteca de modelos: CSIRO Grassland Models. https://research.csiro.au/spark/resources/model-library/csiro-grassland-models
- CSIRO Spark, biblioteca de modelos: Slope effects. https://research.csiro.au/spark/resources/model-library/slope-effects
- Gomes, L.; Miranda, H. S.; Silvério, D. V.; Bustamante, M. M. C. (2019/2020). Effects and behaviour of experimental fires in grasslands, savannas, and forests of the Brazilian Cerrado. *Forest Ecology and Management*. https://ipam.org.br/bibliotecas/effects-and-behaviour-of-experimental-fires-in-grasslands-savannas-and-forests-of-the-brazilian-cerrado/ (resumo)
- Haley, J.; Farguell Caus, A.; Kochanski, A. K.; Schranz, S.; Mandel, J. (2018). Data likelihood of active fires satellite detection and applications to ignition estimation and data assimilation. *Advances in Forest Fire Research 2018*, p. 959-968. https://arxiv.org/abs/1808.03318 (resumo)
- IPAM (2025). Diagnóstico: gestão do fogo na Amazônia. Roraima. https://ipam.org.br/wp-content/uploads/2025/10/RR-RORAIMA-Gestao-do-Fogo-Amazonia_WSM_V3.pdf
- Juvanol, R. S.; Farias Junior, J. S.; Fiedler, N. C.; Barroso, P. A. (2024). Fire behavior modeling in herbaceous vegetation in the Brazilian Cerrado. *Floresta* 54: e-88052. DOI 10.5380/rf.v54.88052. https://revistas.ufpr.br/floresta/article/download/88052/52352/391328
- Mojica, J. E. P.; Bernini, H.; Faria, D. R. G.; Antunes, E. H.; Siqueira, L.; Silva, C. S.; Fontoura, S. C.; Rodovalho, F. (2024). Espacialização de ocorrências de fogo no Brasil dentro do contexto dos eventos detectados pelo Painel do Fogo. *RA'EGA* 60(1): 131-158. DOI 10.5380/raega.v60i0.94052 (versão em inglês: 10.5380/raega.v60i0.95566). https://revistas.ufpr.br/raega/article/view/94052
- Moura, L. C.; Fidelis, A.; Dias, P. A.; Ferreira, M. C.; Schmidt, I. B. (2026). Relative air humidity at the time of burning is a key predictor of fire behaviour in the Cerrado. *International Journal of Wildland Fire* 35(4): WF25243. DOI 10.1071/WF25243
- NASA Earth Observatory (2024). Amazon forest fires rage in Roraima. Texto de Adam Voiland, 2 de março de 2024. https://science.nasa.gov/earth/earth-observatory/amazon-forest-fires-rage-in-roraima-152511
- Portal Amazônia (2025). Roraima bate recorde histórico de focos de calor e área atingida pelo fogo cresce 66% em 2024. 28 de fevereiro de 2025. https://portalamazonia.com/meio-ambiente/roraima-recorde-focos-de-calor-2024/
- Ray, D.; Nepstad, D.; Moutinho, P. (2005). Micrometeorological and canopy controls of fire susceptibility in a forested Amazon landscape. *Ecological Applications* 15(5): 1664-1678. https://www.woodwellclimate.org/wp-content/uploads/2015/09/RayetalEcolAppl.05.pdf
- Rissi, M. N.; Baeza, M. J.; Gorgone-Barbosa, E.; Zupo, T.; Fidelis, A. (2017). Does season affect fire behaviour in the Cerrado? *International Journal of Wildland Fire* 26(5): 427-433. DOI 10.1071/WF14210 (resumo)
- Serviço Florestal do Canadá. Pacote cffdrs, função de razão comprimento/largura (LBcalc). https://rdrr.io/rforge/cffdrs/src/R/LBcalc.r. Cita Forestry Canada Fire Danger Group (1992), relatório ST-X-3, e Wotton, Alexander e Taylor (2009), relatório GLC-X-10.
- Shaddy, B. et al. (2025). Generative algorithms for wildfire progression reconstruction from multi-modal satellite active fire measurements and terrain height. arXiv:2506.10404 (resumo; pré-print)

**Citadas pelas fontes acima ou vistas só no buscador (B). Não abertas**

- Barni, P. E.; Pereira, V. B.; Manzi, A. O.; Barbosa, R. I. (2015). Deforestation and forest fires in Roraima and their relationship with phytoclimatic regions in the northern Brazilian Amazon. *Environmental Management*. DOI 10.1007/s00267-015-0447-7 (lista de autores a confirmar)
- Bernini, H. et al. (2023). Fire detection frequency performance based on geostationary and polar-orbiting satellites blending for firefighting dispatch. Anais do XX SBSR, Florianópolis.
- Censipam. FAQ do Painel do Fogo. https://panorama.sipam.gov.br/painel-do-fogo/docs/faq/pdf/FAQ-PaineldoFogo.pdf (erro 404 em 21/11/2026)
- Cheney, N. P.; Gould, J. S.; Catchpole, W. R. (1998). Prediction of fire spread in grasslands. *International Journal of Wildland Fire* 8(1): 1-13. DOI 10.1071/WF9980001 (pago)
- Cheney, N. P.; Gould, J. S.; Hutchings, P. T. (1989). Prediction of fire spread in grassland. Relatório técnico, CSIRO National Bushfire Research Unit.
- Cheney, P.; Sullivan, A. (2008). *Grassfires: fuel, weather and fire behaviour*. 2ª ed. CSIRO Publishing.
- Cochrane, M. A.; Schulze, M. D. (1999). Fire as a recurrent event in tropical forests of the eastern Amazon. *Biotropica* 31(1): 2-16.
- Cruz, M. G. et al. (2016). Evaluation of the predictive capacity of dead fuel moisture models for Eastern Australia grasslands. *International Journal of Wildland Fire* 25: 995-1001.
- Fonseca, M. G. et al. (2017). Climatic and anthropogenic drivers of northern Amazon fires during the 2015-2016 El Niño event. *Ecological Applications* 27(8): 2514-2527. DOI 10.1002/eap.1628
- McArthur, A. G. (1960). Fire danger rating tables for annual grasslands. Forestry and Timber Bureau, Canberra.
- McArthur, A. G. (1967). Fire behaviour in eucalypt forests. Forestry and Timber Bureau Leaflet 107.
- Noble, I. R.; Bary, G. A. V.; Gill, A. M. (1980). McArthur's fire-danger meters expressed as equations. *Australian Journal of Ecology* 5: 201-203.
- Sá, A. C. L. et al. (2017). Evaluating fire growth simulations using satellite active fire data. *Remote Sensing of Environment* 190: 302-317.
- Sullivan, A. L.; Sharples, J. J.; Matthews, S.; Plucinski, M. P. (2014). A downslope fire spread correction factor based on landscape-scale fire behaviour. *Environmental Modelling & Software* 62: 153-163.
- Xaud, H. A. M.; Martins, F. S. R. V.; Santos, J. R. (2013). Tropical forest degradation by mega-fires in the northern Brazilian Amazon. *Forest Ecology and Management*. DOI 10.1016/j.foreco.2012.11.036
