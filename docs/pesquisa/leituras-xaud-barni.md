# Leituras de Xaud, Barni e da base da regra dos 4 dias (26/11/2026)

> **Notas de trabalho.** O levantamento bibliográfico foi feito com assistência de IA: a primeira pessoa ("li", "abri") e as siglas de confirmação indicam o que o agente abriu e leu. O autor revisou as conclusões que entraram no produto, não cada fonte.

Pedido do autor depois do parecer de uma pesquisadora de fogo na Amazônia (26/11): ler por inteiro os trabalhos de Haron Xaud (Embrapa Roraima) e Paulo Barni (UERR) que estavam só citados pelo resumo, e procurar neles e nas fontes primárias a base da regra da mata (a serrapilheira passa do limiar de queima com cerca de 4 dias sem chuva). Ela sugeriu também testar a regra com os dois; a consulta é do autor, e o rascunho das perguntas está no fim.

**Critério fixado antes de ler:** mudança no motor só com fonte aberta e lida por inteiro, com o ano e a fase do ENOS da medida conferidos (2026 é El Niño forte), e só se melhorar o teste pelo critério já registrado. Resumo não sustenta mudança.

**Marcas:** TC = texto completo lido; R = só resumo; N = não abriu.

## O que a regra é e de onde veio

A umidade da serrapilheira cai em linha reta de 30% (dia de chuva) a 8% (12 dias sem chuva) e passa da umidade de extinção da mata (23%) com cerca de 4 dias (`src/clima.js`, [calibração](calibracao.md#secura-da-mata-dias-sem-chuva-do-inpe)). O limiar veio dos próprios dados: o fogo em mata de Roraima passa a aparecer mais que o esperado entre 4 e 7 dias sem chuva, comparado com o fundo dos dias sem chuva do INPE de 08/2023 a 03/2026. Nenhuma fonte primária de campo em Roraima foi usada.

## Trabalhos lidos

### Silva, Xaud, Oliveira e outros (2006), Apiaú (TC)

Boletim de Pesquisa 3 da Embrapa Roraima, [PDF](http://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/1112281/1/bp032006monitoramentomaris.pdf). Estação meteorológica na floresta do Apiaú, 2000 a 2003.

- Critério de risco (p. 7): umidade relativa abaixo de 50% e temperatura acima de 33 °C, tirados de Barbosa e outros (2004), artigo de divulgação na *Ciência Hoje* sobre o material combustível; vento acima de 4 m/s (Soares, 1985). Mês crítico: 15 dias ou mais nessas condições.
- 2003, ano de El Niño, teve incêndios em março (p. 10); a umidade relativa baixa acompanha os focos de calor (p. 11, fig. 3).
- **Não traz** chuva diária, dias sem chuva, umidade da serrapilheira nem velocidade do fogo.
- **Para o Propaga:** não confirma nem contradiz os 4 dias. Os limiares são de umidade do ar e temperatura, numa escala que o motor já cobre pela umidade do capim (McArthur).

### Xaud (2013), tese de doutorado do INPE (TC)

[urlib.net/8JMKD3MGP7W/3DRRE8E](http://urlib.net/8JMKD3MGP7W/3DRRE8E). Sensoriamento remoto da floresta queimada em 1998, 2003 e 2007 no Apiaú.

- Chuva só como climatologia (cap. 3, de Mourão Jr. e outros, 2006): 1.844 mm por ano, abaixo de 100 mm por mês de setembro a abril e abaixo de 60 mm de dezembro a março.
- Os fogos de 1998 foram "predominantemente de sub-bosque", com mortalidade de 8% a 21% no dossel e de 36% a 78% no sub-bosque (citando Ibama 1998, Santos e outros 1998, Barbosa e Fearnside 1999).
- **Não traz** dias sem chuva antes das queimas, umidade do combustível, velocidade nem duração do fogo.
- **Para o Propaga:** confirma o fogo de sub-bosque como o fogo típico da mata de Roraima, que é o que o motor representa. Não toca na regra.

### Fonseca, Anderson, Arai, Shimabukuro, Xaud, Xaud e outros (2017) (R)

*Ecological Applications* 27(8): 2514-2527, [doi:10.1002/eap.1628](https://doi.org/10.1002/eap.1628). Só o resumo abriu (Wiley, PubMed e Semantic Scholar). O El Niño de 2015-16 no norte da Amazônia: de dezembro de 2015 a março de 2016, 59% da área teve chuva de janeiro um desvio-padrão ou mais abaixo da média, e 38% teve focos um desvio-padrão ou mais acima. A distância a estradas e o efeito direto do ENOS foram os principais preditores do fogo (MaxEnt). **Sem número de dias sem chuva ou de umidade no resumo.** A pesquisadora que deu o parecer é coautora: o texto completo pode ser pedido a ela.

### Barbosa, Xaud, Silva e Cattâneo (2004), "Cinzas na Amazônia" (TC)

*Ciência Hoje* 35(207): 22-27, artigo de divulgação, [ResearchGate](https://www.researchgate.net/publication/287912555_Cinzas_na_Amazonia_-_incendios_florestais_reencontram_Roraima). É a fonte que o boletim de 2006 cita para os limiares de risco. Campo em Roraima de 1999 a 2003, que inclui o El Niño de 2002-03.

- Umidade do material combustível no pico da seca, medida de 15 em 15 a 30 em 30 dias entre 11 h e 15 h: **12% a 18% na floresta primária sem fogo recente; 8% a 12% na floresta atingida pelo fogo ao menos uma vez desde 1998**; abaixo de 8% perto das frentes de fogo.
- Usa 10% de umidade do material como limiar de risco.
- **Para o Propaga:** as duas faixas ficam abaixo da umidade de extinção da mata no motor (23%), e a seca da tela vai até 8%. Confirma que, no pico da seca de anos de El Niño, a mata de Roraima fica inflamável, e que a mata já queimada seca mais. Não dá a curva no tempo nem o número de dias, e por isso não muda a regra. O piso de 8% do motor coincide com o limite de baixo da mata já queimada.

### Xaud e Xaud (2016), "Muito fogo e pouca água" (TC)

Nota técnica de duas páginas, de 02/02/2016, [ResearchGate](https://www.researchgate.net/publication/293487002_Situacao_dos_Incendios_Florestais_em_Roraima_muito_fogo_e_pouca_agua). Janeiro de 2016, El Niño forte: 1.754 focos de calor no mês, contra a média anual de 1.596, e cerca de 4 vezes o janeiro de 2003. Focos persistindo mais de 15 dias na região de Roxinho, Campos Novos e Repartimento. **Sem número de chuva ou de secura.** Dá apoio qualitativo ao horizonte longo dos incêndios em El Niño, que a vitrine de incêndios passados já mostra.

### Barni, Pereira, Manzi e Barbosa (2015) (R)

*Environmental Management* 55(5): 1124-1138. Só o resumo abriu (PubMed; o texto é pago). De 2000 a 2010, 97,7% dos 3.020 km² de floresta queimada ficaram na zona de influência da savana, e os incêndios foram mais frequentes nela em anos de El Niño. **Para o Propaga:** reforça que a mata que queima em Roraima é a de borda com o lavrado, a mesma de onde vieram os casos da regra dos 4 dias.

### INPE, Método do cálculo do Risco de Fogo, versão 11 (2019) (TC)

Setzer, Sismanoglu e Santos, [PDF no INPE](http://mtc-m21c.sid.inpe.br/col/sid.inpe.br/mtc-m21c/2019/11.21.11.03/doc/publicacao.pdf). É o método por trás dos dias sem chuva usados na calibração.

- Os "dias de secura" (PSE) são os dias seguidos "sem nenhuma precipitação" nos últimos 120 dias; quando choveu, a chuva de cada janela (1 dia, 2, 3, 4, 5, 6 a 10, ... 91 a 120) reduz o PSE por um fator exponencial.
- A sensibilidade muda com a vegetação pela constante A: 1,5 na ombrófila densa, 2,0 na floresta de contato e campinarana, 2,4 na savana arbórea, 3,0 na savana e 6,0 na pastagem. A floresta densa precisa de cerca de 4 vezes mais dias de secura que o pasto para o mesmo risco básico.
- **Não define um limiar em milímetros** para o dia sem chuva. O comentário de `scripts/baixar_risco_fogo.py` diz "chuva <= 1 mm" para o produto NDSC; a origem desse 1 mm não foi achada no método e fica a conferir.
- **Para o Propaga:** o INPE separa a mata de contato com a savana (A = 2,0) da densa (1,5), a mesma separação que os dados de Roraima sugerem. O motor usa uma regra só para toda a mata.

### Uhl e Kauffman (1990) (R)

*Ecology* 71: 437-449, [resumo](https://esajournals.onlinelibrary.wiley.com/doi/10.2307/1940299). Pará, Amazônia oriental, estação seca de ano comum (200 a 400 mm em 6 meses). O pasto sustentou fogo 24 h depois da chuva, as clareiras da floresta explorada com 5 a 6 dias sem chuva, a capoeira com 8 a 10, e **a floresta primária não sustentou fogo nem depois de mais de 30 dias sem chuva**. O texto completo não abriu.

- **Para o Propaga:** é a origem clássica dos dias sem chuva por tipo de vegetação. Os 5 a 6 dias da floresta explorada ficam perto dos 4 dias tirados dos incêndios de Roraima, e a primária de ano comum fica muito acima. Não contradiz a regra, que saiu do fogo que de fato aconteceu (em mata de borda e alterada), mas mostra o limite dela: **aplicada à mata fechada em ano comum, a regra deixa o fogo entrar cedo demais**. Em El Niño forte, a mata fechada de Roraima também queimou (1998), e o README já diz isso.

### Buscados e não lidos

- **Monitoramento de material combustível vegetal em áreas de risco de incêndios florestais no território sul de Roraima, município de Rorainópolis** (Embrapa, [página da publicação](https://www.embrapa.br/busca-de-publicacoes/-/publicacao/1144596/monitoramento-de-material-combustivel-vegetal-em-areas-de-risco-de-incendios-florestais-no-territorio-sul-de-roraima-municipio-de-rorainopolis)). **Não abriu** (a página da Embrapa falhou duas vezes). Pelo título, mede a umidade da serrapilheira na mata do sul do estado: é o trabalho mais próximo da regra dos 4 dias, e o primeiro a pedir aos autores.
- Barni e outros (2025), sobre o El Niño de 2023-24: já citado em [teses-e-artigos.md](teses-e-artigos.md) com a p. 3 lida; a busca desta noite não achou outra cópia.
- Uhl, Kauffman e Cummings (1988), *Oikos* 53: 176-184, condições para o fogo na Amazônia venezuelana: não abriu.

## O que os dados do próprio Propaga dizem (26/11)

Dois testes novos, com os mesmos dados da regra:

1. **Fora da amostra** (`scripts/calibracao/secura_reteste.py`). A regra saiu dos casos de 08/2023 a 03/2026. Nos 194 casos de fogo em mata de 04/2026 a 25/11/2026, que ela não viu, e com o fundo dos mesmos meses, a razão casos ÷ fundo fica abaixo de 1 até 3 dias e passa de 1 na faixa de 4 a 7 dias (1,33, com intervalo de 90% de 1,03 a 1,61). Os números estão na [calibração](calibracao.md#reteste-fora-da-amostra-2611).
2. **Mata de borda contra mata de interior** (`scripts/calibracao/secura_por_vizinhanca.py`), para ver se a separação do INPE e de Uhl e Kauffman aparece em Roraima. Os 1.008 casos de fogo em mata foram separados pela vizinhança num raio de cerca de 3 km: borda do lavrado (10% ou mais de lavrado ou campo úmido, 258 casos), mata aberta pelo uso (20% ou mais de pasto, 289) e interior (o resto, 461). **Nos três grupos a razão passa de 1 na mesma faixa, de 4 a 5 dias** (borda 1,09; aberta 1,47; interior 1,28), e a mediana dos dias sem chuva no dia do fogo fica entre 5 e 6,5. Os dados não pedem limiares diferentes.

O "interior" a 3 km não é mata intacta: o fogo que o satélite registra em mata de Roraima é quase todo em floresta alterada, e o que não acontece não vira caso. Por isso o teste não desmente Uhl e Kauffman; diz que, onde o fogo de fato aparece em mata em Roraima, o limiar é o mesmo.

## Síntese

- **Nenhuma fonte lida dá a curva de secagem da serrapilheira em Roraima** (umidade por dia sem chuva). A regra continua sendo uma hipótese do projeto sustentada pela ocorrência do fogo nos dados do INPE e do Censipam, agora testada fora da amostra e por vizinhança.
- **O que as fontes confirmam:** no pico da seca de El Niño, a umidade do material na mata de Roraima fica em 12% a 18% (primária) e 8% a 12% (já queimada), abaixo da extinção de 23% do motor (Barbosa e outros, 2004); o fogo típico da mata é de sub-bosque (Xaud, 2013); a mata que queima está na borda do lavrado (Barni e outros, 2015).
- **O que as fontes limitam:** em ano comum, a floresta primária pode resistir a mais de 30 dias sem chuva (Uhl e Kauffman, 1990, no Pará). A regra, aplicada a toda mata, erra para o lado do fogo nesse caso. Em 2026, ano de El Niño forte, o erro vai para o lado seguro.
- **Mudança no motor: nenhuma.** O critério fixado antes de ler pedia fonte com a curva medida e ganho no teste; nada disso apareceu.
- **Mudança na tela: nenhuma.** O README já diz que o limiar foi tirado dos incêndios de Roraima e aplicado a toda mata.

## Perguntas para Haron Xaud e Paulo Barni (rascunho para o autor enviar)

Curtas, cada uma com o que o Propaga faz hoje, para a resposta poder ser "sim", "não" ou um número:

1. **A regra dos 4 dias.** O Propaga considera que a serrapilheira da mata passa a queimar com cerca de 4 dias seguidos sem chuva (dia chuvoso: mais de 3 mm), e que no limite seco chega a 8% de umidade com 12 dias. Tiramos isso da frequência do fogo em mata nos dados do INPE e do Censipam de 2023 a 2026, e o número se manteve nos casos de 2026. Bate com o que vocês mediram em campo, por exemplo no monitoramento de Rorainópolis? Esse trabalho tem a umidade da serrapilheira dia a dia depois da chuva?
2. **Mata primária e alterada.** Uhl e Kauffman (1990) acharam 5 a 6 dias para a floresta explorada e mais de 30 para a primária no Pará. Em Roraima, numa seca de El Niño como a de 2026, vale separar as duas? Há um mapa aberto de floresta explorada ou já queimada no estado que vocês recomendem (por exemplo, as cicatrizes do sul de Roraima)?
3. **A velocidade na mata.** O motor usa o fogo de sub-bosque de alguns metros por minuto, e 3 a 4 vezes mais rápido na mata explorada, como em Barni e outros (2021). Vocês têm medidas de velocidade ou de altura de chama nos incêndios de 2016, 2024 ou 2026?
4. **O lavrado.** Não achamos queima experimental publicada no lavrado com velocidade medida. Existe alguma, mesmo não publicada?
5. **O uso.** A tela diz para não usar o Propaga para posicionar equipe, e sim para priorizar o que avisar e proteger. Para quem trabalha com fogo em Roraima, a projeção de 3 horas com o pior caso ajuda nisso?
