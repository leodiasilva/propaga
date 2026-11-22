# Changelog

## 22/11/2026

- Condição da mata automática, como novo padrão da tela. A mata seca com os dias sem chuva e passa a queimar com cerca de 4 dias, limiar tirado dos incêndios de Roraima comparados com os dias sem chuva do INPE. No navegador, os dias vêm da chuva do Open-Meteo, e a tela diz quantos são e se a mata segura o fogo. Nos casos de teste, o erro cai de 0,89 (mata sempre úmida, o padrão antigo) para 0,74.
- O cenário de fogo mais rápido considera a mata queimando pela borda. Com a mata automática, o pior caso cobre 81% dos avanços observados no treino e 87% no teste. Quando a mata segura o fogo no cenário provável, a tela mostra o pior caso assim mesmo.
- O texto de validação diz que os 62% foram medidos com a mata em condição de queimar.
- Testada e descartada a umidade do capim pelo déficit de pressão de vapor: errou mais que a relação de McArthur (0,81 contra 0,65).
- Novos scripts de análise: `secura.mjs`, `secura_fundo.py` e `modos_da_mata.mjs`.

## 21/11/2026

- Pior caso medido nos incêndios reais (`scripts/calibracao/espalhamento.mjs`). Variar só o vento e a umidade cobria 59% dos avanços observados no treino, e nem o triplo da amplitude chegava à meta de 80%. A projeção ganhou um sexto cenário, o fogo duas vezes mais rápido que o típico, e o pior caso passou a cobrir 80% do treino e 88% do teste. A nota dos cenários na tela mostra a cobertura. Detalhes em `docs/pesquisa/calibracao.md`.
- `scripts/baixar_risco_fogo.py`: baixa do INPE (Programa Queimadas) os dias sem chuva e o Risco de Fogo diários, recortados para Roraima. `scripts/calibracao/dias_sem_chuva.py` junta esses valores a cada caso.
- Calibração com variantes: `calibrar.mjs` aceita `--umidade-capim dpv` (umidade do capim pelo déficit de pressão de vapor) e `--mata dias-sem-chuva` (secura da mata pelos dias sem chuva). Só grava os ajustes da demo com `--adotar sim`.

- Motor calibrado com incêndios reais de Roraima. Nos 871 avanços de teste (de julho de 2025 em diante, nunca vistos na calibração), o avanço simulado fica entre a metade e o dobro do observado em 62% dos casos, contra 28% sem ajuste. A tela mostra esse número. O vento e a forma da elipse ficaram no valor da literatura, e só a velocidade de cada vegetação foi calibrada: lavrado ×0,28, pasto ×0,29, campo úmido ×0,35, mata seca ×12 e derrubada ×3,8. A variante com tudo livre acertava 2 pontos a mais, mas desligava o vento. Detalhes em `docs/pesquisa/calibracao.md`.
- A taxa da cabeça mostrada no painel passa a usar os mesmos ajustes calibrados da simulação.
- `calibrar.mjs`: opção `--fixos` para manter parâmetros no valor da literatura; o relatório mostra os multiplicadores efetivos e os que bateram no limite, e o resumo de validação vai junto com os ajustes.

- Avaliação dos dados do Ibama (SISFOGO ROI e painéis do Prevfogo) em `docs/pesquisa/ibama-sisfogo.md`. Em Roraima, 79% dos incêndios registrados pelas brigadas federais foram apagados por combate direto, com mediana de 8 ha. Isso explica parte da lentidão observada pelo satélite. Os dados não entram na calibração: o ROI público vai só até 2021, e as queimas prescritas são totais anuais por brigada, sem posição.

