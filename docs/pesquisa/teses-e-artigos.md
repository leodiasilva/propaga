# Teses, dissertações e artigos: o que orienta o Propaga

> **Notas de trabalho.** O levantamento bibliográfico foi feito com assistência de IA: a primeira pessoa ("li", "abri") e as siglas de confirmação indicam o que o agente abriu e leu. O autor revisou as conclusões que entraram no produto, não cada fonte.

Pesquisa de 22/11/2026. Complementa [artigos-cientificos.md](artigos-cientificos.md), [sistemas-de-referencia.md](sistemas-de-referencia.md), [calibracao.md](calibracao.md), [satelites-de-fogo.md](satelites-de-fogo.md) e [barreiras.md](barreiras.md), e não repete o que está lá.

## Como ler

**Método.** Seis frentes de busca (BDTD, repositórios do INPA, INPE, UFMG, UFRR, Embrapa, SciELO, revistas internacionais), em português, inglês e espanhol. Quatro frentes foram interrompidas por limite de uso antes de fechar as fichas; o que ficou sem ficha foi reaberto ou foi para a lista de não conferidas. A pergunta 5 foi a mais atingida. Os PDFs abertos estão em `dados/brutos/bibliografia/`, fora do git.

**Estado do motor a que o texto se refere.** A pesquisa começou com a meia-vida de 4 h e o lavrado em ×0,28. Na noite de 22/11 a variante I mudou os ajustes para meia-vida de 1,2 h e lavrado em ×0,33 (commit `e5c9432`). O texto diz qual das duas meias-vidas está em conta; onde aparece ×0,28, o raciocínio vale igual para ×0,33. Os números de linha da seção 4 são os desse commit.

**Nível de leitura de cada fonte**

| Sigla | Significado |
|---|---|
| **TI** | Texto inteiro lido |
| **S** | Só as seções ditas na referência |
| **R** | Só o resumo |
| **✔** | Número relido por mim no texto da fonte, depois da busca |
| **conta nossa** | Aritmética feita aqui sobre números da fonte; não está escrita nela |

