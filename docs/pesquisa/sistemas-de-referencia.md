# Sistemas de referência e o que aprendemos com eles

> **Notas de trabalho.** O levantamento bibliográfico foi feito com assistência de IA: a primeira pessoa ("li", "abri") e as siglas de confirmação indicam o que o agente abriu e leu. O autor revisou as conclusões que entraram no produto, não cada fonte.

Pesquisa de 21/11/2026 sobre simuladores de propagação já em uso, para o Propaga seguir o que os sistemas operacionais fazem e não inventar um modelo sem base. Os números de artigos marcados com "conferir" precisam ser lidos na fonte original antes de entrar no código.

## Quem já faz isso

| Sistema | Quem | Método | O que aproveitar |
|---|---|---|---|
| [FISC-Cerrado](https://agencia.fapesp.br/41868) | UFMG, UnB, ICMBio, INPE | Simula a propagação em todo o Cerrado três vezes ao dia (6h, 10h, 15h), com clima, relevo, combustível e fatores humanos. Prevê direção, duração, área, biomassa consumida e emissões de CO2 | É o precedente brasileiro. Cobre o Cerrado, **não o lavrado de Roraima**. Mostra que o júri pode cobrar emissões evitadas |
| FARSITE e [FlamMap](https://owfflammaphelp62.firenet.gov/Tech_Topics/Tech_MTT.htm) | Serviço Florestal dos EUA | Taxa de propagação de Rothermel, forma elíptica do fogo, e o algoritmo de tempo mínimo de percurso (MTT, Finney 2002), que gera uma grade de **hora de chegada do fogo** | O MTT: a grade de hora de chegada vira direto as curvas de 3, 6 e 12 h |
| FSPro e FSim | Serviço Florestal dos EUA | Milhares de simulações MTT com clima variado, somadas num mapa de **probabilidade de queima** | É assim que os sistemas operacionais mostram incerteza |
| [Cell2Fire](https://arxiv.org/pdf/1905.09317) | Univ. do Chile e Berkeley, código aberto | Grade de células com taxa de propagação por célula; até 30 vezes mais rápido que o Prometheus, com acurácia parecida | Prova que o método em células é aceito e rápido |
| Prometheus | Canadá | Propagação por ondas (Huygens), como o FARSITE | Só referência |
| [Wildfire Analyst](https://publish.csiro.au/wf/Fulltext/WF22128) | Technosylva, comercial, usado pelo CAL FIRE | Simulações automáticas para cada foco novo; avaliado em 1.853 incêndios reais (2019 a 2021) | O fluxo "foco novo gera simulação" e a validação em eventos reais |
| [Autômato de Alexandridis (2008)](https://dspace.lib.ntua.gr/xmlui/handle/123456789/18520?show=full) | Acadêmico, Grécia | Probabilidade de queima por célula: base × vegetação × densidade × vento × declividade | Era o plano original. É simples, mas a saída não tem unidade de tempo real e depende muito dos parâmetros |

Um TCC da UFU (2025) que fez um autômato celular para o Cerrado concluiu que o modelo é [muito sensível aos parâmetros](https://repositorio.ufu.br/bitstream/123456789/47538/1/DesenvolvimentoModeloBaseado.pdf). Isso reforça a troca de método abaixo.

## Lição 1: trocar o autômato de probabilidade por taxa de propagação e hora de chegada

O plano original era um autômato celular com uma regra de probabilidade por classe. Os sistemas operacionais fazem diferente, e o Propaga deve segui-los:

1. Cada célula recebe uma **taxa de propagação em metros por minuto**, calculada do combustível, do vento, da umidade e da declividade.
2. O fogo tem forma elíptica: avança rápido na cabeça, devagar nos flancos e quase nada na retaguarda.
3. Um algoritmo de caminho mínimo (Dijkstra, como no MTT) calcula a **hora de chegada do fogo em cada célula**.
4. As curvas de 3, 6 e 12 horas são os contornos dessa grade.

Vantagens: a saída tem unidades reais, que um brigadista confere com a própria experiência; é determinístico e testável; roda em menos de um segundo no navegador; e compara direto com o horário das detecções de satélite.

## Lição 2: incerteza por conjunto de simulações

Rodar dezenas de simulações variando vento (velocidade e direção) e umidade dentro do erro da previsão. A fração de simulações que queima cada célula é a probabilidade de queima. A faixa "provável" é onde a maioria queima, e a de "pior caso" é onde alguma queima. É o método do FSPro, e substitui a ideia vaga de "faixas de projeção".

## Lição 3: os dois regimes de fogo com ciência por trás

**Lavrado (capim):**

- O modelo de referência para campo de capim é o de [Cheney, Gould e Catchpole (1998)](https://www.publish.csiro.au/WF/WF9980001), da CSIRO. Entradas: vento a 10 m, umidade do combustível morto e grau de cura do capim. A relação é linear abaixo de 5 km/h de vento e uma potência com expoente menor que 1 acima disso. Coeficientes: conferir no artigo.
- Queimas experimentais brasileiras em capim *Trachypogon spicatus* ([Juvanol et al., 2024](https://revistas.ufpr.br/floresta/article/download/88052/52352/391328)) confirmam que o vento é a variável que mais explica o comportamento do fogo. *Trachypogon* é o gênero de capim dominante no lavrado, então esse dado serve para calibrar. Conferir os valores no artigo.
- Em toda a Amazônia Legal, savanas e campos têm as [maiores taxas de propagação](https://oa.tib.eu/renate/bitstream/123456789/11889/1/s10113-022-02012-z.pdf) entre as classes de cobertura.

**Floresta (fogo de sub-bosque):**

- O fogo rasteiro avança devagar: medições de campo indicam de 0,17 a 0,23 m/min, e a NASA fala em [até cerca de 0,5 m/min](https://www.jpl.nasa.gov/news/hidden-wildfires-taking-big-toll-on-amazon-rainforest/), queimando por semanas.
- Há um limiar: a floresta só fica suscetível quando a umidade da serrapilheira cai abaixo de [cerca de 23%](https://www.woodwellclimate.org/wp-content/uploads/2015/09/RayetalEcolAppl.05.pdf) (Ray et al., 2005). Acima disso, a floresta funciona como barreira.
- Em Roraima, os incêndios florestais se concentram em anos de seca forte e na [zona de influência da savana](https://link.springer.com/doi/10.1007/s00267-015-0447-7).

Regra que sai daí: a mata é barreira em condição normal e vira combustível lento quando a seca passa do limiar. O fogo do lavrado que encosta na mata para ou entra, conforme a umidade. Esse é o diferencial do Propaga, agora com base publicada. A [área de savana de Roraima](https://philip.inpa.gov.br/publ_livres/Preprints/2005/burnt%20area%20sav%20v_10-eng.htm) é o maior bloco contínuo de savana da Amazônia, com cerca de 40 mil km² (Barbosa e Fearnside, 2005).

## Lição 4: validar como os artigos validam

- **Índice de Sørensen:** duas vezes a área de sobreposição dividida pela soma das áreas simulada e observada. Mede o acerto da forma, mas [não o do tempo](https://www.publish.csiro.au/WF/fulltext/WF12202).
- **Erro de hora de chegada:** comparar a hora simulada com a hora da primeira detecção VIIRS em cada ponto. As detecções têm incerteza de posição: o pixel tem 375 m, e um estudo de assimilação usa [cerca de 2 km](https://arxiv.org/pdf/2204.00686) de tolerância.
- Mostrar os dois números na tela, num evento real de Roraima, com a mancha simulada sobre os focos observados.

## Onde entra a experiência de campo

O que nenhum outro time da trilha tem é quem já combateu fogo no lavrado. Pontos em que o conhecimento do autor vale mais que os artigos:

1. **Taxas reais:** velocidade típica da cabeça do fogo no lavrado com vento fraco, moderado e forte, para conferir a calibração.
2. **Barreiras:** o que de fato segura o fogo em Roraima (rios, igarapés, buritizais, matas de galeria, estradas, aceiros) e com que largura.
3. **Ciclo do dia:** a que horas o fogo acelera e quando "deita" à noite.
4. **Linguagem da saída:** cabeça, flancos e retaguarda, e o que um chefe de guarnição precisa ler em 10 segundos para decidir.
5. **Evento de validação:** qual queimada recente de Roraima, conhecida do autor e visível nos dados públicos do FIRMS, usar como caso de teste. Só dados públicos; nenhum registro interno do CBMRR.

## Fontes não confirmadas

- ELMFIRE e Pyrecast (previsões públicas de propagação na Califórnia): a busca não trouxe detalhes do método.
- Fórmula exata de Alexandridis (2008) e coeficientes de Cheney (1998): só o formato geral foi confirmado.