- Derrubada recente: `scripts/preparar_desmatamento.py` junta o corte raso do DETER e do PRODES (INPE, TerraBrasilis) num mapa datado. Floresta cortada nos últimos 24 meses vira a classe "derrubada recente", que queima como capim baixo, com velocidade calibrada à parte. Na calibração, cada caso só vê cortes anteriores à própria data.
- Relevo: o motor considera a declividade de cada passo (o fogo sobe a encosta mais depressa do que desce), com a altitude do TOPODATA (INPE) gerada por `scripts/preparar_relevo.py`. Fora do Brasil o terreno é tratado como plano. A calibração também usa a altitude.
- `scripts/calibracao/calibrar.mjs`: otimiza os ajustes do motor nos casos de treino e mede nos de teste, preparando os casos uma vez só.
- Faixas de incerteza: cada simulação roda cinco cenários (o provável e variações de vento e umidade dentro do erro típico da previsão) num processo separado do navegador. O mapa mostra listrado o que só o pior caso alcança em 12 h, e a lista do que está no caminho do fogo marca o que é "só no pior caso". Amplitudes provisórias, a trocar pelo espalhamento medido na calibração.
- Painel de impacto: a cada simulação, a tela lista as localidades, terras indígenas, unidades de conservação e rodovias (inclusive vicinais) que o fogo alcança em 12 h, com a hora estimada de chegada, e a área de lavrado e de floresta em risco, com o carbono do lavrado pela faixa de Barbosa e Fearnside (2005). Camadas geradas por `scripts/preparar_territorio.py` a partir do Painel do Fogo (Funai, ICMBio, MMA) e do SIGGARR (FEMARH).
- Calibração: a medida de avanço usa um mapa de distâncias linear, e a avaliação dos 13.826 casos leva cerca de 2 minutos.
- Regulamento lido no texto oficial (versão de 18/11): `docs/competicao/regulamento.md` corrigido. A restrição de dados é a dado pessoal na demo (item 6.9), e não a dado real de incidente. ADR 0005 (proposta) define as condições para usar pontos de combate do CBMRR só como rótulo na calibração.
- Calibração (ADR 0004, aceita): scripts em `scripts/calibracao/` baixam as passagens de satélite do Censipam e o clima passado, montam 13.826 casos reais e medem o acerto do motor em paralelo. O motor ganhou os ajustes de calibração (multiplicador de velocidade por classe, fator de vento e de elipse), neutros por padrão. Ainda sem resultado: o clima passado está sendo baixado.
- Script do Earth Engine que exporta as cicatrizes mensais do Monitor do Fogo para Roraima (`scripts/gee/exportar_fogo_mensal.js`); exportações de 2020 a 2026 disparadas.
- Pesquisa nas fontes locais (SIGGARR da FEMARH e Embrapa Roraima) em `docs/pesquisa/fontes-locais-roraima.md`: cicatrizes de queimada datadas, queima prescrita, áreas licenciadas para uso do fogo, vicinais e localidades.
- Combustível passa a vir do MapBiomas (coleção 11, 2025) dentro do Brasil, com pasto separado do campo nativo; o WorldCover fica só para fora da fronteira.
- ADR 0004 (proposta): calibrar e validar o motor com eventos reais do Censipam, clima passado e imagens Sentinel-2.
- Pesquisa nas fontes de referência (Brazil Data Cube, Programa Queimadas do INPE, Monitor do Fogo do MapBiomas e um preprint sobre tipificação do uso do fogo) em `docs/pesquisa/fontes-de-referencia.md`, com as melhorias priorizadas. Nada aplicado ao código ainda.
- Eventos de fogo do Painel do Fogo do Censipam como fonte principal: eventos ativos e em observação, frentes das últimas 24 horas e alertas de possível novo evento. Clicar num evento simula a partir da frente de fogo, e a área já atingida não queima de novo. Os focos do INPE viraram camada opcional.
- Resumo do FAQ oficial do Painel do Fogo em `docs/pesquisa/painel-do-fogo-censipam.md`; o texto do alerta passa a dizer o que o número significa (chance de virar evento em 12 h).
- Motor: ignição por várias células ao mesmo tempo.
- Pesquisa de artigos científicos em `docs/pesquisa/artigos-cientificos.md`, com a conferência dos coeficientes do motor e os ajustes sugeridos (ainda não aplicados).
- Clima real: previsão horária do Open-Meteo para o ponto escolhido, com vento e umidade mudando hora a hora dentro da simulação. A umidade do capim é calculada da temperatura e da umidade do ar. Há a opção de informar o clima à mão.
- Focos de calor do INPE no mapa (hoje e ontem), lidos direto pelo navegador. Clicar num foco simula a partir dele.
- Combustível real: grade de 111 m gerada do ESA WorldCover 2021 por `scripts/preparar_combustivel.py`, publicada em blocos PNG. O mapa mostra o uso do solo e a simulação respeita rios e matas. Nova classe "campo úmido" e opção de mata úmida ou seca. O MapBiomas não pôde ser usado: o acesso direto aos arquivos foi fechado.
- Motor de simulação v0: taxa de propagação por classe de combustível (capim pelo modelo de Cheney de 1998; mata com limiar de umidade), forma elíptica e hora de chegada por caminho mínimo em 96 direções. Clique no mapa desenha as faixas de 3, 6 e 12 h e mostra a área em hectares. Combustível ainda uniforme; coeficientes provisórios, a conferir nos artigos.
- Esqueleto do app: Vite, MapLibre GL 6 e Vitest; mapa de Roraima com o limite estadual do IBGE; licença MIT.
- ADR 0002 (tudo no navegador, GitHub Pages) e ADR 0003 (motor por taxa de propagação e hora de chegada).
- Pesquisa dos sistemas de referência (FISC-Cerrado, FlamMap/MTT, FSPro, Cell2Fire, Wildfire Analyst) em `docs/pesquisa/`, com a proposta de trocar o autômato de probabilidade por taxa de propagação e hora de chegada.
- Incorporada a conversa de planejamento: critérios de nota e prêmios, inscrição feita, ADR 0001 (escolha do projeto e ideias descartadas) e as duas opções de stack (Python com API ou tudo no navegador com GitHub Pages).
- Documentação inicial organizada a partir do documento de planejamento do Hack Brasil 2026: visão e escopo do MVP, arquitetura, fontes de dados, regulamento e checklist, cronograma e roteiro do vídeo.
