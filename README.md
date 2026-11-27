<img src="public/logo.svg" width="96" align="right" alt="Logo do Propaga: uma grade de células que se espalha a partir de um ponto" />

# Propaga

**Para onde o fogo vai nas próximas 3, 6 e 12 horas em Roraima, e quem está no caminho.**

Simulador de propagação de incêndios florestais que roda inteiro no navegador, com dados abertos e a previsão do tempo de agora. Projeto do time **Ignis Propaga** no **Hack Brasil 2026**, trilha **Meio ambiente e economia verde**.

| | |
|---|---|
| **Demo** | <https://leodiasilva.github.io/propaga/> |
| **Vídeo (3 min)** | *a publicar* |

| Fogos de agora | Projeção de 3, 6 e 12 horas | Incêndio passado sobre a imagem de satélite |
|---|---|---|
| ![Tela inicial: Roraima com os fogos de agora e a lista com o lugar de cada um](docs/imagens/tela-inicial.jpg) | ![Projeção de um incêndio ativo, com o cenário provável, o pior caso e o primeiro item no caminho](docs/imagens/projecao.jpg) | ![Incêndio de 5.320 ha de fevereiro de 2026: a simulação por cima da imagem do Sentinel-2 de depois do fogo](docs/imagens/incendio-passado.jpg) |

Capturas da tela em 26/11/2026, com os fogos reais daquela noite.

## A ideia, em um minuto

Quando um incêndio começa em Roraima, quem coordena a resposta tem uma pergunta só: **para onde o fogo vai, e o que ele alcança primeiro?** Os mapas que existem hoje mostram onde o fogo **está**, pelos focos de calor que os satélites detectam. Não conhecemos um que mostre, para Roraima, onde ele **vai estar** daqui a algumas horas.

O Propaga faz essa conta. Pega o fogo que o satélite acabou de ver, a previsão do tempo de agora, o tipo de vegetação e o relevo, e desenha no mapa o avanço esperado em 3, 6 e 12 horas. Depois lista o que está no caminho (comunidades, terras indígenas, unidades de conservação, estradas, escolas, postos de saúde, linhas de energia), com a hora em que o fogo pode chegar a cada um.

A ideia nasceu da experiência do autor, bombeiro em Roraima, e se apoia em três convicções:

1. **Roraima tem dois fogos, e um modelo só não serve.** No lavrado (a savana de Roraima) o capim seco queima depressa e o vento manda. Na floresta o fogo é rasteiro e lento, e só anda quando o chão da mata seca. O Propaga trata os dois de forma diferente.
2. **Um simulador só merece confiança se for conferido contra fogo de verdade.** O Propaga foi ajustado e testado em milhares de incêndios reais de Roraima vistos por satélite, e mostra na própria tela quanto acertou e onde erra.
3. **Quem decide precisa do pior caso, não só do provável.** Cada simulação mostra os dois, e a hora de chegada vem como uma janela, com a hora mais cedo na frente, porque o erro que custa caro é o aviso e a proteção chegarem tarde.

É **apoio à decisão**, não previsão exata. Serve a brigadas, defesa civil, bombeiros e gestores de áreas protegidas, para decidir cedo o que avisar e proteger primeiro e reduzir a área de vegetação perdida e as emissões. **Não serve para posicionar equipes nem para escolher rota de fuga:** o vento no local pode mudar de repente, a previsão não vê isso, e o fogo pode passar do pior caso.

## O que a demo faz hoje

**Fogo de agora**

- **Mostra o fogo ativo:** eventos de fogo, frentes das últimas 24 horas e alertas de possível novo evento, lidos ao vivo do Painel do Fogo do Censipam. Os focos de calor do INPE são uma camada opcional.
- **Mostra também o fogo pequeno e o de dentro da cidade.** O painel oficial só cria um evento quando há pelo menos 3 focos e 1 km², e mascara as áreas urbanas. A camada "Fogos pequenos e urbanos" agrupa as detecções que ficaram de fora e deixa simular a partir delas, com o aviso de que uma detecção isolada pode ser falso alarme.
- **Mostra a imagem de satélite mais recente** do lugar (Sentinel-2, pelo Censipam), com a data da passagem, para conferir a olho o que a projeção diz.

**Projeção**