Regra mantida: fonte que não abriu não sustenta recomendação. Elas estão na [seção 6](#6-não-conferidas).

---

## Ano de El Niño forte: o que muda na leitura deste documento

Revisão de 22/11/2026, a pedido do autor: "estamos em um ano de El Niño forte… então cuidado com a literatura". Esta seção vale mais que as outras onde houver conflito.

**O estado do ENOS, em fonte oficial.** Boletim do Centro de Previsão Climática da NOAA de 12/11/2026 (acesso em 22/11/2026): alerta de El Niño em vigor; índice Niño-3.4 em +2,5 °C; El Niño "forte a muito forte" provável até janeiro a março de 2027, com mais de 79% de chance; cerca de 60% de chance de um evento que supere todos desde 1950. O boletim diz "forte a muito forte", um grau acima do que o autor afirmou. A estação seca de Roraima, de outubro a abril, cai inteira nesse período. INPE/CPTEC e INMET não foram abertos.

### Em que ano e em que seca cada número foi medido

| Número usado neste documento | Fonte | Quando e onde | Ano de El Niño? |
|---|---|---|---|
| Sub-bosque: 0,25, 0,33 e 0,52 m/min | Cochrane et al. 1999, tab. 1 | Dezembro de 1997, Tailândia (PA), incêndios acidentais | **Sim, 1997-98** |
| Sub-bosque: 0,13 a 0,26 m/min | Brando et al. 2014, tab. 1 | 2004, Tanguro (MT), queima experimental | Não: ano sem seca |
| Sub-bosque: 0,31 a 1,01 m/min (o "teto de campo") | idem | 2007, Tanguro: a menor chuva de 2000 a 2010 no Xingu | Seca forte; a fonte não a chama de El Niño |
| Mata de contato: 0,95 ± 0,46 km por dia | Fearnside et al. 2013, p. 107 | 2003, Roraima | **Sim, 2003** |
| Linha de fogo "entre 100 e 150 m/dia" | Cochrane 2000, p. 28 | Descrição geral, sem ano | Não diz |
| Clareira 6 dias, clareira média 15 dias, primária a 18% no 16º dia | Holdsworth e Uhl 1997, p. 720 | Paragominas (PA), estiagem curta de estação seca; ano da medida não identificado na leitura | **Não: seca comum.** O incêndio da parcela do mesmo estudo foi em 1992, ano de El Niño, depois de 21 dias sem chuva (métodos do artigo; Nepstad et al. 1999, p. 109) |
| Floresta intacta: menos de 5% suscetível depois de 16 dias | Cochrane 2000, p. 29 | Tailândia (PA), estação seca | Não diz; condição de seca comum |
| Floresta primária sem exploração queimou | Peres 1999 | Novembro e dezembro de 1997, Arapiuns (PA), depois de 110 dias ou mais sem chuva | **Sim, 1997-98** |
| Fogo de sub-bosque apaga à noite | Brando et al. 2014, p. 6349 | 2004 a 2010, anos sem seca. Em 2007 não apagou | Não: anos normais |
| Atividade de 6 a 7 h por dia; pico e largura do ciclo diurno | Santos et al. 2021; Giglio 2006; Andela et al. 2015 | Médias de vários anos (2001 a 2013; 1998 a 2005; 2010 a 2012) | Mistura de anos; nenhuma separa El Niño |
| Fogo de savana dura 4,6 dias | Andela et al. 2019, tab. 2 | Média global de 2003 a 2016 | Mistura de anos |
| Lavrado: 3,2 t/ha, 84% morta | Costa et al. 2010, tab. 1 | Junho a agosto de 2009, Boa Vista, começo das chuvas | A fonte não classifica |
| Lavrado: rebrota em 65 dias | Costa et al. 2012 | Dezembro de 2009 a fevereiro de 2010, Boa Vista, com 48,6 mm de chuva | A fonte não classifica |
| Campo sujo: 56% a 81% morto; 4 a 10 m/min | Rodrigues et al. 2021 | Julho de 2017, Serra do Tombador | A fonte não classifica |
| Emissão imediata: 7,7 a 8,2 t C/ha | Fearnside et al. 2013, p. 107 | 2003, Roraima | **Sim, 2003** |
| Emissão: cerca de 10 t C/ha; 126 t de CO2/ha em 30 anos | Withey et al. 2018; Silva et al. 2020 | Santarém (PA), 2015-16, e parcelas queimadas em vários anos | **Sim, 2015-16**, a imediata |
| Limiar de 4 dias sem chuva do motor | `calibracao.md` | Roraima, 08/2023 a 03/2026 | Inclui a seca de 2023-24, que Barni et al. (2025) tratam como El Niño |

Leitura: as taxas de fogo de sub-bosque já vêm, quase todas, de anos de El Niño ou de seca forte. O que vem de ano normal são os limiares de secagem, o fogo que dorme à noite e as horas de queima por dia. São justamente os que não valem agora.

### O que muda em El Niño forte

| Achado | Número ou regra | Fonte e onde | Leitura |
|---|---|---|---|
| **A floresta primária passa a queimar** | Em Paragominas, na seca de 1992, agravada pelo El Niño, a água do solo se esgotou até 8 m de profundidade, as árvores perderam folhas e a serrapilheira secou. O que manda é o déficit acumulado, não os dias desde a última chuva | Nepstad et al. 1999, p. 46 (fig. 6) | S ✔ |
| Quase todo o fogo florestal é de ano de El Niño | 90% da floresta queimada no leste do Pará queimou em anos de El Niño (1983, 1992 e 1997) | Cochrane et al. 1999, p. 1834 e notas da tab. 2 | TI ✔ |
| Na floresta densa, o fogo acompanha o ENOS | A maior parte da variação entre anos está ligada às secas de El Niño | Alencar et al. 2015, resumo | S ✔ |
| Mata sem exploração nem fogo anterior queimou | Arapiuns, 1997: pelo menos 400 km² de sub-bosque, depois de 110 dias ou mais sem chuva, em floresta antes tida como imune. A exploração madeireira não é condição necessária em ano de El Niño | Peres 1999 | TI ✔ |
| **Roraima, 1998** | De setembro de 1997 a março de 1998 choveu 30,6 mm em Boa Vista, 8,7% da média. Queimaram de 11.394 a 13.928 km² de floresta primária: de 2,5% a 3,1% da densa e de 17,5% a 21,4% da não densa. Combustível abaixo de 10% e umidade relativa abaixo de 60% | Barbosa e Fearnside 2000, p. 35 a 37; Fearnside et al. 2013, p. 106 | S ✔ |
| De onde veio o fogo de 1998 | A maioria dos incêndios florestais partiu das áreas de colonização do centro-oeste do estado; uma parcela pequena veio de queimadas nas savanas, pelas áreas de contato | Barbosa e Fearnside 2000, p. 35 a 37 | S ✔ |
| Dentro da mata, em anos de El Niño | Umidade relativa de 35% a 45% e 34 a 39 °C no sub-bosque da floresta primária, em 1998 e 2003, contra 66% a 70% da média histórica de Boa Vista | Fearnside et al. 2013, p. 106 | S ✔ |
| **Duração** | O incêndio de 1998 "só mudou com a chegada das chuvas", em 31/03/1998. Em janeiro de 2016, focos em floresta por mais de 15 dias | Barbosa e Fearnside 2000, p. 35 a 37; Xaud e Xaud 2016 | S ✔; TI |
| O fogo não dorme | Na seca de 2007 os fogos experimentais não se apagaram à noite. No Arapiuns, enfraqueciam à noite sem apagar. A seca, e não a amplitude entre dia e noite, é o que sustenta a queima noturna | Brando et al. 2014, p. 6349; Peres 1999; Luo et al. 2023 | S ✔; TI; S |
| **Reignição** | As árvores atingidas começam a soltar folhas em 2 dias; troncos em brasa reacendem a serrapilheira nova, e a mesma mata queima mais de uma vez na mesma estação | Cochrane et al. 1999, nota 14 | TI |
| Requeima entre eventos | De 25% a 30% da floresta queimada em 1998 queimou de novo em 2003 | Fearnside et al. 2013, p. 107 | S ✔ |
| O fogo chega aonde nunca chegou | Em 2015-16, cerca de 2.000 km² de incêndio florestal no sul de Roraima, a parte mais úmida do estado, onde não havia registro de fogo de sub-bosque | Barni et al. 2025, p. 3 | S ✔ |
| Lavrado | Em 1997-98 queimaram 53% das savanas, contra 36% num ano normal | Barbosa e Fearnside 2005a (já lido em `artigos-cientificos.md`) | |
| Nos nossos próprios casos | O pior caso cobre menos no treino (80%) que no teste (88%), e a explicação registrada é a seca do começo de 2024, "com fogo mais rápido que o típico" | `calibracao.md:109` | |

### O que a literatura de ano normal diz e não vale agora

- **"A floresta primária não cruza o limiar em 16 dias."** É medida de estiagem curta em seca comum. Em El Niño forte a primária queima, e o que conta é o déficit de meses.
- **"O fogo de sub-bosque apaga à noite."** Vale para ano sem seca. Em seca forte ele atravessa a noite e dura semanas, até a chuva.
- **"Menos de 5% da floresta intacta fica suscetível."** Em Roraima, em 1998, queimou de 2,5% a 3,1% de toda a floresta densa do estado e um quinto da não densa.
- **"A linha de fogo avança 100 a 150 m por dia."** Em Roraima, em 2003, mediu-se perto de 1 km por dia.
- **"A mata úmida barra o fogo depois de uma chuva."** Com a água do solo esgotada, uma chuva isolada não devolve a barreira. A contagem de dias sem chuva do motor volta a zero com 3 mm.
- **Horas de queima por dia e ciclo diurno estreito.** São médias de muitos anos. Nenhuma fonte aberta os mede em ano de El Niño, e a barreira noturna enfraquece com a seca.
- **Rebrota verde em dois meses no lavrado.** Foi medida com 48,6 mm de chuva na seca. Com a chuva de um El Niño forte pode não acontecer; a cura fixa de 95% fica do lado seguro.

O que continua valendo: a floresta densa queima menos que a aberta e a de transição mesmo em El Niño (em 1998, cerca de sete vezes menos); o fogo entra pela borda e pelas áreas abertas; mata já queimada queima de novo com mais facilidade.

### O que isso muda nas recomendações

- **A3 e A4 foram reescritas** (seção 3): nenhum teto ou limiar de ano normal limita o pior caso, e nenhum texto de tela diz que a floresta primária não queima.
- **Duas recomendações novas, A8 e A9:** critério de seca acumulada para a mata e medida do acerto só nos casos da seca de 2023-24.
- **A meia-vida (A2 e A5) pesa mais.** Um provável que para em cerca de 5 h é o oposto do que os anos de El Niño mostram na mata. Na tela, o pior caso precisa ser lido como o cenário de referência deste ano.
- **C2 (mata em classes) continua válida como ordem de suscetibilidade,** e não como barreira: os limiares de dias que ela traz são de ano normal.

---

## 1. Resumo: o que muda no nosso trabalho

1. **A meia-vida não tem precedente publicado, e a de 1,2 h fica abaixo do que a literatura mede.** Nenhum sistema aberto nesta pesquisa reduz a taxa com as horas decorridas. Eles limitam as horas de queima por dia, os dias em que o fogo anda, ou apagam a célula pela umidade. A meia-vida de 4 h, que valia quando a pesquisa começou, equivale a 5 h de fogo em plena velocidade em 12 h, dentro das 4 a 7 h de queima por dia da literatura. A de 1,2 h, adotada na noite de 22/11 (variante I), equivale a 1,7 h: depois de umas 5 h o cenário provável praticamente para, e as curvas de 6 e de 12 h ficam quase iguais (contas nossas). Em qualquer das duas, o defeito é a referência: conta do início da simulação, e não da hora do relógio, e nunca religa no dia seguinte.
2. **O avanço observado nos nossos pares pode ser, em boa parte, erro de posição do satélite.** O perímetro derivado do VIIRS tem incerteza de cerca de 500 m, e a taxa calculada só por satélite fica abaixo da real quando o intervalo é longo. Na nossa linha de base, o avanço observado é quase o mesmo nos pares de até 2 h e nos de 8 a 13 h, em todas as classes: algumas centenas de metros. É a assinatura de um piso de medida. Uma meia-vida de 1,2 h é exatamente o ajuste que um piso produz: avanço fixo, qualquer que seja o intervalo. Se o teste da [recomendação A1](#antes-de-2411) confirmar, o multiplicador ×12 da mata, a meia-vida curta e parte do acerto "dentro do dobro" estão medindo ruído.
3. **Na mata, a literatura de ano normal e a de El Niño dizem coisas diferentes, e este é um ano de El Niño forte.** Em seca comum, o limiar de 4 dias sem chuva só vale para borda, clareira e mata explorada ou já queimada; a floresta primária fechada não cruzou o limiar em 16 dias. Em El Niño, a primária queima: mais de 11 mil km² em Roraima em 1998. As medidas de campo de fogo de sub-bosque, quase todas de anos de El Niño ou de seca forte, vão de 0,13 a 1,0 m/min, e em Roraima a frente fez 0,95 ± 0,46 km por dia em 2003, por semanas. O pior caso do motor anda mais que isso; o provável, com a meia-vida curta, anda menos e para.
4. **Quase todo o fogo florestal fica perto da borda.** 97% da área a até 1 ou 2 km de áreas abertas. A distância da borda é a variável que falta na classe "floresta".
5. **Não existe taxa de propagação medida em campo no lavrado de Roraima.** A calibração por satélite é a única evidência local. O que há de novo é carga e fração morta: 3,2 t/ha, 84% morta, numa pastagem nativa sem queima. Essa carga fica perto do mínimo que sustenta fogo em savanas africanas (2 a 2,4 t/ha), o que dá base física ao multiplicador baixo do lavrado.
6. **A nossa métrica é mais larga que a da literatura.** "Entre a metade e o dobro" equivale a erro de −50% a +100%. O padrão proposto para pesquisa é ±35%, e em incêndios reais os modelos erram de 33% a 59% em média. Vale publicar também o erro percentual médio e o viés.
7. **O fogo de sub-bosque dorme à noite em ano normal e não dorme em seca forte.** Neste ano vale a segunda metade da frase: o pior caso sem enfraquecimento é o cenário de referência para a mata, e o provável da mata não deveria levar a meia-vida.
8. **Quem já fez isto no Brasil filtrou o combate.** O FISC-Cerrado validou só com incêndios não combatidos. O nosso cenário provável é o fogo como aconteceu, com combate; dois documentos do projeto ainda dizem coisas diferentes sobre isso. E em incêndios reais de capim o modelo de Cheney errou para menos na frente: o ×0,28 vem do que o satélite mede, não de o modelo ser rápido demais.
9. **Barreira se decide por largura contra chama.** A regra publicada é o aceiro ter de 1 a 1,5 vez o comprimento da chama, e a equação de probabilidade existe (Wilson 1988), mas os coeficientes são pagos. Em savana tropical, nenhuma barreira estreita segura mais da metade dos fogos no fim da seca. O pior caso sem barreiras está certo.
10. **O painel de impacto pode ganhar a mata:** cerca de 8 t de carbono por hectare na hora, medidas em Roraima, e 126 t de CO2 por hectare em 30 anos. E o carbono do lavrado, que a ficha mostra como liberado, volta com a rebrota.
11. **Não achamos avaliação independente de simulador em uso por brigadas no Brasil.** O que funcionou no FISC-Cerrado foi treino no parque e interface mudada pela conversa. Lá fora, quem decide pede resposta rápida, pior caso e alguém em quem confie.

---

## 2. As perguntas

### Pergunta 1: persistência do fogo

**O que a literatura diz**

| Achado | Número ou regra | Fonte e onde | Leitura |
|---|---|---|---|
| Como os simuladores limitam o fogo | Entradas "horas de queima por dia" (4 no cenário-base do tutorial, 6 no estendido) e "dias de propagação". São valores de tutorial, não calibrados | BurnP3+ (documentação) | TI |
| Dias em que o fogo anda | No Alasca, de 20% a 40% dos dias da estação são de crescimento. No FSPro padrão, 87% dos dias ficavam "receptivos"; os autores baixam para cerca de 40% | Ziel et al. 2015, p. 2 e fig. 12 | S |
| FISC-Cerrado | Cada rodada projeta 8 h; a célula apaga por sorteio, conforme a umidade da vegetação, que varia por hora | Oliveira et al. 2023, p. 2 e 7 | TI ✔ |
| Ciclo diurno em savana (África, a cada hora) | Curva em sino com pico às 13,1 h e desvio-padrão de 1,09 h. Potência no pico de 1.711 MW; à noite, 39 MW (2%) | Andela et al. 2015, tab. 1, p. 8839 | S ✔ |
| Idem, floresta tropical e savana lenhosa | Desvio-padrão de 0,85 h e 0,94 h | idem | S ✔ |
| Cuidado com a "noite zerada" | Parte da queda noturna é o limite de detecção do sensor (cerca de 40 MW): fogo fraco some sem ter parado | idem, p. 8837 | S |
| Ciclo diurno no Brasil (7 anos de satélite de órbita inclinada) | Floresta úmida: pico às 13,6 h, metade central das detecções em 1,9 h. Frente de desmatamento: 15,6 h e 4,4 h. Lavoura e savana do leste: 18,4 h e 5,2 h | Giglio 2006 (tese), tab. 5.2, p. 151 | S ✔ |
| Menos árvore, janela mais larga | Correlação de 0,81 entre a largura da janela e a cobertura arbórea | idem, fig. 5.6 | S ✔ |
| Duração da atividade por dia, América do Sul (GOES, 2001 a 2013) | 61% das queimadas duram de 6 a 7 h; 17%, de 7 a 8 h; 12%, menos de 5 h. Savana: 6,3 h. Floresta densa na Amazônia: 6 h. É teto: pixel de 4 km, e intervalo de até 4 h sem detecção conta como a mesma queima | Santos et al. 2021, p. 7 e 8 | S ✔ |
| Fogo de vários dias é a regra | Savana: duração média de 4,6 dias e avanço de 0,9 km por dia (3,4 km por dia ponderando pela área). Norte da América do Sul: 5,1 dias e 0,8 km por dia. A velocidade do produto não foi validada | Andela et al. 2019, tab. 1 e 2, p. 539, 540 e 543 | S |
| Amazônia, 2019 | Fogos de mais de um dia somam 81% da área queimada. Fogo pequeno de limpeza: até 5 detecções e 1 dia | Andela et al. 2022 | TI |
| Sub-bosque à noite | Os fogos experimentais se apagaram sozinhos à noite em todos os anos sem seca, e não se apagaram em 2007. Naquele ano: serrapilheira com 9% a 13% de umidade e déficit de pressão de vapor de 3,2 a 4,0 kPa no sub-bosque, contra 2,6 a 2,7 kPa nos outros anos | Brando et al. 2014, p. 6349 | S ✔ |
| Mecanismo | Troncos e galhos grossos seguram a brasa nas horas úmidas e reacendem a serrapilheira | Cochrane 2003, quadro 3 | S |
| Gatilho de "noite seca" | Umidade relativa noturna abaixo de 60% (média de 8 dias) deixa o fogo de sub-bosque seguir por vários dias | Morton et al. 2013, fig. 3c | S |
| Queima a noite inteira é rara | Em 20% dos incêndios com mais de 1.000 ha (EUA e Canadá), e em 2,2% das noites deles. Metade ocorreu até 2 dias depois da ignição | Luo et al. 2023 (pré-publicação) | S |
| A lacuna tropical é reconhecida | O comentário da Nature diz que falta estudar o tema em savanas e campos tropicais | Balch e Mahood 2024, p. 274 | TI |
| Capim: quando não propaga | No modelo de Cheney, o efeito da umidade chega a zero em 20% (vento até 10 km/h) ou 24% (vento maior) | CSIRO Spark; conta nossa sobre os coeficientes | S |
| Carga mínima em savana africana | Abaixo de 2,4 t/ha de capim o fogo não se sustenta; o manejo local usa 2 t/ha. A umidade do combustível prediz melhor que o déficit de pressão de vapor | Cardoso et al. 2022, p. 2 e fig. 3 | S |

**Leitura para o motor**

- **A meia-vida em horas equivalentes de fogo em plena velocidade** (conta nossa: integral de 2^(−t/meia-vida)):

  | Meia-vida | Em 3 h | Em 6 h | Em 12 h | Em 24 h | De 6 para 12 h |
  |---|---|---|---|---|---|
  | 4 h (até 22/11) | 2,3 h | 3,7 h | 5,0 h | 5,7 h | +35% |
  | 1,2 h (variante I, no commit `e5c9432`) | 1,4 h | 1,7 h | 1,7 h | 1,7 h | +3% |

  A de 4 h fica dentro da janela diária publicada. A de 1,2 h fica abaixo dela e abaixo das 3,5 h, em mediana, até a última detecção do GOES nos fogos que pararam (`satelites-de-fogo.md`). Com ela, a curva de 12 h do provável é quase a de 6 h. E, nas duas, de 12 para 24 h não há avanço, enquanto um fogo com horas de queima por dia dobra.
- **O exagero de 2,9 vezes de 6 a 12 h, medido antes da meia-vida curta, é do tamanho esperado** se o fogo anda de 4 a 6 h em cada 12 e a projeção corre o tempo todo. Também é o esperado se o avanço observado tiver um piso de medida (pergunta 4). As duas leituras pedem remédios diferentes, e a meia-vida de 1,2 h serve a qualquer uma: por isso o acerto de 59% nos pares longos não diz qual delas vale.
- **O motor já tem a parada do capim por umidade** (`fatorUmidadeCapim` usa o trecho linear acima de 12%). Com a umidade de McArthur, uma noite de 24 °C e 85% dá 16,4% e fator de 0,12, contra 0,42 numa tarde de 34 °C e 40% (contas nossas). Só pela umidade, a noite já anda de 30% a 40% da tarde, antes de contar a queda do vento.
- **O déficit de pressão de vapor acrescenta pouco depois da umidade** (Cardoso et al. 2022), o que concorda com o nosso teste que não o adotou.

**Lacuna que sobra**

- Ciclo diurno medido por satélite geoestacionário no lavrado ou em savana do norte da América do Sul: não encontrado. O que o projeto mediu no GOES (`ATIVIDADE_POR_HORA`) parece ser o único dado.
- Limiar noturno de déficit de pressão de vapor por tipo de vegetação (Balch et al. 2022): só o resumo abriu; os valores não entram aqui.
- Fração de fogos de savana tropical que atravessam a noite: sem número.
- Horas de queima por classe de perigo no FSPro e a definição de "dia de propagação" de Podur e Wotton (2011): os originais não abriram.

### Pergunta 2: fogo no lavrado de Roraima e em savanas amazônicas

**O que a literatura diz**

| Achado | Número ou regra | Fonte e onde | Leitura |
|---|---|---|---|
| Taxa de propagação medida em campo no lavrado | **Não existe em fonte aberta.** Nem em Roraima, nem no Rupununi | busca desta pesquisa | |
| Carga e fração morta no lavrado | Pastagem nativa de *Trachypogon plumosus* em Boa Vista, sem queima nem roçada, junho a agosto de 2009: 3.238 kg/ha de matéria seca, 2.732 kg/ha morta (84%). O verde foi de 256 kg/ha aos 21 dias para 795 kg/ha aos 63 dias das chuvas | Costa et al. 2010, tab. 1, p. 43 | S ✔ |
| Rebrota depois da queima | *Trachypogon vestitus* queimado em novembro rebrota em plena seca (48,6 mm de chuva de dezembro a fevereiro) e chega ao rendimento máximo estimado aos 65 dias. Valores absolutos só em figura | Costa et al. 2012, p. 42 a 44 | S |
| Reposição do capim no Cerrado | Gramíneas de 0,20 para 0,03 kg/m² depois do fogo; voltam ao valor inicial em cerca de 15 meses. É simulação ajustada a queimas experimentais, não medida | Gomes et al. 2020, p. 5 | S |
| Queimas em campo sujo do Cerrado (Serra do Tombador, julho de 2017, 8 parcelas de 30 × 30 m, a favor do vento) | Taxa de 4,1 a 10 m/min; vento de 1,0 a 2,8 m/s (altura não informada); carga de 2,3 a 6,7 t/ha; chama de 0,9 a 2,9 m; intensidade de 174 a 1.391 kW/m; consumo de 69% a 98% | Rodrigues et al. 2021 (planilha de dados) | TI dos dados; artigo não lido |
| Idem, fração morta | 56% a 81% do combustível estava morto no meio da seca | idem; conta nossa sobre as colunas | |
| Cerrado típico com ar muito seco e quase sem vento (Tocantins, outubro, 14 parcelas de 10 × 20 m) | 1,83 ± 0,43 m/min, com vento de 0,40 m/s, umidade relativa de 15,7% e 41,6 °C; carga de 7,5 t/ha; chama de 0,5 m | Melo Júnior et al. 2026, tab. 1 | S |
| Gran Sabana (Venezuela) | Onze anos de queimas experimentais. O que abriu é qualitativo: o fogo varia mais dentro do dia (tempo, carga fina, vento) do que ao longo da seca | Mistry et al. 2019, p. 173 e 176, citando Bilbao et al. | TI |
| Queima tradicional no Rupununi | Feita contra o vento e nas primeiras horas da manhã, com o material ainda úmido, em mosaico | Bilbao et al. 2019, p. 11 | S |
| Hora de pico em Roraima | O monitoramento estadual trata 11 a 15 h como horário de pico das queimadas | Fearnside et al. 2013, p. 106 | S ✔ |
| Ilhas de mata no lavrado | Cobrem cerca de 30% do lavrado. A borda queima em qualquer evento; em ano seco, o fragmento inteiro | Silva et al. 2022, p. 14, citando outros | S |
| Onde o fogo entra na mata | As florestas de contato com a savana concentram 39,8% dos focos em floresta (574 por ano, 1999 a 2010) | Fearnside et al. 2013, p. 105 | S |
| Mata na frente do fogo, em Roraima | Combustível fino abaixo de 8% na frente de fogo; 8% a 12% em floresta já queimada, explorada ou de serra; acima de 12% em floresta primária sem fogo recente. Medido de 1999 a 2003, no pico da seca, entre 11 e 15 h | idem, p. 106 | S ✔ |

**Leitura para o motor**

- **As parcelas confirmam a ordem de grandeza do motor calibrado, e não a do Cheney puro:** 4 a 10 m/min com vento de 1 a 2,8 m/s junto ao solo. Ressalva obrigatória: parcela de 20 a 30 m não chega à velocidade de regime; serve de piso.
- **A carga do lavrado fica perto do mínimo que sustenta fogo.** 3,2 t/ha aqui (e 1,6 a 4,0 t/ha em Barbosa e Fearnside 2005b, já lido) contra o mínimo de 2 a 2,4 t/ha das savanas africanas (Cardoso et al. 2022). Fogo em capim perto do limite avança em manchas e falha. É uma explicação física para o ×0,28, ao lado do combate e do viés da observação. É inferência nossa, não está em fonte.
- **A cura fixa de 95% é alta para boa parte da estação.** 84% morto numa pastagem sem queima; 56% a 81% em campo sujo no meio da seca; verde por dois meses onde queimou. Na função de cura que o motor usa, 80% dá fator de 0,46 e 95% dá 0,92 (conta nossa). O multiplicador calibrado absorve isso hoje.
- **O piso de 8% da serrapilheira coincide com o medido na frente de fogo em Roraima.**

**Lacuna que sobra**

- Taxa, chama e intensidade medidas no lavrado: nada. A tese de R. I. Barbosa (INPA, 2001) não está em repositório aberto.
- Os números das queimas da Gran Sabana (Bilbao e colegas) estão em fontes fechadas.
- Altura do vento em todas as queimas brasileiras abertas; curva mensal da fração morta do capim no lavrado; meses até repor a carga; buritizal e mata de galeria como barreira.
- Dissertação da UFRR sobre comportamento do fogo no lavrado: a busca não achou nenhuma.

### Pergunta 3: fogo de sub-bosque na floresta amazônica

**O que a literatura diz**

| Achado | Número ou regra | Fonte e onde | Leitura |
|---|---|---|---|
| Única medida direta em incêndio real (Tailândia, PA, dezembro de 1997, 44 pontos) | Primeira queima: 0,25 m/min, chama de 0,13 a 0,46 m, 4 a 55 kW/m. Segunda queima: 0,33 m/min. Terceira ou mais: 0,52 m/min, 94 a 728 kW/m | Cochrane et al. 1999, tab. 1 | TI ✔ |
| Queimas experimentais em floresta de transição (Tanguro, MT) | 2004, ano normal: 0,13 a 0,26 m/min. 2007, seca: 0,31 a 1,01 m/min, com o máximo na borda | Brando et al. 2014, tab. 1 | S (conferir as linhas da tabela no PDF) |
| Avanço por dia | "Em geral, a linha de fogo avança apenas entre 100 e 150 m/dia", e arde por dias, semanas ou meses | Cochrane 2000, Ciência Hoje, p. 28 | S ✔ |
| Idem | 100 a 400 m por dia, citando outros | Andela et al. 2022, métodos | TI |
| **Roraima, 2003, floresta de contato** | **0,95 ± 0,46 km por dia.** O texto não descreve o método da medida | Fearnside et al. 2013, p. 107 | S ✔ |
| Descrição geral | O fogo rasteiro "se arrasta" a 10 a 30 m por hora | Nepstad et al. 1999, p. 107 | S |
| Limiar de umidade usado em Paragominas | 12% na vareta de 10 h, tomado de Uhl e Kauffman (1990). Não é a serrapilheira de Ray et al. (23%): são materiais diferentes | Holdsworth e Uhl 1997, p. 717 e 718 | S ✔ |
| **Dias sem chuva até o limiar** | Clareira grande de exploração: 6 dias. Clareira média: 15 dias. Trecho sombreado da floresta explorada: 15% no 16º dia. **Floresta primária: 18% no 16º dia, sem cruzar o limiar** | idem, p. 713 e 720 | S ✔ |
| Floresta explorada e pasto | Explorada: 5 a 6 dias. Pasto: 1 dia (citando Uhl e Kauffman 1990) | idem, p. 713; Nepstad et al. 1999, p. 53 a 55 | S ✔ |
| Floresta já queimada | Na intacta, menos de 5% da área fica suscetível depois de 16 dias sem chuva. Um ano depois de queimar, metade | Cochrane 2000, Ciência Hoje, p. 29 | S ✔ |
| Floresta primária sem exploração também queima | No Arapiuns (PA), depois de pelo menos 110 dias sem chuva; o fogo enfraquecia à noite sem apagar | Peres 1999 | TI |
| Borda | 97% da incidência e da área de fogo florestal a 1 a 2 km de clareiras. Alcance máximo em 24 anos: 5 km na floresta densa e 8 km na de transição | Alencar 2010 (tese), cap. 4, fig. 4-4 | S |
| Idem | Fogo a mais de 2 km da borda é 16% da atividade anual | Morton et al. 2013 | S |
| Intensidade na borda | De 1,5 a 2,6 vezes a do interior, na faixa de 0 a 100 m | Brando et al. 2014, tab. 1 | S |
| Segunda queima | Chance de queimar 1,7, 2,1 e 3,0 vezes a da intacta depois de uma, duas e três queimas (22,7%, 39,2%, 47,8% e 68,8% da área em 1997) | Cochrane et al. 1999, tab. 1 | TI |
| Contraponto | Com queima anual, a terceira teve chama mais baixa e metade da área queimada, por falta de combustível fino | Balch et al. 2008 | R ✔ |
| Tipo de floresta | Floresta aberta e de transição queimaram com o dobro da frequência da densa. Em 24 anos queimou 15% da densa, 44% da aberta e 46% da de transição | Alencar et al. 2015, tab. 2 | S |
| Roraima, 1998 | Queimaram de 2,5% a 3,1% da floresta densa e de 17,5% a 21,4% da não densa. O combustível estava abaixo de 10% e a umidade relativa abaixo de 60%. O calor aumentava em clareiras e trechos com muita palmeira | Barbosa e Fearnside 2000, Ciência Hoje, p. 35 a 37 | S ✔ |
| Roraima, fogo repetido | No Apiaú, a mesma mata queimou em 1998, 2003 e 2007 | Xaud 2013 (tese) | R |
| Roraima, 2016 | Focos em floresta persistindo por mais de 15 dias | Xaud e Xaud 2016 | TI |
| Roraima, 2015 a 2021 | 2.441 km² de cicatrizes em floresta no sul do estado | Citó et al., capítulo de livro do PRONAT | S ✔ |
| Roraima, 2015/16 | Distância a estradas e El Niño foram as variáveis mais fortes | Fonseca et al. 2017 | R ✔ |
| Modelos de sub-bosque na Amazônia | FISC original: probabilidade mensal em célula de 320 m, pelo déficit de pressão de vapor no sub-bosque. Versão recente: diária, 500 m. **Nenhum calcula hora de chegada em horas** | Silvestrini 2008 (dissertação), cap. 3; Brando et al. 2020 | S |
| Cadeia de equações publicada | Déficit de vapor do sub-bosque → umidade da serrapilheira (`80·e^(−0,9·DPV)`) → taxa (a curva de Ray et al. 2005) → intensidade. Duas equações saíram com erro tipográfico no artigo | De Faria et al. 2017, eq. 2 a 5 | S |

**Leitura para o motor**

- **"Cerca de 4 dias sem chuva" não vale para todas as matas em seca comum,** e vale menos ainda como garantia em El Niño. Em seca comum, serve para clareira, borda e mata explorada (5 a 6 dias); a primária fechada não cruzou o limiar em 16 dias. Em El Niño forte ela queima, por déficit de meses (ver a seção de El Niño). Para a tela, o limiar único de 4 dias erra para o lado seguro e deve ficar. O limiar que tiramos dos incêndios de Roraima (`calibracao.md`) é o do que o satélite vê queimar "na floresta", que é justamente borda e mata degradada.
- **A taxa de base de 0,2 a 0,5 m/min está certa. O ×12 não é sub-bosque.** De 2,4 a 6 m/min é de 2 a 46 vezes as medidas de campo (0,13 a 1,01 m/min). Em 12 h, o provável leva a mata de 0,25 a 0,6 km com a meia-vida de 1,2 h (era de 0,7 a 1,8 km com a de 4 h); o pior caso (×2, sem meia-vida), de 3,5 a 8,6 km (contas nossas). Em Roraima se mediu cerca de 1 km por dia.
- **A distância da borda é a variável que falta,** como ordem de suscetibilidade. Em ano normal, quase todo o fogo fica a até 2 km da borda; em 24 anos chegou a 5 e 8 km, e em 2015-16 a uma região de Roraima sem registro anterior. Não usar a distância como barreira no pior caso.
- **Histórico de queima na mata tem sinal oposto ao do capim:** queimou há poucos anos, queima mais. O nosso teste de "tempo desde a última queima" foi feito no capim.

**Lacuna que sobra**

- Nenhuma taxa, altura de chama ou umidade de serrapilheira medida com método descrito em incêndio florestal de Roraima.
- Nada medido em campinarana, floresta estacional ou floresta com palmeiras.
- Gradiente de umidade com a distância da borda: sem número nas fontes abertas.
- Uhl e Kauffman (1990), a origem dos dias sem chuva, não abriu; os números vêm de quem cita.
- Incêndios florestais de Roraima em 2019 e 2024: nenhuma fonte revisada por pares.

### Pergunta 4: validação de modelos de propagação com satélite

**O que a literatura diz**

| Achado | Número ou regra | Fonte e onde | Leitura |
|---|---|---|---|
| Erro típico de modelos de taxa de propagação | 49 estudos, 1.278 pares de observado e previsto: erro percentual médio absoluto de 20% a 310%; mais da metade dos estudos entre 51% e 75%; só em incêndios reais, de 33% a 59% | Cruz e Alexander 2014, p. 469 e 470 | TI ✔ |
| Sentido do erro | O modelo previu menos que o observado em 818 dos 1.278 pares (64%) | idem, p. 471 | TI ✔ |
| Padrão proposto | ±35% como padrão "razoável e conservador" para pesquisa; na operação o intervalo é maior | idem, p. 474 | TI ✔ |
| Medidas de forma e de dinâmica | Sørensen, Jaccard e kappa medem só o contorno final. As que integram a hora de chegada exigem a duração real e punem muito o exagero. Nenhum número sozinho representa o desempenho | Filippi et al. 2014, p. 3077, 3081 e 3082 | S |
| **Erro de posição do perímetro VIIRS** | **Cerca de ±500 m (um desvio-padrão)** em qualquer ponto do perímetro. O pixel médio ao longo da faixa tem cerca de 470 m | Chen et al. 2022, p. 12 | S ✔ |
| Tamanho do pixel | 375 m no nadir; 795 × 784 m no ângulo máximo de visada | Schroeder et al. 2014, p. 86 | S ✔ |
| Capim | Fogo rápido em capim pode passar sem detecção entre passagens: a carga baixa encurta a fase de chama | Chen et al. 2022, p. 12 | S |
| **Taxa só de satélite fica baixa** | Em Portugal, o pico da distribuição de taxa é de 200, 500 e 800 m/h para reconstruções de confiança baixa (só satélite), moderada e alta. Os autores dizem que a taxa "pode estar subestimada" | Benali et al. 2023, p. 3801 e 3805 | S ✔ |
| Onde a hora é mais incerta | Entre o anoitecer e a passagem do VIIRS, e entre ela e o amanhecer | idem, p. 3807 | S |
| Hora de chegada como intervalo | O foco é limite superior da hora de chegada (o fogo chegou até ali); o pixel de solo limpo é limite inferior. Só vale solo visto sem nuvem | Farguell et al. 2021, p. 2 e 8 | S |
| Progressão a cada hora com o GOES | Perímetros horários em 28 incêndios da Califórnia: erro espacial médio de 0,75 ± 0,21 km; o fogo aparece um pouco adiantado | Liu et al. 2024, seção 3.1 | S |
| Dia de queima a partir da área queimada | Em savanas e campos, 40% dos pixels no dia certo e 75% com um dia de folga. Velocidade e direção não validadas | Andela et al. 2019, p. 535 e 543 | S |
| Dia de queima por interpolação de focos | Melhor método: 46% no dia exato, 76% com uma data de folga | Parks 2014, p. 218 | S |
| Bases abertas de progressão | Portugal (80 incêndios, 1.197 estimativas, com nível de confiança por incêndio); Califórnia (735 incêndios a cada 12 h; 28 a cada hora) | Benali et al. 2023; Chen et al. 2022; Liu et al. 2024 | S |

**Leitura para o projeto**

- **Indício de piso de medida nos nossos pares (inferência nossa, a testar).** Na linha de base de `calibracao.md`, o avanço observado é a velocidade vezes o intervalo. Com os limites de cada faixa de intervalo (conta nossa):

  | Classe | Pares de 1 a 2 h | Pares de 8 a 13 h |
  |---|---|---|
  | Lavrado | 7,6 m/min: 460 a 910 m | 1,0 m/min: 480 a 780 m |
  | Pasto | 4,7 m/min: 280 a 560 m | 0,6 m/min: 290 a 470 m |
  | Floresta | 4,4 m/min: 260 a 530 m | 0,7 m/min: 340 a 550 m |

  O avanço é da mesma ordem nos dois intervalos e nas três classes, e é do tamanho do erro de posição do VIIRS. Combina com três fatos já registrados no projeto: direção observada quase aleatória, sobreposição quase nula e fogo "de floresta" a 4,4 m/min, que nenhuma medida de campo sustenta. A leitura atual ("o fogo apaga entre as passagens") e esta preveem a mesma coisa nos pares longos; o que as separa é o caso nulo da recomendação A1. A variante I, com meia-vida de 1,2 h, é o ajuste que um piso produziria; isso não prova o piso, mas torna o teste obrigatório antes de congelar.
- **A reconstituição já mede a hora como intervalo** (decisão 4 de `docs/produto/reconstituicao.md`), que é a formulação de Farguell et al. Falta contar "solo limpo" só onde a passagem viu sem nuvem.
- **A medida agregada da reconstituição** (o modelo anda 0,32 vez o fogo real em área, e 2,9 vezes em avanço nos pares longos) mostra duas métricas dando sinais opostos sobre o mesmo motor. É o aviso de Filippi et al.: nenhuma medida sozinha serve.

**Lacuna que sobra**

- Ninguém valida hora de chegada dentro da cicatriz, contra passagens, em savana tropical. As bases com hora são de Portugal, Califórnia e Córsega.
- Erro de hora, em horas, das reconstruções por VIIRS: não publicado. Por construção, é o intervalo entre passagens.
- Correção para o viés baixo da taxa de satélite: não encontrada. O que se faz é marcar a confiança de cada estimativa ou fechar o intervalo com satélite geoestacionário.
- Sá et al. (2017), Cruz, Alexander e Kilinc (2022) e Cardil et al. (2019) não abriram.

### Pergunta 5: incerteza e conjunto de cenários

A frente de busca desta pergunta foi interrompida antes de escrever as fichas. O que segue vem de quatro PDFs que ela deixou baixados, lidos depois, e de fontes das outras perguntas. É a resposta mais curta do documento.

**O que a literatura diz**

| Achado | Número ou regra | Fonte e onde | Leitura |
|---|---|---|---|
| Conjunto operacional em Portugal (FARSITE, incêndio de Tavira, 2012) | 100 simulações por conjunto. Perturbações com distribuição normal: umidade relativa com desvio-padrão de 8,5 pontos; vento com 5,5 km/h; direção com 20°. Ignição sorteada num raio de 250 m; foco VIIRS, de 500 m | Pinto et al. 2016, p. 9 e 11 | S ✔ |
| **O erro do modelo entra no conjunto** | O fator de ajuste da taxa de propagação varia de 0,33 a 3, por classe de combustível: três vezes para menos ou para mais. A faixa saiu de oito incêndios comparados com focos de satélite | idem, p. 9 | S ✔ |
| Mesmo assim, subestima | Com o conjunto, a propagação ainda ficou abaixo da observada. Combate e salto de fogo não foram simulados | idem, p. 8 e 19 | S |
| Como mostra | Mapa de probabilidade em cores, com o contorno da simulação única por cima | idem, fig. 7 a 9 | S ✔ |
| Conjunto de 500 simulações (Córsega, 2017) | Perturba vento, umidade do combustível morto, parâmetros do combustível, ignição (quadrado de 200 m) e duração. Avalia com o escore de Brier (0,055 com o conjunto contra 0,072 com a simulação única) e com o histograma de postos | Allaire et al. 2018, p. 8 a 10 | S ✔ |
| Aviso dos autores | As distribuições são "uma sugestão a priori"; um incêndio só não calibra o conjunto | idem, p. 9 | S |
| Com dado de entrada operacional, a dispersão pede conjunto | Em 80 incêndios, a variância entre casos é grande, e os autores sugerem um conjunto por incêndio | Filippi et al. 2014, p. 3082 | S |
| Erro da previsão do tempo | Muda de forma significativa o tamanho e a posição do fogo simulado; os autores recomendam conjuntos | Penman et al. 2020 | R |
| Resumo visual engana | Num mapa de furacão, a faixa de incerteza que se alarga foi lida como a tempestade crescendo. Mostrar as trajetórias do conjunto dá leitura mais fiel, mas o leitor dá peso demais a um membro isolado que passe pelo seu ponto | Padilla et al. 2017, resumo e p. 3 | S ✔ |
| A forma de mostrar a probabilidade muda a decisão | Tarefa de evacuação por incêndio, com a mesma chance de a casa estar na área de queima (41% a 42%): 42% evacuam vendo ícones ordenados e 60% vendo ícones embaralhados. Pequenas diferenças em torno de um número redondo pesam muito | Matzen et al. 2023, resultados do experimento 2 | S ✔ |
| O que quem decide pede | Previsão rápida, pior caso e vários cenários | Neale et al. 2021 (pergunta 10) | TI por extração |

**Leitura para o projeto**

- **O sexto cenário (fogo duas vezes mais rápido) tem precedente:** pôr o erro do modelo no conjunto, e não só o do tempo, é o que Pinto et al. fazem, com faixa de três vezes. O nosso achado de que variar só vento e umidade não cobre o observado é o mesmo deles.
- **As amplitudes de `src/cenarios.js` são da ordem das publicadas:** giro de 20° contra desvio-padrão de 20°; vento de ±20% a 25% contra 5,5 km/h.
- **A nossa "cobertura do pior caso" é uma medida de confiabilidade do envelope.** A literatura usa Brier e histograma de postos, que pedem probabilidade por célula; com seis cenários, a cobertura é o que cabe.
- **Na tela, o "provável e pior caso" como duas manchas** corre o risco que Padilla et al. descrevem: a mancha maior lida como "o fogo vai ficar deste tamanho". Vale dizer na legenda que o pior caso é até onde o fogo pode chegar, e não o tamanho esperado.

**Lacuna que sobra**

- Como o FSPro, o FSim, o Phoenix e o Spark montam o conjunto e que amplitudes usam: os textos não abriram.
- Teste com usuários de mapas de probabilidade de incêndio, com brigadistas: não encontrado. Os dois estudos de visualização acima são com estudantes e voluntários pela internet, um deles sobre furacão.
- Avaliação operacional de simuladores na Austrália (um artigo de 2024): o arquivo baixado era uma página de erro.

### Pergunta 6: barreiras e salto de fogo em capim

**O que a literatura diz**

| Achado | Número ou regra | Fonte e onde | Leitura |
|---|---|---|---|
| Existe equação de transposição de aceiro em capim | 113 fogos experimentais no norte da Austrália, em blocos de 1 a 4 ha, contra aceiros de 1,5 a 15 m. A probabilidade de o fogo passar sobe com a intensidade e com árvores a menos de 20 m, e cai com a largura. O fogo mais rápido detido andava a 2,2 m/s, com 8.000 kW/m. **Os coeficientes não abriram** | Wilson 1988 | R ✔ |
| Regra prática de largura | Sem salto de fagulhas, o aceiro precisa de 1 a 1,5 vez o comprimento da chama (citando Byram 1959 e Albini 1976) | Alexander 2000, p. 4 | S |
| Chama e intensidade | Regra de campo: intensidade (kW/m) = 300 × comprimento da chama (m) ao quadrado | Frederick 2005 (slides do Prometheus) | TI |
| Quando o salto atrapalha | Entre 1.500 e 2.000 kW/m em fogo de superfície, citando terceiros | Alexander 2000, p. 4 | S ✔ |
| Como o Spark trata linha mais estreita que a célula | A largura real fica gravada como atributo da célula de barreira; o fogo passa quando a probabilidade de Wilson supera 0,5; para fogo que chega de lado, vale a largura na direção do vento | Swedosh e Hilton 2021, p. 2 e 3 | S ✔ |
| Escala dos experimentos | A probabilidade de Wilson vale para um trecho de cerca de 100 m de aceiro | Swedosh et al. 2017, seção 2 | S |
| Savana tropical real (Arnhem, Austrália) | 623 encontros de fogo com barreira: penhasco segura mais que curso d'água, que segura mais que estrada. Os maiores rios param 75% dos fogos do início da seca; **nenhuma barreira passa de 50% no fim da seca** | Price et al. 2007 | R |
| O que mais para o fogo no fim da seca | Área queimada no mesmo ano a menos de 500 m: 92% de chance de o ponto ser borda do fogo. Estradas, rios e relevo: efeito pequeno. Em metade das bordas a causa não ficou clara | Price et al. 2014 | R |
| Incêndios reais de capim (Victoria) | Em 41 de 68 trechos o fogo cruzou uma barreira; nenhuma estrada ou aceiro parou o fogo sozinha; até 3 m, sem efeito; de 5 a 10 m, seguram a frente por uns 10 minutos. Aviso dos autores: simulador calibrado com incêndio real não deve somar atrito de barreira, porque conta o atraso duas vezes | Cruz et al. 2024, resultados e discussão | TI por extração da página; conferir no PDF |
| Norma brasileira | Aceiro preventivo "em geral, de 5 a 20 metros"; linha de defesa raspada até o solo, de 0,40 a 1,00 m. Sem relação com vento ou intensidade | ICMBio 2010, p. 55 e 62 | S ✔ |
| Fogo de sub-bosque | Uma faixa limpa de 1 m costuma bastar | Nepstad et al. 1999, p. 201 | S |
| Salto máximo teórico | Em capim puro, até 1,4 km com vento de 129 km/h; com árvores no capim, 4,3 km. É teto de modelo, não observação | Donovan et al. 2023, p. 7 e 8 | S |

**Leitura para o motor**

- **A regra que a literatura sustenta é largura contra chama,** e não um atrito fixo por tipo de linha. Com intensidade = 18.000 × carga (kg/m²) × velocidade (m/s) e a carga do lavrado de 0,32 kg/m² (Costa et al. 2010), uma frente a 10 m/min dá 960 kW/m e chama de 1,8 m: segura em 2 a 3 m. A 30 m/min, 2.900 kW/m e chama de 3,1 m: precisa de 3 a 5 m e já está na faixa de salto (contas nossas).
- **Isso reproduz a ordem do nosso estudo de barreiras:** rio médio ou grande quase sempre segura; rodovia pavimentada segura a maior parte; vicinal só segura fogo lento; igarapé pequeno, quase nunca.
- **A célula de 111 m quase coincide com o trecho de 100 m dos experimentos:** o teste pode ser por célula.
- **Não adotar atrito nos pares curtos foi coerente** com o aviso de Cruz et al. (2024). E manter as linhas sem segurar no pior caso é o que Price et al. (2007) mostram para o fim da seca.
- **Árvore perto da linha joga contra a barreira:** igarapé com mata de galeria ou buritizal não deve ganhar atrito só por ter água.

**Lacuna que sobra**

- Os coeficientes de Wilson (1988). O artigo é pago; o autor pode obtê-lo pelo Periódicos CAPES. Sem ele, só a regra da chama.
- Nada medido no lavrado nem no Cerrado sobre fogo cruzando estrada, rio ou aceiro; nada sobre salto a partir de buritis. O nosso estudo com 5.130 eventos parece ser o único dado local.
- A tabela do cartão de bolso de capim (largura mínima por vento) está em imagem e não foi lida.

### Pergunta 7: efeito do combate nos dados de satélite

**O que a literatura diz**

| Achado | Número ou regra | Fonte e onde | Leitura |
|---|---|---|---|
| O FISC-Cerrado filtrou o combate | Validou com seis incêndios de 2006 a 2020 escolhidos por não terem sido combatidos, para não inflar a sobreprevisão | Oliveira et al. 2023, p. 8 | TI ✔ |
| A sobreprevisão é atribuída às brigadas | Acerto de 82,17%, sobreprevisão de 15,73%; a área observada não mostra o que queimaria sem combate | CSR/UFMG 2020, p. 30 | S |
| Bases de incêndio real não removem o combate | A base portuguesa reconstrói até a progressão anterior à contenção e não marca trecho combatido. A de capim de Victoria registra o combate e não exclui nada | Benali et al. 2023, seções 1 e 2.3; Cruz et al. 2024 | S; TI por extração |
| **O Cheney puro não superestima a frente** | Em oito corridas de frente em capim, na primeira hora, o modelo previu menos que o observado: erro de 26%, viés de 1,16 km/h. Os picos foram 2,6 vezes a média da corrida. Os autores avisam que a amostra é enviesada para fogos rápidos | Cruz et al. 2024, tab. 2 | TI por extração; conferir no PDF |
| Limites de combate por intensidade | Até 500 kW/m, ferramenta manual; 500 a 2.000, água sob pressão ou máquina; 2.000 a 4.000, aeronave com retardante; acima de 4.000, muito difícil ou impossível | Alexander 2000, tab. 1, p. 7 | S ✔ |
| Em capim | Com 3,5 t/ha, 4.000 kW/m exige frente a 2.286 m/h | idem, texto da tab. 4 | S ✔ |
| Esses limites são frágeis | Vêm de poucas observações mal documentadas e são extrapolados além da faixa válida | Plucinski 2019 (PyroPage 24), p. 1 | TI |
| O que define escape em capim | Área final de 100 ha ou mais, ou contenção em 4 h ou mais. O que prediz é a área no primeiro ataque e o índice de perigo | Plucinski 2013 | R |
| Brasil, unidades de conservação federais, 2008 a 2012 | Da detecção ao primeiro ataque: 194,82 min em média; combate: 1.012,51 min; área média: 613,61 ha (768 registros completos). 63,8% dos ataques em até 60 min. Roraima tem um registro na amostra | Lima et al. 2018, tab. 6 e 7 | TI ✔ |
| Queima prescrita apaga sozinha à noite | A "janela de queima segura" do manejo integrado é definida assim. Em três anos, a área de incêndio do fim da seca caiu de 40% a 57%, sem queda da área total | Schmidt et al. 2018, tab. 1 e p. 2098 | S ✔ |
| O dado oficial não separa | O boletim federal avisa que a área queimada não distingue incêndio de queima prescrita ou controlada | MMA 2026, Boletim do Fogo n. 7 | TI |

**Leitura para o projeto**

- **O ×0,28 do lavrado não é "o modelo australiano errando 3,5 vezes".** Em incêndio real de capim, o Cheney erra para menos na frente. A diferença está no que se mede: lá, a frente na primeira hora, em pasto contínuo; aqui, o avanço médio do perímetro entre passagens, com flanco, noite, capim ralo, combate e fogo que apaga.
- **O pior caso pode estar baixo para a frente na primeira hora.** Ele é o dobro do calibrado, cerca de 0,56 do Cheney puro. Vale medir quanto dos avanços extremos de até 3 h o Cheney puro, na direção do vento, cobriria.
- **A escala do combate é de horas:** 4 h é o corte de contenção que define escape em capim, e é a mediana do início à extinção no registro de Roraima que o projeto já resumiu. Um provável que para em cerca de 5 h descreve o fogo combatido; o fogo que escapa fica para o pior caso.
- **Calibrar em duas versões,** como o FISC: todos os pares e um subconjunto de fogo provavelmente livre. Sem os pontos de combate (ADR 0005 não adotada), os substitutos são: evento que seguiu crescendo na passagem seguinte, fora da época de manejo, longe das bases de brigada.

**Lacuna que sobra**

- Nenhuma fonte aberta mede quanto o combate reduz a taxa vista por satélite.
- Como os simuladores representam a supressão (FSim, Burn-P3): os textos não abriram.
- Nada sobre brigada indígena ou savana de Roraima. Os limites de intensidade vêm de floresta boreal e de eucalipto.

### Pergunta 8: vento

**O que a literatura diz**

| Achado | Número ou regra | Fonte e onde | Leitura |
|---|---|---|---|
| O modelo de Cheney usa o vento a 10 m em campo aberto | Não se aplica fator de redução no capim. O motor está coerente | CSIRO Spark (já lido) | |
| Fator de meia chama (modelos tipo Rothermel) | Sem abrigo de copas: 0,36 em capim baixo e 0,44 em capim alto, sobre o vento a 6,1 m. Sob dossel denso: 0,08 a 0,12 | Andrews 2012, eq. 1 (p. 8) e tab. 5 e 6 (p. 24) | S |
| Entre alturas | Vento a 10 m dividido por 1,15 dá o de 6,1 m | idem, p. 16 | S |
| Savana com árvores esparsas | Conta como não abrigada quando as copas ocupam menos de 5% do volume sob o dossel | idem, p. 8 e 11 | S |
| Qual vento entra | Média de 10 minutos, a 10 m, em terreno aberto. A rajada é registrada à parte e não entra no cálculo | Lawson e Armitage 2008, p. 13 | S ✔ |
| Rugosidade | O vento numa clareira cercada de árvores é cerca de 60% do de campo aberto | idem, p. 16 | S ✔ |
| O que o Open-Meteo entrega | Vento a 10 m: valor instantâneo da hora. Rajada: máximo da hora anterior | documentação do Open-Meteo | S, por ferramenta de resumo |
| Reanálise no Brasil central | Em 120 estações do INMET (2000 a 2020), o ERA5 ficou pouco acima do observado; no bioma Amazônia, 8,8% acima. O sinal é o contrário do que medimos em Boa Vista | Lotufo et al. 2025, p. 3866 e 3867 | S |
| Peso do erro do vento | Erro grande de velocidade do vento leva a superestimar a área; erro de direção aumenta o erro de posição. Os autores recomendam conjuntos de simulações | Penman et al. 2020 | R |

**Leitura para o motor**

- **Manter o vento a 10 m, sem redução, no capim.** Se a mata passar a depender do vento, o fator sob dossel fechado é de cerca de 0,1.
- **Corrigir o viés de 25% de Boa Vista não muda nada sozinho:** o ×0,28 foi calibrado com o vento enviesado e já o absorve. No Cheney, vento 25% menor dá avanço 23% a 25% menor (conta nossa). O ganho só aparece se o viés variar com a hora do dia; o passo útil é medir o viés por hora contra o METAR.
- **A rajada cabe no pior caso,** como teto do vento. No provável, o vento médio.
- **Não generalizar o fator de Boa Vista** para o sul do estado: no Brasil central a reanálise erra para o outro lado.

**Lacuna que sobra**

- Vento medido no sub-bosque amazônico; avaliação da previsão contra estações do lavrado, com ciclo diurno; método publicado de correção de viés para fogo; qualquer estudo de vento em Roraima. Nada abriu.

### Pergunta 9: emissões e carbono em savana e floresta de Roraima

**O que a literatura diz**

| Achado | Número ou regra | Fonte e onde | Leitura |
|---|---|---|---|
| Biomassa das florestas de Roraima (viva e morta, acima e abaixo do solo) | Ombrófilas: 404 t/ha (304 a 447). Contato com a savana: 314 (230 a 385). Estacionais: 182 (129 a 261). Campinaranas florestadas: 216 (180 a 338). Necromassa: 13% do estoque do estado | Barni et al. 2016, tab. 3 | S ✔ |
| **Emissão imediata em Roraima** | Incêndio de 2003, floresta primária: de 7,7 a 8,2 t de carbono por hectare | Fearnside et al. 2013, p. 107 | S ✔ |
| 1998, árvores mortas | 2.219 árvores por hectare, 23,3 t/ha de biomassa aérea | idem, p. 106 | S ✔ |
| 1998, destino do carbono atingido | 40,2% emitido na hora; 59,3% em biomassa morta, que se decompõe em décadas; 0,6% em carvão | idem, p. 106 e 107 | S ✔ |
| Fora de Roraima (Santarém, 2015/16) | O fogo de sub-bosque consumiu 73% da necromassa; 10,06 milhões de t de carbono em 982.276 ha, cerca de 10 t C/ha (conta nossa) | Withey et al. 2018 | TI por extração da página; conferir no PDF |
| **Emissão em 30 anos** | Floresta queimada uma vez: 126,1 t de CO2 por hectare, brutas; 73% (92,4) vêm da morte e decomposição das árvores; o recrescimento devolve 45,0. Combustão imediata: 33,64. Pico 4 anos depois do fogo | Silva et al. 2020, resumo e seção 3 | S ✔ |
| Fogo repetido | Três queimas: perda de cerca de 50% da área basal. Perda de 57% a 63% da biomassa | Xaud 2013, tab. 4.2; Martins et al. 2012 | S; R |
| Fatores de emissão (g por kg de matéria seca) | Savana e campo: CO2 1.660, CO 69, CH4 2,7. Floresta tropical: CO2 1.620, CO 104, CH4 6,5 | Andreae 2019, tab. 1 | S ✔ |
| Padrão do IPCC | Savana campestre no fim da seca: 10,0 t/ha consumidas (erro-padrão de 10,1), três vezes a carga medida no lavrado. O CO2 da queima de campo não precisa ser relatado, porque a vegetação rebrota em um ano | IPCC 2006, vol. 4, cap. 2, tab. 2.4 e nota da tab. 2.5 | S |
| Inventário brasileiro | Segundo o SEEG, queimadas em vegetação nativa não associadas a desmatamento não entram nos inventários nacionais. Em campo, o SEEG conta só os gases que não são CO2 | SEEG 13, p. 41 | S |
| Fator de combustão do campo na Amazônia | 96,8% do combustível fino, com Barbosa e Fearnside (2005) como referência única | idem, tabelas do anexo | S ✔ |
| Savana do Cerrado | A rebrota removeu 63,5% do CO2 emitido pelas queimadas, de 1985 a 2020 | Gomes et al. 2024, resumo | S |

**Leitura para o painel de impacto**

- **A mata pode entrar com dois números, sempre separados:** cerca de 8 t de carbono por hectare na hora (7,7 a 8,2 em Roraima; cerca de 10 no Pará) e 126 t de CO2 por hectare em 30 anos, com a frase "o maior impacto vem depois, da morte das árvores".
- **O carbono do lavrado volta com a rebrota.** A ficha diz hoje que os hectares de lavrado "liberariam" tantas toneladas de carbono. O método do inventário não conta esse CO2 como emissão líquida; vale dizer na tela que o capim o recaptura ao rebrotar.
- **Usar a carga local, não o padrão do IPCC,** que é três vezes maior.

**Lacuna que sobra**

- Emissão por hectare por tipo de floresta de Roraima: só os agregados de 1998 e 2003.
- Atualização da conta por hectare do lavrado depois de 2005: não encontrada.
- O relatório de referência da Quarta Comunicação Nacional não foi aberto; o que consta vem do SEEG.

### Pergunta 10: uso de simuladores por brigadas e defesa civil no Brasil

**O que a literatura diz**

| Achado | Número ou regra | Fonte e onde | Leitura |
|---|---|---|---|
| **Não achamos avaliação independente de uso no Brasil** | Há relatos dos autores do FISC-Cerrado e exercícios acadêmicos que param antes da operação. BDTD, Catálogo da CAPES e a revista Biodiversidade Brasileira não foram consultados diretamente: a ausência é provável, não provada | busca desta pesquisa | |
| FISC-Cerrado, o único caso operacional documentado | Roda às 6 h, 10 h e 15 h, horários do turno das brigadas, para o bioma e nove unidades de conservação. Os gestores pediram camadas auxiliares; há versão local em que basta dar a ignição, a data e a área | Oliveira et al. 2023, p. 2, 8 e 9 | TI |
| A adoção veio com treino no parque | Oito treinamentos de três dias, turmas de 7 a 10 pessoas com brigadistas; as conversas mudaram a interface | CSR/UFMG 2020, seção 5 | S |
| O risco declarado é a continuidade | Cerca de 2,5 milhões de dólares em cinco anos; sem investimento continuado, a plataforma fica em risco. Os autores pedem a expansão para a Amazônia | Oliveira et al. 2023, p. 9 | TI |
| Estudos em unidades de conservação | FARSITE e BehavePlus rodados com modelos de combustível feitos em campo, sem comparação com incêndio real e sem relato de uso pela brigada | Mistry e Berardi 2005; White et al. 2013 | S |
| Fora do Brasil, a barreira não é técnica | Comunicação, cultura, falta de gente e de treino. O usuário desconfia de modelo que contradiz o terreno ou não mostra como chegou ao resultado | Rapp et al. 2026, p. 6 e 12 | S ✔ |
| A ferramenta "segue a decisão" | Por falta de tempo na resposta, o sistema americano acaba usado para justificar e documentar a decisão já tomada. Internet lenta também é barreira | idem, p. 12 a 14 | S |
| Austrália: resposta rápida vale mais que resposta perfeita | 208 usuários de previsão de comportamento do fogo: 60,6% acharam inadequado o analista recusar-se a prever por falta de dado. A pontualidade teve a nota mais baixa (63%). Pediram pior caso e vários cenários. Em conflito, metade segue o analista e metade o gestor local | Neale et al. 2021 | TI por extração da página; conferir no PDF |

**Leitura para o produto**

- **O desenho atual está alinhado:** resposta em segundos, provável e pior caso na tela, tudo no navegador.
- **Faltam três coisas que a literatura aponta:** deixar o usuário corrigir o que contradiz o terreno ("aqui já foi combatido", "aqui não tem capim"); exportar a projeção com hora, dados de entrada e versão, porque a ferramenta acaba servindo para documentar; e funcionar sem rede depois de carregada.
- **Adoção é gente:** oficina com a brigada antes da estação, e um contato conhecido.
- **Para o texto da inscrição:** o único sistema operacional do país cobre o Cerrado; Roraima fica fora.

**Lacuna que sobra**

- Ouvir quem usa o FISC: o que se sabe vem dos autores.
- Nada sobre uso por defesa civil estadual ou corpo de bombeiros, nem sobre Wildfire Analyst no Brasil.

---

## 3. Recomendações

### Antes de 24/11

Ajuste de parâmetro ou de texto com base firme, e os dois testes que decidem se os números podem congelar.

| # | O que fazer | Fonte | Ganho esperado | Esforço |
|---|---|---|---|---|
| A1 | **Testar o piso de medida.** (a) Mediana do avanço observado por faixa de intervalo (1 a 2, 2 a 3, 3 a 6, 6 a 12 h): se não cresce com o intervalo, é piso. (b) Caso nulo: pares de mata de 1 a 2 h, em que a medida de campo permite no máximo 60 a 120 m (1,0 m/min). O que passar disso é piso ou não é fogo de sub-bosque. (c) O mesmo por tamanho do pixel. Se confirmar: tirar da calibração os pares com avanço abaixo do piso e recalibrar | Chen et al. 2022, p. 12; Schroeder et al. 2014, p. 86; Benali et al. 2023, p. 3801 | Diz se o ×12 da mata e parte dos 65% medem fogo ou ruído. É o que mais pesa no congelamento | 1 a 2 h de script sobre os casos já em disco; a recalibração leva minutos |
| A2 | **Teste que separa meia-vida de horas de queima.** Nos eventos com passagens a 12 e a 24 h, a razão entre o avanço de 24 h e o de 12 h. A meia-vida prevê 1,0 (a de 1,2 h) ou 1,1 (a de 4 h); horas de queima por dia preveem 2. Vale o mesmo entre 6 e 12 h: a de 1,2 h prevê 1,03 | BurnP3+; Ziel et al. 2015; Andela et al. 2019, tab. 2; Santos et al. 2021, p. 8 | Decide se a meia-vida de 1,2 h descreve o fogo ou só o piso da medida, e se pode ir além de 12 h. Se a razão for perto de 2, a reconstituição de vários dias não pode usá-la contada do início | 1 a 2 h |
| A3 | **Reescrita pela lente do El Niño. Nenhum teto na mata; e mata sem meia-vida em seca.** O teto de 1,0 m/min foi retirado: vem de poucas medidas (44 pontos num incêndio, 200 numa queima experimental e um número de Roraima sem método descrito) e não pode limitar o pior caso num ano em que a mata queima por semanas. O que se sustenta: (a) o pior caso da mata fica como está; (b) no provável, a mata não leva a meia-vida quando está em condição de queimar, porque em seca forte o fogo de sub-bosque não apaga à noite; (c) se A1 confirmar o piso, o ×12 é revisto pelos dados, e não por um teto da literatura | Brando et al. 2014, p. 6349; Peres 1999; Barbosa e Fearnside 2000, p. 35 a 37; Fearnside et al. 2013, p. 107 | Com a meia-vida de 1,2 h, o provável leva a mata a 0,25 a 0,6 km e para; em Roraima, em 2003, a frente fez cerca de 1 km por dia, por semanas | Um parâmetro por classe e nova medida do acerto |
| A4 | **Reescrita pela lente do El Niño. Texto do limiar da mata** (`README.md:36` e a nota da tela): manter o limiar de cerca de 4 dias para toda mata, que erra para o lado seguro, e acrescentar: "em ano de El Niño forte, a floresta fechada também queima; em 1998 queimaram mais de 11 mil km² de floresta primária em Roraima". Não escrever em lugar nenhum que a floresta primária não queima ou que precisa de semanas | Barbosa e Fearnside 2000, p. 35 a 37; Peres 1999; Nepstad et al. 1999, p. 46; boletim da NOAA de 12/11/2026 | A tela diz o que vale neste ano, e não o que vale em seca comum | Minutos |
| A5 | **Texto da meia-vida** (`README.md:54` e `calibracao.md`): dizer que é empírica, que nenhum sistema publicado usa essa forma, que a de 1,2 h equivale a 1,7 h de fogo em plena velocidade e faz o provável parar em cerca de 5 h, e que a literatura mede de 4 a 7 h de atividade por dia. Na tela, avisar que as curvas de 6 e 12 h do provável quase coincidem e que o fogo que segue no dia seguinte está no pior caso | Santos et al. 2021, p. 8; Giglio 2006, tab. 5.2; Andela et al. 2019, tab. 2; Oliveira et al. 2023, p. 2 | Quem decide não lê "parou" onde o modelo só deixou de projetar | Minutos |
| A6 | **Publicar erro percentual médio e viés** ao lado de "dentro do dobro", e dizer que metade a dobro é mais largo que ±35% | Cruz e Alexander 2014, p. 469 a 474 | Deixa a validação comparável com a literatura | 1 h (os pares já estão calculados) |
| A7 | **Um só texto sobre o combate.** `ibama-sisfogo.md:33` diz que o motor simula o fogo livre; desde a meia-vida, o provável é o fogo típico, com o combate que houve, e o pior caso é o fogo livre | Oliveira et al. 2023, p. 8 (o FISC validou só com incêndios não combatidos) | Coerência entre documentos | Minutos |
| A8 | **Seca acumulada na mata.** Hoje uma chuva de 3 mm zera os dias sem chuva e devolve a barreira por 4 dias. Em El Niño forte a mata está seca por déficit de meses. Regra: com a chuva dos últimos 30 dias (que a demo já busca) abaixo de um corte, a mata segue em condição de queimar mesmo depois de uma chuva isolada. Não há corte publicado para Roraima; escolher no treino, nos casos da seca de 2023-24 | Nepstad et al. 1999, p. 46; Barbosa e Fearnside 2000, p. 35 a 37; Fearnside et al. 2013, p. 106 | Tira o caso mais perigoso deste ano: a tela dizer "a mata segura o fogo" depois de uma pancada de chuva | Meio dia, com nova medida |
| A9 | **Medir o acerto e a cobertura do pior caso só nos casos da seca de 2023-24** (dezembro de 2023 a abril de 2024), o análogo de El Niño que temos, antes de congelar. Se o pior caso cobrir menos de 80% ali, subir o fator do fogo mais rápido; se a meia-vida de 1,2 h errar mais ali, é sinal de que ela descreve ano comum | `calibracao.md:109`; Barni et al. 2025, p. 3; Cochrane et al. 1999, p. 1834 | Os números publicados passam a valer para o ano em que a demo será usada | 1 a 2 h de script |

### Antes de 27/11

Não mexem nos números do motor.

| # | O que fazer | Fonte | Ganho esperado | Esforço |
|---|---|---|---|---|
| B1 | **Nível de confiança por evento na reconstituição** (número de passagens, intervalo médio, tamanho do pixel), como a base portuguesa | Benali et al. 2023, tab. A2 | A ficha diz quando a medida é fraca | Meio dia |
| B2 | **Forma por passagem** (Sørensen da área simulada contra a observada na hora da passagem), ao lado do erro de hora e da ordem | Filippi et al. 2014, p. 3081; Chen et al. 2022, tab. 6 | Uma medida a mais, porque nenhuma sozinha serve | Meio dia |
| B3 | **Aviso de noite seca para a mata:** com umidade relativa noturna prevista abaixo de 60%, a tela diz que o fogo de mata tende a atravessar a noite | Morton et al. 2013, fig. 3c; Brando et al. 2014, p. 6349 | Informação que o chefe de guarnição usa, sem mudar a projeção | Meio dia |
| B4 | **Carbono da mata no painel de impacto,** em dois números separados: cerca de 8 t de carbono por hectare na hora e 126 t de CO2 por hectare em 30 anos. E dizer que o carbono do lavrado volta com a rebrota (`src/ui/ficha.js:123`) | Fearnside et al. 2013, p. 107; Silva et al. 2020, seção 3; IPCC 2006, nota da tab. 2.5 | Fecha o limite declarado em `README.md:58` e corrige a leitura do carbono do lavrado | Meio dia; a decisão de fonte vai para `docs/arquitetura.md` |
| B5 | **"Dá para combater de frente?"** Da taxa simulada e da carga do capim sai a intensidade; a ficha mostra a classe (até 500, até 2.000, até 4.000 kW/m, acima) com o aviso de que os limites são indicativos | Alexander 2000, tab. 1, p. 7; Plucinski 2019, p. 1 | Traduz a projeção na decisão que o chefe de guarnição toma. Com 3,2 t/ha, os cortes ficam em 5, 21 e 42 m/min (conta nossa) | Meio dia |
| B6 | **Exportar a projeção** com hora, dados de entrada e versão dos ajustes | Rapp et al. 2026, p. 13 a 15 | Atende ao uso mais frequente das ferramentas de apoio: documentar a decisão | Meio dia |
| B8 | **Legenda do pior caso:** dizer que é "até onde o fogo pode chegar", e não o tamanho esperado; e citar no código a fonte das amplitudes dos cenários | Padilla et al. 2017, resumo e p. 3; Pinto et al. 2016, p. 9 | Evita a leitura errada mais documentada de mapas de incerteza | Minutos |
| B7 | **Texto da inscrição e do vídeo:** o único sistema operacional de propagação no país cobre o Cerrado e nove unidades de conservação, e seus autores pedem a expansão para a Amazônia; não achamos avaliação independente de uso por brigadas | Oliveira et al. 2023, p. 2 e 9 | Posiciona o projeto sem exagero | Minutos |

### Depois do concurso

| # | O que fazer | Fonte | Ganho esperado | Esforço |
|---|---|---|---|---|
| C1 | **Trocar a meia-vida por um fator pela hora do relógio,** em sino: pico entre 13 e 15,5 h, largura a calibrar entre 1,1 e 2,4 h de desvio-padrão, piso noturno de 2% a 10%; janela mais estreita na mata. Calibrar com o GOES, que fecha o intervalo de 12 h | Andela et al. 2015, tab. 1; Giglio 2006, tab. 5.2; Liu et al. 2024 | Projeção de 24 h e mais; reconstituição de vários dias | Dias; pede ADR |
| C2 | **Mata em classes,** pela distância da borda e pela degradação: borda, explorada e já queimada (5 a 9 dias sem chuva); aberta e de transição (9 a 16); densa intacta (mais de 16, por déficit hídrico) | Holdsworth e Uhl 1997; Alencar 2010, cap. 4; Alencar et al. 2015; Cochrane et al. 1999 | Tira o fogo irreal mata adentro | Dias; nova grade e recalibração |
| C3 | **Umidade da serrapilheira pelo déficit de pressão de vapor e pelo dossel,** no lugar da reta por dias sem chuva | De Faria et al. 2017, eq. 2 a 5 (conferir as equações com Ray et al. 2005) | Liga a mata ao tempo previsto | Dias |
| C4 | **Cura e carga do capim por classe de tempo desde a queima** (queimou nesta estação; no ano anterior; há 2 anos ou mais), com carga mínima para sustentar o fogo | Costa et al. 2010 e 2012; Cardoso et al. 2022, p. 2; Gomes et al. 2020, p. 5 | Variável física no lugar de parte do ×0,28 | Dias; depende de cicatriz da estação |
| C5 | **Queimas experimentais no lavrado,** com vento a 10 m, umidade, carga e fração morta. É a lacuna que nenhuma fonte cobre | Lacuna das perguntas 2 e 3 | Primeira taxa medida no lavrado; resultado publicável | Projeto de pesquisa |
| C6 | **Teste externo do motor** na base portuguesa de progressão, que é aberta e tem nível de confiança | Benali et al. 2023 | Validação fora de Roraima, em dado com hora | Dias |
| C7 | **Barreira por largura contra chama,** com a largura da linha gravada na célula e o teste feito com a intensidade da frente ao chegar; no pior caso, a linha não segura. Obter antes o artigo de Wilson (1988), pelo Periódicos CAPES, para os coeficientes | Wilson 1988; Alexander 2000, p. 4; Swedosh e Hilton 2021 | Troca o atrito fixo por uma regra que depende do vento e do capim | Dias; pede a largura das estradas e rios |
| C8 | **Calibração em duas versões,** todos os pares e fogo provavelmente livre, com o rótulo de combate da ADR 0005 quando houver autorização | Oliveira et al. 2023, p. 8; Cruz et al. 2024 | Separa o que é combustível do que é combate no ×0,28 | Dias, mais a autorização |
| C9 | **Viés do vento por hora do dia** contra o METAR de Boa Vista, e rajada como teto do vento no pior caso | Lawson e Armitage 2008, p. 13 e 16; documentação do Open-Meteo | Só rende se o viés variar com a hora; a correção por escala o multiplicador já absorve | Um dia |
| C10 | **Oficina com brigadas antes da estação seca,** correção pelo usuário ("aqui já foi combatido", "aqui não tem capim") e uso sem rede depois de carregado | CSR/UFMG 2020, seção 5; Rapp et al. 2026, p. 12 e 13; Neale et al. 2021 | É o que fez o FISC ser usado; a literatura diz que adoção é treino e confiança | Semanas |

---

## 4. Contradições entre a literatura e o que o projeto diz hoje

| Onde | O que diz | O que a literatura diz | Fonte |
|---|---|---|---|
| `README.md:36` | A mata "só passa a queimar depois de cerca de 4 dias seguidos sem chuva" | Em seca comum, isso vale para borda, clareira e mata explorada; a primária fechada ficou em 18% no 16º dia. Em El Niño forte a primária queima. O limiar único erra para o lado seguro: manter, e acrescentar a frase do El Niño (A4) | Holdsworth e Uhl 1997, p. 713 e 720; Barbosa e Fearnside 2000, p. 35 a 37 |
| `docs/pesquisa/calibracao.md:142` e `src/clima.js:113` | Umidade da serrapilheira em linha reta de 30% a 8% em 12 dias, igual para toda mata | A secagem depende da abertura do dossel: 6 dias em clareira grande, 15 em clareira média, mais de 16 em floresta primária | idem |
| `docs/pesquisa/calibracao.md:70` e `src/motor/calibracao.json` (`velocidade."2"`) | Floresta ×12: "de 2,4 a 6 m/min" | Máximo medido em campo: 1,01 m/min, na borda, em seca. Roraima, 2003: 0,95 ± 0,46 km por dia | Brando et al. 2014, tab. 1; Fearnside et al. 2013, p. 107 |
| `src/cenarios.js:30` | No fogo mais rápido, a mata anda ×2 sobre o ×12, sem meia-vida | De 3,5 a 8,6 km em 12 h (conta nossa), várias vezes o medido em campo. Em ano de El Niño forte isso não é motivo para limitar o pior caso (A3) | idem |
| `docs/pesquisa/calibracao.md:30` | O avanço menor nos pares longos é porque o fogo "apaga, ou para à noite" | Também é o esperado de um piso de medida: o perímetro VIIRS tem incerteza de cerca de 500 m, e o avanço observado é quase igual nos pares curtos e longos | Chen et al. 2022, p. 12 |
| `docs/pesquisa/calibracao.md:32` | O fogo "de floresta" a 4,4 m/min seria queima de derrubada | Explicação mais simples: 4,4 m/min em 1 a 2 h são 260 a 530 m, o tamanho do erro de posição | idem |
| `docs/pesquisa/calibracao.md:265` contra `docs/pesquisa/ibama-sisfogo.md:33` | Um diz que o provável inclui o combate; o outro, que o motor simula o fogo livre | O FISC-Cerrado separou os casos: validou só com incêndios não combatidos | Oliveira et al. 2023, p. 8 |
| `README.md:54` e `src/motor/calibracao.json` (`decaimento.meiaVidaHoras`: 1,2) | O fogo típico enfraquece com as horas, pela noite, pelo combate e pelo fim do capim | Nenhum sistema publicado usa decaimento com as horas; usam horas de queima por dia e extinção por umidade. A atividade medida por satélite dura de 6 a 7 h por dia, e o fogo de savana dura 4,6 dias em média. A meia-vida de 1,2 h dá 1,7 h de fogo pleno e nenhum avanço depois de umas 5 h (conta nossa) | BurnP3+; Oliveira et al. 2023, p. 7; Santos et al. 2021, p. 8; Andela et al. 2019, tab. 2 |
| `docs/produto/reconstituicao.md:124` | "O `decaimento` […] hoje não existe, então não entra" | O ajuste existe desde 22/11 (`src/motor/calibracao.json`). Num evento de vários dias, a meia-vida contada do início quase para o fogo depois de 12 h, e o fogo de savana dura 4,6 dias em média | Andela et al. 2019, tab. 2 |
| `README.md:44` e a aba Confiança | "Dentro do dobro" como medida única de acerto | Equivale a −50% a +100%. O padrão de pesquisa é ±35%; a literatura reporta erro percentual médio e viés | Cruz e Alexander 2014, p. 474 |
| `docs/pesquisa/calibracao.md:31` e `:67` | O Cheney anda 3 a 3,5 vezes o observado porque foi feito para pastagens "com carga de capim maior do que a do lavrado" | Em incêndios reais de capim, o Cheney puro previu menos que a frente observada. E a carga de referência dos guias de capim (3,5 t/ha) fica perto dos 3,2 t/ha medidos no lavrado. A diferença está no que o satélite mede, não só no capim | Cruz et al. 2024, tab. 2 (por extração da página); Alexander e Fogarty 2002, p. 4 e 5; Costa et al. 2010, tab. 1 |
| `src/ui/ficha.js:123` e `src/impacto.js:8` | Os hectares de lavrado "liberariam" de X a Y t de carbono | O método do inventário não conta o CO2 da queima de campo como emissão líquida: a vegetação rebrota em um ano. Só entram os outros gases | IPCC 2006, vol. 4, cap. 2, nota da tab. 2.5; SEEG 13, p. 41 |
| `src/cenarios.js:2` | Variações "dentro do erro típico da previsão do tempo (da ordem de 20% no vento e 20 graus na direção)", sem fonte | Não é contradição: há fonte que sustenta a ordem de grandeza (desvio-padrão de 5,5 km/h no vento e de 20° na direção). Falta citá-la | Pinto et al. 2016, p. 9 |
| `src/motor/parametros.js:3` e `src/clima.js:10` | "PROVISÓRIO: […] ainda precisam ser conferidos nos artigos originais" | Já conferidos em `artigos-cientificos.md` (seção 5) e calibrados (ADR 0004). O comentário ficou velho | |

---

## 5. Referências conferidas

Acesso em 22/11/2026 em todas. O nível de leitura está entre colchetes.

**Estado do ENOS**

- NOAA, Climate Prediction Center (2026). El Niño/Southern Oscillation (ENSO) Diagnostic Discussion, emitido em 12/11/2026. Boletim oficial. https://www.cpc.ncep.noaa.gov/products/analysis_monitoring/enso_advisory/ensodisc.shtml [TI]

**Pergunta 1**

- Andela, N.; Kaiser, J. W.; van der Werf, G. R.; Wooster, M. J. (2015). New fire diurnal cycle characterizations to improve fire radiative energy assessments made from MODIS observations. *Atmospheric Chemistry and Physics* 15: 8831-8846. Artigo. https://acp.copernicus.org/articles/15/8831/2015/ [S: seções 3.1 e 4.1, tab. 1]
- Andela, N.; Morton, D. C.; Giglio, L.; Paugam, R.; Chen, Y.; Hantson, S.; van der Werf, G. R.; Randerson, J. T. (2019). The Global Fire Atlas of individual fire size, duration, speed and direction. *Earth System Science Data* 11: 529-552. Artigo de dados. https://doi.org/10.5194/essd-11-529-2019 [S: seções 2.2, 3 e 4, tab. 1 e 2, validação]
- Andela, N.; Morton, D. C.; Schroeder, W.; Chen, Y.; Brando, P. M.; Randerson, J. T. (2022). Tracking and classifying Amazon fire events in near real time. *Science Advances* 8: eabd2713. Artigo. https://pmc.ncbi.nlm.nih.gov/articles/PMC9337759/ [TI, sem os suplementos]
- Balch, J. K.; Mahood, A. L. (2024). Drought-fuelled overnight burning propels large fires. *Nature* 627: 273-274. Comentário. https://par.nsf.gov/servlets/purl/10591759 [TI]
- Brando, P. M.; Balch, J. K.; Nepstad, D. C.; Morton, D. C.; Putz, F. E.; Coe, M. T.; Silvério, D.; Macedo, M. N.; Davidson, E. A.; Nóbrega, C. C.; Alencar, A.; Soares-Filho, B. S. (2014). Abrupt increases in Amazonian tree mortality due to drought-fire interactions. *PNAS* 111(17): 6347-6352. Artigo. https://escholarship.org/uc/item/8f64231n [S: introdução, resultados, tab. 1, discussão e métodos]
- BurnP3+ (documentação do programa). Getting started. https://burnp3.github.io/BurnP3Plus/getting_started.html [TI]
- Cardoso, A. W.; Archibald, S.; Bond, W. J.; Coetsee, C.; Forrest, M.; Govender, N.; e outros (2022). Quantifying the environmental limits to fire spread in grassy ecosystems. *PNAS* 119(26): e2110364119. Artigo. https://doi.org/10.1073/pnas.2110364119 [S: texto principal, sem o apêndice; lista de autores a completar]
- Chen, Y.; Hantson, S.; Andela, N.; Coffield, S. R.; Graff, C. A.; Morton, D. C.; Ott, L. E.; Foufoula-Georgiou, E.; Smyth, P.; Goulden, M. L.; Randerson, J. T. (2022). California wildfire spread derived using VIIRS satellite observations and an object-based tracking system. *Scientific Data* 9: 249. Artigo de dados. https://doi.org/10.1038/s41597-022-01343-0 [S: registros, validação técnica e limitações, p. 10 a 13]
- Cochrane, M. A. (2003). Fire science for rainforests. *Nature* 421: 913-919. Revisão. Cópia em https://dataserver-coids.inpe.br/queimadas/queimadas/Publicacoes-Impacto/material3os/2003_Chochrane_Fire_Nature_DE3os.pdf [S: comportamento do fogo, combustíveis e quadro 3]
- CSIRO. Spark model library: CSIRO grassland models. https://research.csiro.au/spark/resources/model-library/csiro-grassland-models [S: efeito da umidade e da cura]
- Giglio, L. (2006). *Detection, evaluation, and analysis of global fire activity using MODIS data.* Tese de doutorado, University of Maryland, Department of Geography. Orientador: Christopher O. Justice. Cópia em https://dataserver-coids.inpe.br/queimadas/queimadas/Publicacoes-Impacto/material3os/2006_Giglio_GlobalDetection_UMaryland_DE3os.pdf [S: cap. 5, seção 5.6.4, tab. 5.1 e 5.2]
- Luo, K.; Wang, X.; de Jong, M.; Flannigan, M. (2023). Drought triggers and sustains overnight fires in North America. Pré-publicação, Research Square rs-2774294. https://www.researchsquare.com/article/rs-2774294/latest.pdf [S: resumo e primeira seção de resultados]
- Morton, D. C.; Le Page, Y.; DeFries, R.; Collatz, G. J.; Hurtt, G. C. (2013). Understorey fire frequency and the fate of burned forests in southern Amazonia. *Philosophical Transactions of the Royal Society B* 368: 20120163. Artigo. https://pmc.ncbi.nlm.nih.gov/articles/PMC3638429/ [S: métodos, resultados e discussão]
- Oliveira, U.; Soares-Filho, B.; Rodrigues, H.; Figueira, D.; Gomes, L.; Leles, W.; Berlinck, C.; Morelli, F.; Bustamante, M.; Ometto, J.; Miranda, H. (2023). A near real-time web-system for predicting fire spread across the Cerrado biome. *Scientific Reports* 13: 4829. Artigo. https://doi.org/10.1038/s41598-023-30560-9 [TI, sem o suplemento]
- Roberts, G.; Wooster, M. J.; Lagoudakis, E. (2009). Annual and diurnal African biomass burning temporal dynamics. *Biogeosciences* 6: 849-866. Artigo. https://bg.copernicus.org/articles/6/849/2009/ [S: seção 5]
- Santos, P. R.; Pereira, G.; Cardozo, F. S.; Moraes, E. C.; Mataveli, G. A. V. (2021). Desenvolvimento e implementação do ciclo diurno da queima de biomassa no PREP-CHEM-SRC. *Revista do Departamento de Geografia* (USP) 41: e174236. Artigo. https://doi.org/10.11606/eISSN.2236-2878.rdg.2021.174236 [S: seções 3.3 e 4]
- Ziel, R.; Wolken, J.; e outros (2015). Modeling fire growth potential by emphasizing significant growth events: characterizing a climatology of fire growth days in Alaska's boreal forest. 11th Symposium on Fire and Forest Meteorology, American Meteorological Society. Trabalho em anais. https://ams.confex.com/ams/11FIRE/webprogram/Manuscript/Paper272864/ModelingFireGrowth_20150604.pdf [S: introdução e seções sobre dias de crescimento; lista de autores a completar]

**Pergunta 2**

- Bilbao, B.; Mistry, J.; Millán, A.; Berardi, A. (2019). Sharing multiple perspectives on burning: towards a participatory and intercultural fire management policy in Venezuela, Brazil, and Guyana. *Fire* 2(3): 39. Artigo. https://doi.org/10.3390/fire2030039 [S: contexto e resultados das oficinas]
- Costa, N. L.; Gianluppi, V.; Bendahan, A. B.; Braga, R. M.; Mattos, P. S. R. (2010). Avaliação da rebrota natural de *Trachypogon plumosus* em pastagens nativas dos lavrados de Roraima. *Mens Agitat* 5(1-2): 41-46. Artigo (Embrapa Roraima). https://www.alice.cnptia.embrapa.br/alice/bitstream/doc/1176309/1/V5-1-e-2-2010-42-46.pdf [S: métodos e resultados, tab. 1]
- Costa, N. L.; Gianluppi, V.; Moraes, A. (2012). Morfogênese de *Trachypogon vestitus* submetido à queima, durante o período seco, nos cerrados de Roraima. *Ciência Animal Brasileira* 13(1): 41-48. Artigo. https://doi.org/10.5216/cab.v13i1.12803 [S: métodos e resultados]
- Fearnside, P. M.; Barbosa, R. I.; Pereira, V. B. (2013). Emissões de gases do efeito estufa por desmatamento e incêndios florestais em Roraima: fontes e sumidouros. *Revista Agro@mbiente On-line* 7(1): 95-111. Artigo (UFRR). https://doi.org/10.18227/1982-8470ragro.v7i1.971 [S: p. 97 e 98 e p. 104 a 107]
- Gomes, L.; Miranda, H. S.; Soares-Filho, B.; Rodrigues, L.; Oliveira, U.; Bustamante, M. M. C. (2020). Responses of plant biomass in the Brazilian savanna to frequent fires. *Frontiers in Forests and Global Change* 3: 507710. Artigo. https://doi.org/10.3389/ffgc.2020.507710 [S: resumo e resultados, p. 5 e 6]
- Melo Júnior, R. P.; Santos, M. M.; Pereira, J. F.; Silva, D. B.; Santos, G. R.; Reis, M. P. B.; Giongo, M. (2026). Comportamento do fogo em fitofisionomia de Cerrado típico no Tocantins. *Journal of Biotechnology and Biodiversity* 14(1). Artigo (UFT). https://sistemas.uft.edu.br/periodicos/index.php/JBB/article/download/21224/24355/101036 [S: resumo, métodos e tab. 1]
- Mistry, J.; Schmidt, I. B.; Eloy, L.; Bilbao, B. (2019). New perspectives in fire management in South American savannas: the importance of intercultural governance. *Ambio* 48: 172-179. Artigo de perspectiva. https://doi.org/10.1007/s13280-018-1054-7 [TI]
- Rodrigues, C. A.; Zirondi, H. L.; Fidelis, A. (2021). Dataset for article: Fire frequency affects fire behavior in open savannas of the Cerrado. Zenodo (UNESP). Conjunto de dados do artigo de *Forest Ecology and Management* 482: 118850. https://doi.org/10.5281/zenodo.5724408 [TI das duas planilhas; o artigo não foi lido]
- Silva, L. J.; Dick, D. P.; Neckel, D.; Nóbrega, G. N.; Rodrigues, R. A. R.; Barbosa, R. I.; Cordeiro, R. C. (2022). Effects of fire on soil organic matter in northern Amazonian forest fragments. *Acta Amazonica* 52: 13-22. Artigo. https://doi.org/10.1590/1809-4392202100133 [S: resumo e introdução]

**Pergunta 3**

- Alencar, A. A. C. (2010). *Spatial and temporal determinants of forest fires on the Amazonian deforestation frontier: implications for current and future carbon emissions.* Tese de doutorado, University of Florida. Orientador: Daniel Zarin. https://ufdc.ufl.edu/UFE0042496/00001 [S: resultados do cap. 4 sobre distância da borda]
- Alencar, A. A.; Brando, P. M.; Asner, G. P.; Putz, F. E. (2015). Landscape fragmentation, severe drought, and the new Amazon forest fire regime. *Ecological Applications*. Artigo. DOI 10.1890/14-1528.1 [S: resumo, métodos e resultados, na versão aceita]
- Balch, J. K.; Nepstad, D. C.; Brando, P. M.; Curran, L. M.; Portela, O.; de Carvalho, O.; Lefebvre, P. (2008). Negative fire feedback in a transitional forest of southeastern Amazonia. *Global Change Biology* 14(10): 2276-2287. Artigo. https://doi.org/10.1111/j.1365-2486.2008.01655.x [R, no índice OpenAlex]
- Barbosa, R. I.; Fearnside, P. M. (2000). As lições do fogo. *Ciência Hoje* 27(157), a partir da p. 34. Artigo de divulgação, no mesmo arquivo de Cochrane (2000). [S: p. 35 a 37]
- Brando, P. M.; Soares-Filho, B.; Rodrigues, L.; Assunção, A.; Morton, D.; Tuchschneider, D.; Fernandes, E. C. M.; Macedo, M. N.; Oliveira, U.; Coe, M. T. (2020). The gathering firestorm in southern Amazonia. *Science Advances* 6(2): eaay1632. Artigo. DOI 10.1126/sciadv.aay1632 [S: texto principal, sem o suplemento]
- Citó, A. C.; Xaud, H. A. M.; Pequeno, P. A. C. L.; Barbosa, R. I.; Castilho, C. V.; Barni, P. E.; Xaud, M. R. (s.d.). Distribuição espaço-temporal das cicatrizes de fogo em florestas da região sul de Roraima. Capítulo 4 de livro do PRONAT (UFRR), p. 99 e seguintes; título e ano do livro a completar. https://www.infoteca.cnptia.embrapa.br/infoteca/handle/doc/1182965 [S: introdução e resultados]
- Cochrane, M. A. (2000). O grande incêndio de Roraima. *Ciência Hoje* 27(157): 26-33 (páginas pela numeração do PDF). Artigo de divulgação. https://dataserver-coids.inpe.br/queimadas/queimadas/Publicacoes-Impacto/material3os/roraima98_cienciahoje.pdf [S: p. 28 e 29]
- Cochrane, M. A.; Alencar, A.; Schulze, M. D.; Souza Jr., C. M.; Nepstad, D. C.; Lefebvre, P.; Davidson, E. A. (1999). Positive feedbacks in the fire dynamic of closed canopy tropical forests. *Science* 284(5421): 1832-1835. Artigo. https://woodwellclimate.org/wp-content/uploads/2015/09/CochraneScience.99.pdf [TI]
- De Faria, B. L.; Brando, P. M.; Macedo, M. N.; Panday, P. K.; Soares-Filho, B. S.; Coe, M. T. (2017). Current and future patterns of fire-induced forest degradation in Amazonia. *Environmental Research Letters* 12: 095005. Artigo. https://doi.org/10.1088/1748-9326/aa69ce [S: métodos, eq. 1 a 6, e resultados]
- Fonseca, M. G.; Anderson, L. O.; Arai, E.; Shimabukuro, Y. E.; Xaud, H. A. M.; Xaud, M. R.; Madani, N.; Wagner, F. H.; Aragão, L. E. O. C. (2017). Climatic and anthropogenic drivers of northern Amazon fires during the 2015-2016 El Niño event. *Ecological Applications* 27(8): 2514-2527. Artigo. https://doi.org/10.1002/eap.1628 [R, no índice OpenAlex]
- Holdsworth, A. R.; Uhl, C. (1997). Fire in Amazonian selectively logged rain forest and the potential for fire reduction. *Ecological Applications* 7(2): 713-725. Artigo. Cópia em https://dataserver-coids.inpe.br/queimadas/queimadas/Publicacoes-Impacto/material3os/1997_Holdsworth_etal_Fire_ESA_DE3os.pdf [S: resumo, introdução, métodos e resultados de secagem]
- Nepstad, D. C.; Moreira, A. G.; Alencar, A. A. (1999). *A floresta em chamas: origens, impactos e prevenção de fogo na Amazônia.* Programa Piloto para a Proteção das Florestas Tropicais do Brasil, Brasília, 202 p. Livro. https://dataserver-coids.inpe.br/queimadas/queimadas/Publicacoes-Impacto/material3os/1999_Nepstad_etal_OrigensFogoAMZ_LivroFC_DE3os.pdf [S: p. 50 a 60 e 105 a 108]
- Peres, C. A. (1999). Ground fires as agents of mortality in a Central Amazonian forest. *Journal of Tropical Ecology* 15: 535-541. Comunicação curta. https://dataserver-coids.inpe.br/queimadas/queimadas/Publicacoes-Impacto/material3os/1999_Peres_Ground_Fires_JTE_DE3os.pdf [TI]
- Silvestrini, R. A. (2008). *Modelo probabilístico de ignição e propagação de fogo em áreas de floresta na Amazônia brasileira.* Dissertação de mestrado, Análise e Modelagem de Sistemas Ambientais, UFMG. Orientador: Britaldo Silveira Soares Filho; coorientador: Renato Martins Assunção. https://dataserver-coids.inpe.br/queimadas/queimadas/Publicacoes-Impacto/material3os/2008_Silvestrini_ModeloProbabilistico_DissertacaoMSC_UFMG_DE3os.pdf [S: cap. 3 inteiro e equações do cap. 2]
- Xaud, H. A. M. (2013). *Abordagem multisensor aplicada ao monitoramento de florestas tropicais atingidas por incêndios em Roraima.* Tese de doutorado em Sensoriamento Remoto, INPE. Orientador: João Roberto dos Santos. http://urlib.net/8JMKD3MGP7W/3DRRE8E [R, e tab. 4.2 com as seções 4.2.3 e 4.2.4]
- Xaud, H. A. M.; Xaud, M. R. (2016). Situação dos incêndios florestais em Roraima: muito fogo e pouca água. Nota técnica, Embrapa Roraima. DOI 10.13140/RG.2.1.4244.2001 [TI]

**Pergunta 4**

- Benali, A.; Guiomar, N.; Gonçalves, H.; Mota, B.; Silva, F.; Fernandes, P. M.; Mota, C.; Penha, A.; Santos, J.; Pereira, J. M. C.; Sá, A. C. L. (2023). The Portuguese Large Wildfire Spread database (PT-FireSprd). *Earth System Science Data* 15: 3791-3818. Artigo de dados. https://doi.org/10.5194/essd-15-3791-2023 [S: resumo, seções 3.1 e 4, tabelas do apêndice]
- Cruz, M. G.; Alexander, M. E. (2014). Uncertainty in model predictions of wildland fire rate of spread. Em: Viegas, D. X. (ed.), *Advances in Forest Fire Research*, Imprensa da Universidade de Coimbra, p. 466-477. Capítulo de anais; resume o artigo de 2013 dos mesmos autores, que não abriu. https://hdl.handle.net/10316.2/34150 [TI]
- Farguell, A.; Mandel, J.; Haley, J.; Mallia, D. V.; Kochanski, A.; Hilburn, K. (2021). Machine learning estimation of fire arrival time from Level-2 active fires satellite data. *Remote Sensing* 13(11): 2203. Artigo. https://doi.org/10.3390/rs13112203 [S: resumo, método, p. 2 a 9, e resultados]
- Filippi, J. B.; Mallet, V.; Nader, B. (2014). Evaluation of forest fire models on a large observation database. *Natural Hazards and Earth System Sciences* 14: 3077-3091. Artigo. https://doi.org/10.5194/nhess-14-3077-2014 [S: seções 1, 3 e 4.1 a 4.2]
- Liu, T.; Randerson, J. T.; Chen, Y.; Morton, D. C.; Wiggins, E. B.; Smyth, P.; Foufoula-Georgiou, E.; Nadler, R.; Nevo, O. (2024). Systematically tracking the hourly progression of large wildfires using GOES satellite observations. *Earth System Science Data* 16: 1395-1424. Artigo de dados. https://doi.org/10.5194/essd-16-1395-2024 [S: resumo, seções 2.5, 3.1 e 3.4.1]
- Parks, S. A. (2014). Mapping day-of-burning with coarse-resolution satellite fire-detection data. *International Journal of Wildland Fire* 23: 215-223. Artigo. Cópia aberta em https://www.umt.edu/media/leopold/pubs/802.pdf [S: resumo, métodos e resultados]
- Schroeder, W.; Oliva, P.; Giglio, L.; Csiszar, I. A. (2014). The New VIIRS 375 m active fire detection data product: algorithm description and initial assessment. *Remote Sensing of Environment* 143: 85-96. Artigo. https://doi.org/10.1016/j.rse.2013.12.008 [S: resumo e seções 2, 3.1 e 4]

**Pergunta 5**

- Allaire, F.; Filippi, J.-B.; Mallet, V. (2018). Generation and evaluation of ensemble simulations of wildfire spread for probabilistic forecast. Em: Viegas, D. X. (ed.), *Advances in Forest Fire Research 2018*, Imprensa da Universidade de Coimbra, p. 71-80. Capítulo de anais. https://doi.org/10.14195/978-989-26-16-506_6 [S: método, caso e resultados, p. 4 a 10]
- Matzen, L. E.; Howell, B. C.; Trumbo, M. C. S.; Divis, K. M. (2023). Numerical and visual representations of uncertainty lead to different patterns of decision making. *IEEE Computer Graphics and Applications*, set./out. de 2023. Artigo; lida a versão de autor dos Sandia National Laboratories (SAND2023-07505J), no repositório OSTI; DOI e endereço a completar. [S: métodos e resultados]
- Padilla, L. M.; Ruginski, I. T.; Creem-Regehr, S. H. (2017). Effects of ensemble and summary displays on interpretations of geospatial uncertainty data. *Cognitive Research: Principles and Implications* 2: 40. Artigo. https://doi.org/10.1186/s41235-017-0076-1 [S: resumo, introdução e resultados]
- Pinto, R. M. S.; Benali, A.; Sá, A. C. L.; Fernandes, P. M.; Soares, P. M. M.; Cardoso, R. M.; Trigo, R. M.; Pereira, J. M. C. (2016). Probabilistic fire spread forecast as a management tool in an operational setting. *SpringerPlus* 5: 1205. Artigo. https://doi.org/10.1186/s40064-016-2842-9 [S: métodos, p. 8 a 11, resultados e discussão]

**Pergunta 6**

- Alexander, M. E. (2000). Fire behaviour as a factor in forest and rural fire suppression. Forest Research Bulletin 197; New Zealand Fire Service Commission Research Report 21. Relatório. https://www.fireandemergency.nz/assets/Documents/Research-and-reports/Report-21-Fire-Behaviour-as-a-factor-in-Forest-and-Rural-Fire-Supression.PDF (lido pela cópia do Internet Archive) [S: p. 3 a 7 e legendas das figuras 3 e 9]
- Alexander, M. E.; Fogarty, L. G. (2002). A pocket card for predicting fire behaviour in grasslands under severe burning conditions. Fire Technology Transfer Note 25, 8 p. Nota técnica. https://cfs.nrcan.gc.ca/pubwarehouse/pdfs/22777.pdf (cópia do Internet Archive) [TI do texto; o cartão, em imagem, não foi lido]
- Donovan, V. M.; Fogarty, D. T.; Twidwell, D. (2023). Spot-fire distance increases disproportionately for wildfires compared to prescribed fires as grasslands transition to *Juniperus* woodlands. *PLOS ONE* 18(4): e0283816. Artigo. https://doi.org/10.1371/journal.pone.0283816 [S: resumo, métodos e início dos resultados]
- Frederick, K. (2005). Prometheus fire growth model update: design and incorporation of spotting and breaching of fire break functionality. Slides de oficina, fRI Research (Alberta). https://friresearch.ca/data/null/CDFR_LCF_2005_04_Prsnttn_PrometheusFireGrowthModelUpdate.pdf [TI do texto dos slides]
- ICMBio (2010). Manual para formação de brigadista de prevenção e combate aos incêndios florestais. Brasília. Apostila. https://dataserver-coids.inpe.br/queimadas/queimadas/Publicacoes-Impacto/material3os/2010_ICMBIO_ApostilaBrigadistaPrevencaoIncendios_MMA_DE3os.pdf [S: cap. 12]
- Price, O. F.; Borah, R.; Maier, S. W. (2014). Role of weather and fuel in stopping fire spread in tropical savannas. *Austral Ecology* 39(2): 135-144. Artigo. https://doi.org/10.1111/aec.12021 [R, no índice OpenAlex]
- Price, O. F.; Edwards, A. C.; Russell-Smith, J. (2007). Efficacy of permanent firebreaks and aerial prescribed burning in western Arnhem Land, Northern Territory, Australia. *International Journal of Wildland Fire* 16(3): 295-307. Artigo. https://doi.org/10.1071/WF06039 [R, no índice OpenAlex]
- Swedosh, W.; Hilton, J. (2021). Incorporating directionality in the modelling of firebreaks using a two-dimensional dynamic fire spread simulator. 24th International Congress on Modelling and Simulation (MODSIM2021). Anais. https://mssanz.org.au/modsim2021/papers/G3/swedosh.pdf [S: resumo e seções 1 e 2]
- Swedosh, W.; Hilton, J.; Prakash, M. (2017). Modelling firebreaks in a two-dimensional dynamic fire spread simulator. MODSIM2017. Anais. https://mssanz.org.au/modsim2017/H10/swedosh.pdf [S: seções 1 e 2]
- Wilson, A. A. G. (1988). Width of firebreak that is necessary to stop grass fires: some field experiments. *Canadian Journal of Forest Research* 18(6): 682-687. Artigo. https://doi.org/10.1139/x88-104 [R, no índice OpenAlex]

**Pergunta 7**

- Cruz, M. G.; Kilinc, M.; Gould, J. S.; Anderson, W. R. (2024). Observations of wildfire spread dynamics in southern Australian grasslands. *International Journal of Wildland Fire* 33(9): WF24095. Artigo. https://doi.org/10.1071/WF24095 [TI por extração automática da página; conferir os números no PDF]
- CSR/UFMG (2020). Desenvolvimento de um sistema para prever o risco de espalhamento do fogo no Cerrado: relatório de progresso semestral (Projeto FIP-Cerrado). Relatório técnico. https://csr.ufmg.br/fipcerrado/wp-content/uploads/2019/12/relatorio_fip.pdf [S: seções 2.02 e 5]
- Lima, G. S.; Torres, F. T. P.; Costa, A. G.; Félix, G. A.; Silva Júnior, M. R. (2018). Avaliação da eficiência de combate aos incêndios florestais em unidades de conservação brasileiras. *Floresta* 48(1): 113-122. Artigo (UFV). https://doi.org/10.5380/rf.v48i1.53550 [TI]
- Ministério do Meio Ambiente e Mudança do Clima (2026). Boletim do Fogo Brasil 2026, n. 07. Boletim oficial. https://www.gov.br/mma/pt-br/assuntos/controle-ao-desmatamento-queimadas-e-ordenamento-ambiental-territorial/boletim-do-fogo-brasil-2026/boletim-7-2026_final.pdf [TI]
- Plucinski, M. P. (2013). Modelling the probability of Australian grassfires escaping initial attack to aid deployment decisions. *International Journal of Wildland Fire* 22: 459-468. Artigo. https://doi.org/10.1071/WF12019 [R]
- Plucinski, M. P. (2019). Determining wildfire suppression effectiveness; Quantifying the effect of wildfire suppression actions. *CSIRO PyroPage* 22 e 24. Notas técnicas de 2 p. https://research.csiro.au/pyropage/ [TI]
- Schmidt, I. B.; e outros (2018). Fire management in the Brazilian savanna: first steps and the way forward. *Journal of Applied Ecology* 55: 2094-2101. Artigo. https://doi.org/10.1111/1365-2664.13118 [S: resultados, tab. 1 e fig. 3; lista de autores a completar]

**Pergunta 8**

- Andrews, P. L. (2012). Modeling wind adjustment factor and midflame wind speed for Rothermel's surface fire spread model. USDA Forest Service, RMRS-GTR-266, 39 p. Relatório técnico. https://www.fs.usda.gov/rm/pubs/rmrs_gtr266.pdf (cópia do Internet Archive) [S: p. 2 a 16 e tab. 5 a 7]
- Lawson, B. D.; Armitage, O. B. (2008). Weather guide for the Canadian Forest Fire Danger Rating System. Canadian Forest Service, Edmonton, 73 p. Guia técnico. https://cfs.nrcan.gc.ca/pubwarehouse/pdfs/29152.pdf (cópia do Internet Archive) [S: p. 13, 16 e 17]
- Lotufo, J. B. S.; Machado, N. G.; Lotufo Neto, N.; Santos, L. O. F.; Querino, C. A. S.; Querino, J. K. A. S.; Curado, L. F. A.; Biudes, M. S. (2025). Avaliação de produtos de reanálise e sensoriamento remoto para estimativa da velocidade do vento no Centro-Oeste do Brasil. *Revista Brasileira de Geografia Física* 18(5): 3859-3871. Artigo. https://periodicos.ufpe.br/revistas/rbgfe/article/download/261612/50157 [S: resumo, métodos e resultados]
- Open-Meteo (s.d.). Weather Forecast API: documentação. https://open-meteo.com/en/docs [S: variáveis horárias e modelos, por ferramenta de resumo]
- Penman, T. D.; e outros (2020). Effect of weather forecast errors on fire growth model projections. *International Journal of Wildland Fire* 29(11): 983-994. Artigo. https://doi.org/10.1071/WF19199 [R; lista de autores a completar]

**Pergunta 9**

- Andreae, M. O. (2019). Emission of trace gases and aerosols from biomass burning: an updated assessment. *Atmospheric Chemistry and Physics* 19: 8523-8546. Revisão. https://doi.org/10.5194/acp-19-8523-2019 [S: tab. 1]
- Barni, P. E.; Manzi, A. O.; Condé, T. M.; Barbosa, R. I.; Fearnside, P. M. (2016). Spatial distribution of forest biomass in Brazil's state of Roraima, northern Amazonia. *Forest Ecology and Management* 377: 170-181. Artigo. https://inct-servamb.inpa.gov.br/Publ_livres/2016/Barni_et_al-Roraima_biomass.pdf [S: seção 3 e tab. 3 e 4]
- Gomes, L.; Schüler, J.; Silva, C.; Alencar, A.; Zimbres, B.; Arruda, V.; e outros (2024). Impacts of fire frequency on net CO2 emissions in the Cerrado savanna vegetation. *Fire* 7(8): 280. Artigo. https://doi.org/10.3390/fire7080280 [S: resumo e seções 1 e 2]
- IPCC (2006). *2006 IPCC Guidelines for National Greenhouse Gas Inventories*, vol. 4, cap. 2. Diretriz. https://www.ipcc-nggip.iges.or.jp/public/2006gl/pdf/4_Volume4/V4_02_Ch2_Generic.pdf [S: seção 2.4, eq. 2.27 e tab. 2.4 a 2.6; conferir as tabelas visualmente antes de citar linha a linha]
- Martins, F. S. R. V.; Xaud, H. A. M.; Santos, J. R.; Galvão, L. S. (2012). Effects of fire on above-ground forest biomass in the northern Brazilian Amazon. *Journal of Tropical Ecology* 28(6): 591-601. Artigo. https://doi.org/10.1017/S0266467412000636 [R]
- Observatório do Clima, SEEG (2026). Nota metodológica do setor Mudança de Uso da Terra e Florestas (SEEG 13). Relatório técnico. https://seeg.eco.br/wp-content/uploads/2026/01/SEEG13-NM-MUT-BR.pdf [S: p. 41 e 42 e tabelas do anexo de fogo]
- Silva, C. V. J.; Aragão, L. E. O. C.; Young, P. J.; e outros (2020). Estimating the multi-decadal carbon deficit of burned Amazonian forests. *Environmental Research Letters* 15: 114023. Artigo. https://doi.org/10.1088/1748-9326/abb62c [S: resumo, métodos e seção 3; lista de autores a completar]
- Withey, K.; Berenguer, E.; Palmeira, A. F.; Espírito-Santo, F. D. B.; Lennox, G. D.; Silva, C. V. J.; Aragão, L. E. O. C.; Ferreira, J.; França, F.; Malhi, Y.; Rossi, L. C.; Barlow, J. (2018). Quantifying immediate carbon emissions from El Niño-mediated wildfires in humid tropical forests. *Philosophical Transactions of the Royal Society B* 373: 20170312. Artigo. https://pmc.ncbi.nlm.nih.gov/articles/PMC6178445/ [TI por extração automática da página]

**Pergunta 10**

- Mistry, J.; Berardi, A. (2005). Assessing fire potential in a Brazilian savanna nature reserve. *Biotropica* 37(3): 439-451. Artigo. https://dataserver-coids.inpe.br/queimadas/queimadas/Publicacoes-Impacto/material3os/2005_Mistry_etal_AssessingFirePotential_Biotropica_DE3os.pdf [S: resumo, métodos e parte dos resultados]
- Neale, T.; Vergani, M.; Begg, C.; Kilinc, M.; Wouters, M.; Harris, S. (2021). 'Any prediction is better than none'? A study of the perceptions of fire behaviour analysis users in Australia. *International Journal of Wildland Fire* 30(12): 946-953. Artigo. https://doi.org/10.1071/WF21100 [TI por extração automática da página; tabelas em imagem não lidas]
- Rapp, C. E.; Courtney, K. L.; Franz, S. T.; Colavito, M. M.; Aldworth, T. L.; Cheng, A. S. (2026). Wildfire decision support tools: barriers, facilitators, and future directions for effectiveness. *Fire Ecology* 22: 71. Revisão. https://doi.org/10.1186/s42408-026-00484-6 [S: resumo, resultados e tab. 2 em parte]
- White, B. L. A.; Ribeiro, G. T.; Souza, R. M. (2013). Building fuel models and simulating their surface fire behavior in the "Serra de Itabaiana" National Park, Sergipe, Brazil. *Floresta* 43(1): 27-38. Artigo. https://doi.org/10.5380/rf.v43i1.28034 [S: resumo e tabelas de resultados]

---

## 6. Não conferidas

Não abriram, são pagas ou só apareceram em trecho de buscador. **Não sustentam nenhuma recomendação acima.**

| Referência | Por que não entrou | O que se esperava dela |
|---|---|---|
| Balch, J. K. et al. (2022). Warming weakens the night-time barrier to global fire. *Nature* 602: 442-448 | Paga; só o resumo | Limiar de déficit de pressão de vapor por tipo de vegetação, abaixo do qual o fogo não segue à noite. É a peça que mais falta na pergunta 1 |
| Luo, K. et al. (2024). Versão final na *Nature* 627: 321-327 | Paga; usada a pré-publicação | Números finais da queima noturna |
| Podur, J.; Wotton, B. M. (2011). Defining fire spread event days for fire-growth modelling. *IJWF* 20(4): 497-507 | Página deu erro | Definição de dia de propagação pelo tempo |
| Finney, M. A. et al. (2011). A method for ensemble wildland fire simulation. *Environmental Modeling & Assessment* 16 | Erro 403 | Horas de queima por classe de perigo no FSPro |
| Finney, M. A.; Grenfell, I. C.; McHugh, C. W. (2009). Modeling containment of large wildfires. *Forest Science* 55(3): 249-255 | Erro 403 | Probabilidade de contenção conforme os dias de pouco crescimento |
| Parisien, M.-A. et al. (2005). Burn-P3 (relatório NOR-X-405) | Página de erro | Distribuição de dias e horas de queima |
| Giglio, L. (2007). *Remote Sensing of Environment* 108: 407-421 | Paga; usado o capítulo da tese | O mesmo ciclo diurno, na versão revisada |
| Cheney, Gould e Catchpole (1998); Cheney e Sullivan (2008) | Pagos | Umidade de extinção do capim, no original |
| Leonard, S. (2009). Predicting sustained fire spread in Tasmanian native grasslands. *Environmental Management* 44 | Arquivo sob embargo | Limiar de vai ou não vai em capim |
| Oliveira, U. et al. (2021). *Forest Ecology and Management* 482: 118889 | Paga | Probabilidade de propagação e carga no Cerrado |
| Bilbao, B. et al. (2006). Fire behaviour in experimental savanna burnings in Gran Sabana. Anais da V International Conference on Forest Fire Research | Não localizado. Trecho de buscador fala em 0,02 a 0,47 m/s e 152 a 4.574 kW/m: **não usar** | Taxa e intensidade na savana vizinha do lavrado |
| Bilbao, B.; Leal, A.; Méndez, C.; Delgado-Cartay, M. D. (2009). Capítulo em *Tropical Fire Ecology*, p. 451-480; Bilbao, Leal e Méndez (2010), *Human Ecology* 38: 663-673 | Fechados | Tabelas das queimas experimentais; borda savana e floresta |
| Barbosa, R. I. (2001). Tese de doutorado, INPA, sobre as savanas de Roraima | Não está em repositório aberto | Observações de campo de queimadas no lavrado |
| Barbosa, R. I.; Campos, C.; Pinto, F.; Fearnside, P. M. (2007). The "Lavrados" of Roraima. *Functional Ecosystems and Communities* 1(1): 29-41 | Cópia veio vazia | Sazonalidade e fisionomias |
| Miranda, H. S.; Bustamante, M. M. C.; Miranda, A. C. (2002). The fire factor. Em *The Cerrados of Brazil* | Erro 403 | Taxa e intensidade das queimas do Projeto Fogo |
| Rodrigues, Zirondi e Fidelis (2021), o artigo; Kauffman, Cummings e Ward (1994); Castro e Kauffman (1998); Oliveras et al. (2013) | Fechados; só o resumo ou só os dados | Umidade relativa e altura do vento nas queimas; taxa por fisionomia |
| Costa, N. L. et al. (2013), produtividade de *Trachypogon plumosus* em Roraima | PDF baixado e não lido | Curva de acúmulo de matéria seca |
| Uhl, C.; Kauffman, J. B. (1990). *Ecology* 71 | Não abriu | Origem dos dias sem chuva e do limiar de 12% (ou 15%, conforme quem cita) |
| Cochrane, M. A.; Schulze, M. D. (1999). *Biotropica* 31(1): 2-16. DOI 10.2307/2663955 | Só o registro bibliográfico | Fração da área inflamável por histórico de queima |
| Barni, P. E.; Pereira, V. B.; Manzi, A. O.; Barbosa, R. I. (2015). *Environmental Management* 55(5): 1124-1138. DOI 10.1007/s00267-015-0447-7 | Só o registro bibliográfico (confirma os autores) | 97,7% da floresta queimada na zona de influência da savana |
| Soares-Filho, B. et al. (2012). *Landscape Ecology* 27(4): 585-598; Silvestrini, R. A. et al. (2011). *Ecological Applications* 21(5): 1573-1590 | PDF baixado e não lido; só o resumo | Equações do modelo de fogo de sub-bosque no Xingu |
| Cochrane, M. A.; Laurance, W. F. (2002). Fire as a large-scale edge effect in Amazonian forests | PDF baixado e não lido | Frequência de fogo por distância da borda |
| Cruz, M. G.; Alexander, M. E. (2013). *Environmental Modelling & Software* 47: 16-28 | Paga; usado o capítulo de 2014 | Tabelas completas do erro por modelo |
| Cruz, M. G.; Alexander, M. E.; Kilinc, M. (2022). Wildfire rates of spread in grasslands under critical burning conditions. *Fire* 5(2): 55 | Erro 403 | Regra de bolso da taxa em capim, em função do vento a 10 m |
| Sá, A. C. L. et al. (2017). *Remote Sensing of Environment* 190: 302-317 | Página recusou | Medidas de discrepância entre simulação e focos |
| Cardil, A. et al. (2019). *Journal of Environmental Management* | Não abriu | Reinício de simulações com focos de satélite |
| Finney et al. (2011), FSPro (já citado acima); Cruz (2010), conjunto para capim, citado por Pinto et al. (2016) | Não abertos | Variáveis perturbadas, amplitudes e número de membros nos sistemas operacionais |
| Pistas do pedido que a busca interrompida não chegou a procurar: sistema americano de apoio à decisão (Noonan-Wright et al.), Phoenix e Spark na Austrália, ELMFIRE, PFAS e Burn-P3 no Canadá | Não buscadas | Como cada sistema operacional monta e comunica o envelope |
| Artigo de 2024 sobre a avaliação de simuladores usados em operação na Austrália (*IJWF*, WF23028) | O arquivo baixado era uma página de erro | Quanto os simuladores operacionais erram em área e em taxa |
| Wilson (1988), texto completo; Price et al. (2007) e Price et al. (2014), textos completos | Pagos; só o resumo entrou | Coeficientes da equação de transposição; tabelas de probabilidade por tipo de barreira |
| Cheney, P.; Sullivan, A. (2008). *Grassfires*, 2ª ed. | Livro, não aberto | Capítulo de aceiros e distâncias de salto em capim |
| Soares, Batista e Tetto, *Incêndios florestais: controle, efeitos e uso do fogo* (UFPR); manuais do Prevfogo; estudos de aceiro negro | Não localizados em acesso aberto | Como se dimensiona aceiro no Brasil |
| Koo et al. (2010), revisão de salto de fagulhas; Syphard et al. (2011) | Não abertos | Distâncias de salto; eficácia de faixas de contenção |
| Finney, M. A. et al. (2011), FSim. *SERRA* 25: 973-1000; Reimer, Thompson e Povak (2019). *Fire* 2(4): 60; Duff e Tolhurst (2015). *IJWF* 24(6): 735-748 | Erro 403 ou texto pago | Como os simuladores representam a supressão |
| Plucinski (2019), as duas revisões na *Current Forestry Reports* 5 | Pedem login; lidas só pelas notas PyroPage 22 e 24 | Revisão completa da eficácia do combate |
| Santos, F. L. M. et al. (2021). Prescribed burning reduces large, high-intensity wildfires and emissions in the Brazilian savanna. *Fire* 4(3): 56 | PDF baixado e não lido; só o resumo | Limites de tamanho e duração que separam manejo de incêndio |
| Kruijt, B. et al. (2000). *Boundary-Layer Meteorology* 94: 297-331 | Exigiu autenticação | Vento dentro do dossel amazônico |
| Albini e Baughman (1979); Turner e Lawson (1978) | Só citados por Andrews (2012) e Lawson e Armitage (2008) | Origem dos fatores de redução do vento |
| Cruz e Alexander (2019), regra dos 10%; Gualtieri (2021 ou 2022); Wagenbrenner et al. (2016) | Não abertos | Regras de bolso da taxa; confiabilidade do ERA5 para vento |
| Atlas do Potencial Eólico Brasileiro; trabalhos da UFRR sobre vento em Roraima | Não abertos; só reportagens | Vento medido no lavrado |
| MCTI, Quarta Comunicação Nacional, relatório de referência de uso da terra | Não aberto | Como o inventário nacional trata fogo sem desmatamento, no original |
| Pereira, V. B., tese do INPA sobre cenários de emissões de Roraima | Erro 404 no repositório | Emissões por tipo de floresta |
| Rapp et al. (2020); Noble e Paveglio (2020); Neale e May (2018) | Só pelo que a revisão de Rapp et al. (2026) cita, ou acesso restrito | Uso do sistema americano de apoio à decisão; analistas de comportamento do fogo na Austrália |
| Dissertação da UFV (2003) com FARSITE no Parque Estadual Serra do Rola-Moça; Carapiá (2006), tese da UFRJ, Parque Nacional da Tijuca; dissertação do INPA sobre ferramentas de gestão do fogo | Repositórios devolveram erro | Teste de uso operacional de simulador no Brasil |
| Pinto et al. (2020) e Libonati et al., sistema ALARMES; Barradas et al. (2020); Berlinck e Batista (2020) | Não abertos | Ferramentas em uso pelo Prevfogo e pelo ICMBio |
