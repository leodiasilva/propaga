# Teses, dissertações e artigos: o que orienta o Propaga

Pesquisa de 22/11/2026. Complementa [artigos-cientificos.md](artigos-cientificos.md), [sistemas-de-referencia.md](sistemas-de-referencia.md), [calibracao.md](calibracao.md), [satelites-de-fogo.md](satelites-de-fogo.md) e [barreiras.md](barreiras.md), e não repete o que está lá.

**Situação deste arquivo:** versão parcial. As perguntas 1 a 4 estão respondidas. As perguntas 5 a 10 entram no próximo commit.

## Como ler

**Método.** Seis frentes de busca (BDTD, repositórios do INPA, INPE, UFMG, UFRR, Embrapa, SciELO, revistas internacionais), em português, inglês e espanhol. Quatro frentes foram interrompidas por limite de uso antes de fechar as fichas; o que ficou sem ficha foi reaberto ou foi para a lista de não conferidas. Os PDFs abertos estão em `dados/brutos/bibliografia/`, fora do git.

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

## 1. Resumo: o que muda no nosso trabalho

1. **A meia-vida de 4 h não tem precedente publicado na forma, mas tem no tamanho.** Nenhum sistema aberto nesta pesquisa reduz a taxa com as horas decorridas. Eles limitam as horas de queima por dia, os dias em que o fogo anda, ou apagam a célula pela umidade. Em 12 h, a meia-vida de 4 h equivale a 5 h de fogo em plena velocidade (conta nossa). A literatura dá de 4 a 7 h de queima por dia. O defeito é a referência: ela conta do início da simulação, e não da hora do relógio, e nunca religa no dia seguinte. Vale até 12 h; além disso, subestima.
2. **O avanço observado nos nossos pares pode ser, em boa parte, erro de posição do satélite.** O perímetro derivado do VIIRS tem incerteza de cerca de 500 m, e a taxa calculada só por satélite fica abaixo da real quando o intervalo é longo. Na nossa linha de base, o avanço observado é quase o mesmo nos pares de até 2 h e nos de 8 a 13 h, em todas as classes: algumas centenas de metros. É a assinatura de um piso de medida. Se o teste da [recomendação A1](#antes-de-2411) confirmar, o multiplicador ×12 da mata e parte dos 65% "dentro do dobro" estão medindo ruído.
3. **Na mata, a literatura contradiz dois pontos do motor.** O limiar de 4 dias sem chuva vale para borda, clareira e mata explorada ou já queimada; a floresta primária fechada não cruzou o limiar em 16 dias. E nenhuma medida de campo de fogo de sub-bosque passa de 1,0 m/min; em Roraima, a frente andou 0,95 ± 0,46 km por dia em 2003. O pior caso do motor leva o fogo de mata a vários quilômetros em 12 h.
4. **Quase todo o fogo florestal fica perto da borda.** 97% da área a até 1 ou 2 km de áreas abertas. A distância da borda é a variável que falta na classe "floresta".
5. **Não existe taxa de propagação medida em campo no lavrado de Roraima.** A calibração por satélite é a única evidência local. O que há de novo é carga e fração morta: 3,2 t/ha, 84% morta, numa pastagem nativa sem queima. Essa carga fica perto do mínimo que sustenta fogo em savanas africanas (2 a 2,4 t/ha), o que dá base física ao multiplicador baixo do lavrado.
6. **A nossa métrica é mais larga que a da literatura.** "Entre a metade e o dobro" equivale a erro de −50% a +100%. O padrão proposto para pesquisa é ±35%, e em incêndios reais os modelos erram de 33% a 59% em média. Vale publicar também o erro percentual médio e o viés.
7. **O fogo de sub-bosque dorme à noite em ano normal e não dorme em seca forte.** Isso sustenta o pior caso sem enfraquecimento e sugere um gatilho: umidade relativa noturna abaixo de 60%.
8. **Quem já fez isto no Brasil filtrou o combate.** O FISC-Cerrado validou só com incêndios não combatidos. O nosso cenário provável é o fogo como aconteceu, com combate; dois documentos do projeto ainda dizem coisas diferentes sobre isso.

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

- **A meia-vida de 4 h em horas equivalentes** (conta nossa: integral de 2^(−t/4)): 2,3 h em 3 h; 3,7 h em 6 h; 5,0 h em 12 h; 5,7 h em 24 h; teto de 5,8 h. Fica dentro da janela diária publicada. Só que, de 12 para 24 h, a meia-vida quase não acrescenta avanço (razão de 1,1), enquanto um fogo com horas de queima por dia dobra.
- **O exagero de 2,9 vezes de 6 a 12 h é do tamanho esperado** se o fogo anda de 4 a 6 h em cada 12 e a projeção corre o tempo todo.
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

- **"Cerca de 4 dias sem chuva" não vale para todas as matas.** Vale para clareira, borda e mata explorada (5 a 6 dias). A primária fechada não cruzou o limiar em 16 dias e só queimou em estiagens de meses. O limiar que tiramos dos incêndios de Roraima (`calibracao.md`) é o do que o satélite vê queimar "na floresta", que é justamente borda e mata degradada.
- **A taxa de base de 0,2 a 0,5 m/min está certa. O ×12 não é sub-bosque.** De 2,4 a 6 m/min é de 2 a 46 vezes as medidas de campo (0,13 a 1,01 m/min). Em 12 h, o provável (com a meia-vida) leva a mata de 0,7 a 1,8 km; o pior caso (×2, sem meia-vida), de 3,5 a 8,6 km (contas nossas). Em Roraima se mediu cerca de 1 km por dia.
- **A distância da borda é a variável que falta.** Aplicar o multiplicador calibrado só perto de área aberta e deixar o interior na taxa de campo é o que a literatura sustenta.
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

  O avanço é da mesma ordem nos dois intervalos e nas três classes, e é do tamanho do erro de posição do VIIRS. Combina com três fatos já registrados no projeto: direção observada quase aleatória, sobreposição quase nula e fogo "de floresta" a 4,4 m/min, que nenhuma medida de campo sustenta. A leitura atual ("o fogo apaga entre as passagens") e esta preveem a mesma coisa nos pares longos; o que as separa é o caso nulo da recomendação A1.
- **A reconstituição já mede a hora como intervalo** (decisão 4 de `docs/produto/reconstituicao.md`), que é a formulação de Farguell et al. Falta contar "solo limpo" só onde a passagem viu sem nuvem.
- **A medida agregada da reconstituição** (o modelo anda 0,32 vez o fogo real em área, e 2,9 vezes em avanço nos pares longos) mostra duas métricas dando sinais opostos sobre o mesmo motor. É o aviso de Filippi et al.: nenhuma medida sozinha serve.

**Lacuna que sobra**

- Ninguém valida hora de chegada dentro da cicatriz, contra passagens, em savana tropical. As bases com hora são de Portugal, Califórnia e Córsega.
- Erro de hora, em horas, das reconstruções por VIIRS: não publicado. Por construção, é o intervalo entre passagens.
- Correção para o viés baixo da taxa de satélite: não encontrada. O que se faz é marcar a confiança de cada estimativa ou fechar o intervalo com satélite geoestacionário.
- Sá et al. (2017), Cruz, Alexander e Kilinc (2022) e Cardil et al. (2019) não abriram.

### Perguntas 5 a 10

Entram no próximo commit: incerteza e conjunto de cenários, barreiras e salto de fogo, efeito do combate, vento, emissões e uso de simuladores por brigadas.

---

## 3. Recomendações

### Antes de 24/11

Ajuste de parâmetro ou de texto com base firme, e os dois testes que decidem se os números podem congelar.

| # | O que fazer | Fonte | Ganho esperado | Esforço |
|---|---|---|---|---|
| A1 | **Testar o piso de medida.** (a) Mediana do avanço observado por faixa de intervalo (1 a 2, 2 a 3, 3 a 6, 6 a 12 h): se não cresce com o intervalo, é piso. (b) Caso nulo: pares de mata de 1 a 2 h, em que a medida de campo permite no máximo 60 a 120 m (1,0 m/min). O que passar disso é piso ou não é fogo de sub-bosque. (c) O mesmo por tamanho do pixel. Se confirmar: tirar da calibração os pares com avanço abaixo do piso e recalibrar | Chen et al. 2022, p. 12; Schroeder et al. 2014, p. 86; Benali et al. 2023, p. 3801 | Diz se o ×12 da mata e parte dos 65% medem fogo ou ruído. É o que mais pesa no congelamento | 1 a 2 h de script sobre os casos já em disco; a recalibração leva minutos |
| A2 | **Teste que separa meia-vida de horas de queima.** Nos eventos com passagens a 12 e a 24 h, a razão entre o avanço de 24 h e o de 12 h. A meia-vida prevê 1,1; horas de queima por dia preveem 2 | BurnP3+; Ziel et al. 2015; Andela et al. 2019, tab. 2; Santos et al. 2021, p. 8 | Decide se a meia-vida pode ir além de 12 h. Se a razão for perto de 2, a reconstituição de vários dias não pode usá-la contada do início | 1 a 2 h |
| A3 | **Se A1 confirmar o piso: mata com teto de campo.** Taxa da mata limitada a 1,0 m/min em todos os cenários | Brando et al. 2014, tab. 1 (máximo medido); Cochrane et al. 1999, tab. 1; Fearnside et al. 2013, p. 107 | O pior caso da mata sai de 3,5 a 8,6 km em 12 h para até 0,7 km, na ordem do medido em Roraima | Um parâmetro e nova medida da cobertura do pior caso |
| A4 | **Texto do limiar da mata** (`README.md:36` e a nota da tela): "borda de mata, mata explorada ou já queimada passam a queimar com cerca de 4 dias sem chuva; a floresta fechada precisa de semanas" | Holdsworth e Uhl 1997, p. 713 e 720; Cochrane 2000, p. 29 | Tira uma afirmação que a literatura contradiz | Minutos |
| A5 | **Texto da meia-vida** (`README.md:54` e `calibracao.md`): dizer que é empírica, que nenhum sistema publicado usa essa forma, que em 12 h equivale a 5 h de fogo em plena velocidade, e que vale até 12 h | Santos et al. 2021, p. 8; Giglio 2006, tab. 5.2; Oliveira et al. 2023, p. 2 | O júri lê um limite declarado, com a régua da literatura ao lado | Minutos |
| A6 | **Publicar erro percentual médio e viés** ao lado de "dentro do dobro", e dizer que metade a dobro é mais largo que ±35% | Cruz e Alexander 2014, p. 469 a 474 | Deixa a validação comparável com a literatura | 1 h (os pares já estão calculados) |
| A7 | **Um só texto sobre o combate.** `ibama-sisfogo.md:33` diz que o motor simula o fogo livre; desde a meia-vida, o provável é o fogo típico, com o combate que houve, e o pior caso é o fogo livre | Oliveira et al. 2023, p. 8 (o FISC validou só com incêndios não combatidos) | Coerência entre documentos | Minutos |

### Antes de 27/11

Não mexem nos números do motor.

| # | O que fazer | Fonte | Ganho esperado | Esforço |
|---|---|---|---|---|
| B1 | **Nível de confiança por evento na reconstituição** (número de passagens, intervalo médio, tamanho do pixel), como a base portuguesa | Benali et al. 2023, tab. A2 | A ficha diz quando a medida é fraca | Meio dia |
| B2 | **Forma por passagem** (Sørensen da área simulada contra a observada na hora da passagem), ao lado do erro de hora e da ordem | Filippi et al. 2014, p. 3081; Chen et al. 2022, tab. 6 | Uma medida a mais, porque nenhuma sozinha serve | Meio dia |
| B3 | **Aviso de noite seca para a mata:** com umidade relativa noturna prevista abaixo de 60%, a tela diz que o fogo de mata tende a atravessar a noite | Morton et al. 2013, fig. 3c; Brando et al. 2014, p. 6349 | Informação que o chefe de guarnição usa, sem mudar a projeção | Meio dia |
| B4 | Demais itens (painel de carbono da mata, classes de combate por intensidade, exportar a projeção): **no próximo commit**, com as perguntas 5 a 10 | | | |

### Depois do concurso

| # | O que fazer | Fonte | Ganho esperado | Esforço |
|---|---|---|---|---|
| C1 | **Trocar a meia-vida por um fator pela hora do relógio,** em sino: pico entre 13 e 15,5 h, largura a calibrar entre 1,1 e 2,4 h de desvio-padrão, piso noturno de 2% a 10%; janela mais estreita na mata. Calibrar com o GOES, que fecha o intervalo de 12 h | Andela et al. 2015, tab. 1; Giglio 2006, tab. 5.2; Liu et al. 2024 | Projeção de 24 h e mais; reconstituição de vários dias | Dias; pede ADR |
| C2 | **Mata em classes,** pela distância da borda e pela degradação: borda, explorada e já queimada (5 a 9 dias sem chuva); aberta e de transição (9 a 16); densa intacta (mais de 16, por déficit hídrico) | Holdsworth e Uhl 1997; Alencar 2010, cap. 4; Alencar et al. 2015; Cochrane et al. 1999 | Tira o fogo irreal mata adentro | Dias; nova grade e recalibração |
| C3 | **Umidade da serrapilheira pelo déficit de pressão de vapor e pelo dossel,** no lugar da reta por dias sem chuva | De Faria et al. 2017, eq. 2 a 5 (conferir as equações com Ray et al. 2005) | Liga a mata ao tempo previsto | Dias |
| C4 | **Cura e carga do capim por classe de tempo desde a queima** (queimou nesta estação; no ano anterior; há 2 anos ou mais), com carga mínima para sustentar o fogo | Costa et al. 2010 e 2012; Cardoso et al. 2022, p. 2; Gomes et al. 2020, p. 5 | Variável física no lugar de parte do ×0,28 | Dias; depende de cicatriz da estação |
| C5 | **Queimas experimentais no lavrado,** com vento a 10 m, umidade, carga e fração morta. É a lacuna que nenhuma fonte cobre | Lacuna das perguntas 2 e 3 | Primeira taxa medida no lavrado; resultado publicável | Projeto de pesquisa |
| C6 | **Teste externo do motor** na base portuguesa de progressão, que é aberta e tem nível de confiança | Benali et al. 2023 | Validação fora de Roraima, em dado com hora | Dias |

---

## 4. Contradições entre a literatura e o que o projeto diz hoje

| Onde | O que diz | O que a literatura diz | Fonte |
|---|---|---|---|
| `README.md:36` | A mata "só passa a queimar depois de cerca de 4 dias seguidos sem chuva" | Vale para borda, clareira e mata explorada (5 a 6 dias). Floresta primária fechada: 18% de umidade no 16º dia, sem cruzar o limiar | Holdsworth e Uhl 1997, p. 713 e 720 |
| `docs/pesquisa/calibracao.md:142` e `src/clima.js:111` | Umidade da serrapilheira em linha reta de 30% a 8% em 12 dias, igual para toda mata | A secagem depende da abertura do dossel: 6 dias em clareira grande, 15 em clareira média, mais de 16 em floresta primária | idem |
| `docs/pesquisa/calibracao.md:70` e `src/motor/calibracao.json` (`velocidade."2"`) | Floresta ×12: "de 2,4 a 6 m/min" | Máximo medido em campo: 1,01 m/min, na borda, em seca. Roraima, 2003: 0,95 ± 0,46 km por dia | Brando et al. 2014, tab. 1; Fearnside et al. 2013, p. 107 |
| `src/cenarios.js:28` | No fogo mais rápido, a mata anda ×2 sobre o ×12, sem meia-vida | De 3,5 a 8,6 km em 12 h (conta nossa), várias vezes o medido | idem |
| `docs/pesquisa/calibracao.md:30` | O avanço menor nos pares longos é porque o fogo "apaga, ou para à noite" | Também é o esperado de um piso de medida: o perímetro VIIRS tem incerteza de cerca de 500 m, e o avanço observado é quase igual nos pares curtos e longos | Chen et al. 2022, p. 12 |
| `docs/pesquisa/calibracao.md:32` | O fogo "de floresta" a 4,4 m/min seria queima de derrubada | Explicação mais simples: 4,4 m/min em 1 a 2 h são 260 a 530 m, o tamanho do erro de posição | idem |
| `docs/pesquisa/calibracao.md:265` contra `docs/pesquisa/ibama-sisfogo.md:33` | Um diz que o provável inclui o combate; o outro, que o motor simula o fogo livre | O FISC-Cerrado separou os casos: validou só com incêndios não combatidos | Oliveira et al. 2023, p. 8 |
| `README.md:54` | A meia-vida representa "a noite, o combate e o fim do capim" | Nenhum sistema publicado usa decaimento com as horas; usam horas de queima por dia e extinção por umidade. A noite, sozinha, já dá a ordem de grandeza | BurnP3+; Oliveira et al. 2023, p. 7; Santos et al. 2021, p. 8 |
| `docs/produto/reconstituicao.md:124` | "O `decaimento` […] hoje não existe, então não entra" | O ajuste existe desde 22/11 (`src/motor/calibracao.json`). Num evento de vários dias, a meia-vida contada do início quase para o fogo depois de 12 h, e o fogo de savana dura 4,6 dias em média | Andela et al. 2019, tab. 2 |
| `README.md:44` e a aba Confiança | "Dentro do dobro" como medida única de acerto | Equivale a −50% a +100%. O padrão de pesquisa é ±35%; a literatura reporta erro percentual médio e viés | Cruz e Alexander 2014, p. 474 |
| `src/motor/parametros.js:3` e `src/clima.js:8` | "PROVISÓRIO: […] ainda precisam ser conferidos nos artigos originais" | Já conferidos em `artigos-cientificos.md` (seção 5) e calibrados (ADR 0004). O comentário ficou velho | |

---

## 5. Referências conferidas

Acesso em 22/11/2026 em todas. O nível de leitura está entre colchetes.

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