- **Acha o fogo sem caçar no mapa:** a tela abre com a lista dos fogos de agora, os ativos e maiores primeiro, cada um com a localidade mais próxima. Um clique simula; "Todos os fogos" volta à lista, e um botão do mapa mostra Roraima inteira.
- **"E se pegar fogo aqui?":** um clique em qualquer ponto de Roraima simula um fogo começando ali, agora. Serve também a quem vai fazer uma queima: clicar no próprio terreno mostra o que o fogo alcançaria se ela escapasse. Não substitui a autorização do órgão ambiental nem o aceiro.
- **Simula com um clique:** num evento real, a projeção parte da frente de fogo e trata a área já queimada como sem combustível; em qualquer outro ponto de Roraima, simula um fogo começando ali.
- **Projeta 3, 6 e 12 horas** com o vento, a temperatura e a umidade previstos hora a hora para o lugar (Open-Meteo), o tipo de vegetação, a derrubada recente e o relevo. A área de cada faixa sai em hectares. Depois de 3 horas, a tela marca o resultado como alcance possível, não previsão.
- **Mostra a incerteza:** cada simulação roda seis cenários. O mapa pinta o cenário provável e marca com listras o que só o pior caso alcança.
- **Anima o avanço:** uma régua do tempo faz o fogo andar pelo mapa, de agora até 12 horas. Um botão liga o som do fogo queimando, gerado pelo próprio navegador; ele começa desligado.
- **Copia o aviso:** um botão resume o fogo aberto em texto (onde está, quanto avança, o que alcança primeiro e a hora mais cedo), para mandar por mensagem a quem precisa ser avisado. No celular, abre o compartilhamento do aparelho.
- **Lista quem está no caminho,** pela chegada mais cedo: localidades, terras indígenas, unidades de conservação, rodovias e vicinais, escolas, unidades de saúde e linhas de transmissão. A chegada vem como uma janela entre o pior caso e o provável. Estima quantas pessoas vivem na área projetada (Censo 2022) e o carbono do lavrado em risco.

**Incêndios passados**

- **Refaz um incêndio que já aconteceu.** Escolhe-se um evento pelo número do Painel do Fogo ou pelo dia, e o fogo anda de novo no mapa com o vento e a umidade daquela época, ao lado do que o satélite registrou em cada passagem. Serve para qualquer pessoa conferir o modelo com os próprios olhos. O catálogo tem 5.727 eventos de Roraima, e 12 casos de destaque, com a cicatriz da queimada medida no Sentinel-2, abrem mesmo sem acesso às fontes. Entre eles estão incêndios grandes de 2024, 2025 e 2026 (até 6.190 ha). Nesses 12, a simulação anda por cima da imagem de satélite de depois do fogo, onde se vê a área que queimou de verdade.

**Confiança**

- **Diz quanto confiar:** a aba Confiança abre com três números (o acerto até 3 horas, quanto o pior caso alcançou e o exagero de 6 a 12 horas) e o que o modelo não vê. O detalhe do teste fica a um clique.
- **Funciona no celular** e não tem servidor: se o Censipam falhar, a tela mostra a última cópia guardada naquele navegador e avisa a hora. Quem abre a demo pela primeira vez, sem cópia, vê os fogos de um retrato guardado no próprio site, com a data à vista. A simulação num ponto clicado e os casos de destaque dos incêndios passados também seguem funcionando.
- **Mostra só Roraima:** o uso do solo, o relevo, as estradas e os fogos aparecem recortados pelo contorno do estado.

## Os dois regimes de fogo

Roraima tem dois fogos diferentes, e o Propaga trata cada um com seu modelo.

| Regime | Como queima | O que manda | No Propaga |
|---|---|---|---|
| **Lavrado** (savana), pasto e campo úmido | Capim seco, fogo rápido | O vento, que decide a direção e alonga a mancha | Modelo de capim de Cheney, Gould e Catchpole (1998), com a velocidade calibrada para Roraima |
| **Floresta** | Fogo rasteiro e lento sob o dossel | A umidade da serrapilheira | A mata úmida barra o fogo. Ela passa a queimar depois de cerca de 4 dias seguidos sem chuva, limiar tirado dos incêndios de Roraima e aplicado a toda mata. Em ano de El Niño forte, a floresta fechada também queima: em 1998 queimaram mais de 11 mil km² de floresta primária em Roraima (Barbosa e Fearnside, 2000) |

A floresta cortada nos últimos 24 meses (DETER e PRODES) é uma classe à parte, a derrubada recente, que queima como capim baixo.

## Como foi validado

**Em linguagem comum:** comparamos o que o Propaga simulou com o que os satélites viram depois, em incêndios reais de Roraima que não foram usados para ajustá-lo.

- **Até 3 horas, o Propaga acerta 7 em cada 10.** Nos casos em que o satélite consegue medir o avanço, 72% das simulações ficaram entre a metade e o dobro do avanço real. Contando todos os casos, 62%. Antes do ajuste com incêndios de Roraima, eram 28%.
- **O pior caso alcança o fogo real em quase 9 de cada 10 casos** (87%). Nos outros, o fogo foi além dele: ele não é um limite.
- **De 6 a 12 horas o cenário provável exagera** e não deve ser lido como previsão: a tela marca essas faixas como alcance possível.
- **Em 1 de cada 8 casos de até 3 horas o fogo real andou mais que o dobro do simulado.** É o erro que faz o aviso chegar tarde, e por isso a tela põe a hora mais cedo na frente.

O resto desta seção é o detalhe, para quem trabalha com fogo, sensoriamento remoto ou modelagem.

O motor foi calibrado e testado contra o fogo que os satélites viram em Roraima, de junho de 2023 a novembro de 2026: **13.826 casos reais**, tirados de 17.366 eventos de fogo do Painel do Fogo. Cada caso é um par de observações seguidas do mesmo evento. A simulação parte da primeira, com o clima daquela hora, e é comparada com o que o fogo andou até a segunda.

A calibração usou só os pares de até 3 horas anteriores a julho de 2025 (1.401 casos). Os números abaixo são dos casos **posteriores, que ela nunca viu**. "Dentro do dobro" quer dizer que o avanço simulado ficou entre a metade e o dobro do avanço observado.

<!-- Números de src/motor/calibracao.json (validacao) e de docs/pesquisa/calibracao.md (piso de medida e escolha final, 22/11/2026). Congelados em 23/11/2026. -->

| Horizonte | Casos de teste | Dentro do dobro | Simulado ÷ observado (mediana) | Erro perigoso |
|---|---|---|---|---|
| **Até 3 h**, onde o satélite consegue medir (acima do piso de medida) | 469 | **72%** | 0,91 | 20% |
| **Até 3 h**, todos os pares | 871 | 62% (sem calibração: 28%) | 1,21 | 13% |
| **De 6 a 12 h** | 1.870 | 7% | 6,7 | 3% |

"Erro perigoso" é a parcela em que o simulado ficou abaixo da metade do observado: o erro que faz o aviso chegar tarde.

- **O satélite tem um piso de medida.** O perímetro do Painel do Fogo vem de focos do VIIRS, e a posição de cada foco tem uma incerteza de algumas centenas de metros. Medimos essa incerteza onde o fogo quase não anda, em pares de mata de 1 a 2 horas: o "avanço" observado tem mediana de 377 m e percentil 90 de 801 m, quando o fogo de sub-bosque não passa de 60 a 120 m nesse tempo. O avanço medido também quase não muda entre pares de 1 a 2 horas e de 6 a 12 horas. Nos pares curtos de teste, 82% têm avanço abaixo de dois pisos. Por isso o número que vale é o dos pares acima do piso: **72% dentro do dobro**.
- **Até 3 horas o modelo acerta bem.** Por vegetação: lavrado 60%, floresta 65%, pasto 67%.
- **Na temporada atual** (agosto a novembro de 2026, começo de uma seca de El Niño), nos pares curtos acima do piso: 73,5% dentro do dobro e 8,4% de erro perigoso. Os pares longos com fogo ativo nessa temporada são só 4, pouco para medir.
- **O pior caso alcança o avanço real em 87% dos casos de teste** (81% nos de calibração; 80% e 94% nas secas de El Niño de 2023-24 e de 2026). A meta de 80% foi fixada antes de medir.
- **Limite conhecido, em 6 e 12 horas:** a projeção provável supõe que o fogo segue ativo o tempo todo. Nos pares longos ela anda, na mediana, 6,7 vezes o observado, e boa parte do "observado" ali é o piso de medida. Em ano de El Niño forte, é a suposição prudente.
- **Testado e não adotado:** uma meia-vida, que fazia o fogo enfraquecer com as horas, levava o acerto de 6 a 12 h a 59%. Mas melhorava o número reproduzindo a incerteza de posição do satélite e errava para menos nos incêndios que seguem ativos: na seca de 2023-24, ficava abaixo da metade do observado em 24% dos fogos longos ativos, contra 1,6% do motor adotado. A escolha seguiu uma regra fixada antes de medir.
- **Este é um ano de El Niño forte.** O boletim da NOAA de 12/11/2026 dá o índice Niño-3.4 em +2,5 °C e um El Niño forte a muito forte até janeiro a março de 2027, e a seca de Roraima, de outubro a abril, cai inteira nesse período. Os casos de calibração misturam anos de seca comum e a seca de 2023-24. Por isso, para quem decide nesta temporada, a referência é o **pior caso**, e não o cenário provável.
- **O que a calibração não separa:** os satélites veem o fogo com combate e manejo incluídos. Para um fogo livre num dia de vento forte, o cenário provável tende a ser otimista. Por isso o pior caso fica sempre na tela.
- **O que o modelo não vê:** o vento de cada lugar (vale a previsão do ponto de ignição para toda a área) e o carbono da floresta (só o do lavrado é estimado).

Tudo o que foi testado e não entrou, com o motivo de cada recusa, está em [docs/pesquisa/nao-adotados.md](docs/pesquisa/nao-adotados.md). O método e as variantes estão em [docs/pesquisa/calibracao.md](docs/pesquisa/calibracao.md) e [docs/pesquisa/satelites-de-fogo.md](docs/pesquisa/satelites-de-fogo.md). Os ajustes em uso estão em [src/motor/calibracao.json](src/motor/calibracao.json).

## Palavras usadas aqui

| Termo | O que quer dizer |
|---|---|
| **Lavrado** | A savana de Roraima: campo de capim com árvores esparsas, no nordeste do estado |
| **Foco de calor** | Um ponto em que o satélite detectou calor de fogo. Não diz o tamanho nem a direção do fogo |
| **Evento de fogo** | Um conjunto de focos próximos, agrupado pelo Censipam como um mesmo incêndio, com área e frente |
| **Passagem** | Cada vez que um satélite de órbita polar passa sobre o lugar e registra o fogo, algumas vezes por dia |
| **Cenário provável** | A projeção com o tempo previsto e os ajustes medidos nos incêndios reais |
| **Pior caso** | O que só os cenários mais desfavoráveis alcançam: vento mais forte ou virado, ar mais seco, mata seca, fogo mais rápido |
| **Dentro do dobro** | O avanço simulado ficou entre a metade e o dobro do avanço real. É a medida de acerto |
| **Erro perigoso** | O simulado ficou abaixo da metade do real: o modelo disse que o fogo demoraria e ele chegou antes |
| **Piso de medida** | A incerteza de posição do próprio satélite (cerca de 377 m). Avanço menor que isso não dá para medir |
| **Cicatriz** | A área queimada vista depois do fogo numa imagem de satélite de alta resolução |
| **Serrapilheira** | A camada de folhas e galhos secos no chão da mata, que é o que queima no fogo de floresta |

## Dados

Só dados abertos. Nenhum dado pessoal e nenhum dado de incidente de órgão público.

| O quê | Fonte |
|---|---|
| Eventos, frentes de fogo e alertas | Painel do Fogo, Censipam (ao vivo) |
| Focos de calor, dias sem chuva e Risco de Fogo | Programa Queimadas, INPE |
| Previsão do tempo e chuva recente | Open-Meteo (ao vivo) |
| Cobertura e uso da terra | Projeto MapBiomas, coleção 11 (2025), no Brasil; ESA WorldCover 2021 fora dele |
| Derrubada recente | DETER e PRODES, INPE |
| Relevo | TOPODATA, INPE (no cálculo); Terrain Tiles, AWS Open Data (só o sombreado do mapa) |
| Terras indígenas e unidades de conservação | Funai, ICMBio e MMA |
| Localidades, rodovias e vicinais | SIGGARR, FEMARH-RR |
| População, escolas e limite estadual | IBGE (Grade Estatística do Censo 2022, CNEFE 2022 e malhas) |
| Unidades de saúde | CNES, Ministério da Saúde |
| Linhas de transmissão | Webmap da EPE |
| Fogo ativo a cada 10 minutos (só na validação) | GOES-East, NOAA |
| Mapa-base | OpenFreeMap, com dados © OpenStreetMap |

A licença, a atribuição e o que ainda falta confirmar de cada fonte estão em [docs/dados/fontes.md](docs/dados/fontes.md).

## Arquitetura

- **Tudo no navegador, sem servidor** ([ADR 0002](docs/produto/decisoes/0002-stack-no-navegador.md)): Vite, MapLibre GL e Vitest. A demo é um site estático.
- **Motor** ([ADR 0003](docs/produto/decisoes/0003-motor-taxa-e-hora-de-chegada.md)): taxa de propagação em m/min por célula de 111 m, em função do combustível, do vento, da umidade e da declividade; forma elíptica; hora de chegada por caminho mínimo em 96 direções; clima diferente a cada hora. Os seis cenários rodam num Web Worker, sem travar a tela.
- **Dados preparados antes:** os scripts de `scripts/` convertem as fontes em blocos PNG e GeoJSON estáticos (`public/dados/`). O fogo ativo e a previsão são lidos ao vivo.
- **Calibração** ([ADR 0004](docs/produto/decisoes/0004-calibracao-com-eventos-reais.md)): `scripts/calibracao/` monta os casos reais, mede o acerto e ajusta só a velocidade de cada vegetação. O vento e a forma da elipse ficam no valor da literatura.
- As outras decisões, inclusive o que foi proposto e não adotado, estão em [docs/produto/decisoes/](docs/produto/decisoes/). O detalhe por arquivo está em [docs/arquitetura.md](docs/arquitetura.md).

## Como rodar e testar

Requer Node 22 ou mais recente.

```bash
npm install
npm run dev      # abre em http://localhost:5173
npm test         # testes automatizados (Vitest)
npm run build    # gera o site estático em dist/
npm run preview  # serve o dist/ em http://localhost:4173
```

Os dados da demo já estão em `public/dados/`. Os scripts em Python e em Node de `scripts/` só são necessários para gerá-los de novo ou para repetir a calibração.

## Uso de IA no desenvolvimento

O Propaga foi desenvolvido com o Claude Code (Anthropic) como par de programação. Código, scripts de dados, pesquisa bibliográfica e documentação foram escritos com assistência de IA, sob direção e revisão do autor, que decide o produto. Os commits trazem a linha `Co-Authored-By`, as regras dadas ao agente estão em [CLAUDE.md](CLAUDE.md) e cada decisão tem o motivo registrado nas ADRs.

A demo em si não usa IA generativa. O motor é um modelo físico com poucos parâmetros, cada um com significado, calibrado com incêndios reais.

## Documentação

| Documento | Conteúdo |
|---|---|
| [docs/produto/visao.md](docs/produto/visao.md) | Ideia, público, enquadramento na trilha e escopo |
| [docs/produto/decisoes/](docs/produto/decisoes/) | Decisões registradas (ADR) |
| [docs/arquitetura.md](docs/arquitetura.md) | Fluxo dos dados, motor e interface |
| [docs/referencias.md](docs/referencias.md) | Todas as fontes num lugar só: dados, literatura, software e IA |
| [docs/dados/fontes.md](docs/dados/fontes.md) | Fontes de dados, licenças e atribuição |
| [docs/produto/reconstituicao.md](docs/produto/reconstituicao.md) | O modo Incêndios passados: desenho e medidas |
| [docs/pesquisa/calibracao.md](docs/pesquisa/calibracao.md) | Como o motor foi ajustado e testado, passo a passo |
| [docs/pesquisa/nao-adotados.md](docs/pesquisa/nao-adotados.md) | O que foi testado e não entrou, e por quê |
| [docs/pesquisa/](docs/pesquisa/) | Os demais estudos: satélites, fontes, artigos científicos e sistemas de referência |
| [docs/competicao/](docs/competicao/) | Regras do Hack Brasil, cronograma, roteiro do vídeo e roteiro de publicação |
| [CHANGELOG.md](CHANGELOG.md) | Histórico de mudanças |

## Licença

O código é [MIT](LICENSE).

Os dados em `public/dados/` são derivados de fontes abertas e seguem a licença de cada fonte, não a do código. A grade de combustível (`public/dados/combustivel/`) é distribuída sob [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.pt-br), por incluir dados do PRODES e do DETER.

Créditos: Projeto MapBiomas, Coleção 11 da Série Anual de Mapas de Cobertura e Uso da Terra do Brasil. © ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium (CC BY 4.0). PRODES e DETER, INPE/TerraBrasilis (CC BY-SA 4.0). TOPODATA e Programa Queimadas, INPE. Relevo sombreado: Mapzen Terrain Tiles (AWS Open Data); SRTM and GMTED2010 terrain data courtesy of the U.S. Geological Survey; ETOPO1, U.S. National Oceanic and Atmospheric Administration. Painel do Fogo, Censipam. Imagens dos incêndios passados: contém dados Copernicus Sentinel modificados (2024 a 2026). Funai, ICMBio e MMA. SIGGARR, FEMARH-RR. IBGE. CNES, Ministério da Saúde. EPE. Weather data by [Open-Meteo.com](https://open-meteo.com/). Mapa-base: [OpenFreeMap](https://openfreemap.org) [© OpenMapTiles](https://www.openmaptiles.org/), dados do [OpenStreetMap](https://www.openstreetmap.org/copyright).
