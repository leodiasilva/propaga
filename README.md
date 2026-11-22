# Propaga

**Para onde o fogo vai nas próximas 3, 6 e 12 horas em Roraima, e quem está no caminho.**

Simulador de propagação de incêndios florestais que roda inteiro no navegador, com dados abertos e a previsão do tempo de agora. Projeto do time **Ignis Propaga** no **Hack Brasil 2026**, trilha **Meio ambiente e economia verde**.

| | |
|---|---|
| **Demo** | *a publicar* |
| **Vídeo (3 min)** | *a publicar* |

## O que é e para quem

Em Roraima o fogo anda rápido no lavrado e entra na mata quando ela seca. Quem coordena o combate (brigadas, defesa civil e bombeiros) precisa decidir cedo para onde mandar a equipe e o que proteger primeiro. Os mapas de focos de calor mostram onde o fogo **está**. O Propaga projeta para onde ele **vai** e lista o que está no caminho, com a hora estimada de chegada.

É **apoio à decisão**, não previsão exata. Por isso a tela mostra sempre dois cenários, o provável e o pior caso, e diz quanto o modelo acertou nos incêndios reais.

## O que a demo faz hoje

- **Mostra o fogo ativo de agora:** eventos de fogo, frentes das últimas 24 horas e alertas de possível novo evento, lidos ao vivo do Painel do Fogo do Censipam. Os focos de calor do INPE são uma camada opcional.
- **Simula com um clique:** num evento real, a projeção parte da frente de fogo e trata a área já queimada como sem combustível; em qualquer outro ponto de Roraima, simula uma ignição ali.
- **Projeta 3, 6 e 12 horas** com o vento, a temperatura e a umidade previstos hora a hora para o lugar (Open-Meteo), o tipo de vegetação, a derrubada recente e o relevo. A área de cada faixa sai em hectares.
- **Mostra a incerteza:** cada simulação roda seis cenários. O mapa pinta o cenário provável e marca com listras o que só o pior caso alcança.
- **Anima o avanço:** uma régua do tempo faz o fogo andar pelo mapa, de agora até 12 horas.
- **Lista quem está no caminho,** em ordem de chegada: localidades, terras indígenas, unidades de conservação, rodovias e vicinais, escolas, unidades de saúde e linhas de transmissão. Estima quantas pessoas vivem na área projetada (Censo 2022) e o carbono do lavrado em risco.
- **Diz quanto confiar:** a aba Confiança traz o acerto medido por horizonte e o que o modelo não vê.
- **Funciona no celular** e não tem servidor: se o Censipam falhar, a tela mostra a última cópia guardada naquele navegador e avisa a hora. Quem abre a demo pela primeira vez não tem cópia: com o Censipam fora do ar, os eventos não aparecem, mas a simulação num ponto clicado segue funcionando.

## Os dois regimes de fogo

Roraima tem dois fogos diferentes, e o Propaga trata cada um com seu modelo.

| Regime | Como queima | O que manda | No Propaga |
|---|---|---|---|
| **Lavrado** (savana), pasto e campo úmido | Capim seco, fogo rápido | O vento, que decide a direção e alonga a mancha | Modelo de capim de Cheney, Gould e Catchpole (1998), com a velocidade calibrada para Roraima |
| **Floresta** | Fogo rasteiro e lento sob o dossel | A umidade da serrapilheira | A mata úmida barra o fogo. Ela só passa a queimar depois de cerca de 4 dias seguidos sem chuva, limiar tirado dos incêndios de Roraima |

A floresta cortada nos últimos 24 meses (DETER e PRODES) é uma classe à parte, a derrubada recente, que queima como capim baixo.

## Como foi validado

O motor foi calibrado e testado contra o fogo que os satélites viram em Roraima, de junho de 2023 a novembro de 2026: **13.826 casos reais**, tirados de 17.366 eventos de fogo do Painel do Fogo. Cada caso é um par de observações seguidas do mesmo evento. A simulação parte da primeira, com o clima daquela hora, e é comparada com o que o fogo andou até a segunda.

A calibração usou só os pares de até 3 horas anteriores a julho de 2025 (1.401 casos). Os números abaixo são dos casos **posteriores, que ela nunca viu**. "Dentro do dobro" quer dizer que o avanço simulado ficou entre a metade e o dobro do avanço observado.

<!-- Números de 6 a 12 h: vêm de src/motor/calibracao.json (validacao.longos). Se o motor mudar, troque só os valores da segunda linha. -->

| Horizonte | Casos de teste | Dentro do dobro | Simulado ÷ observado (mediana) |
|---|---|---|---|
| **Até 3 h** | 871 | **65%** (sem calibração: 28%) | 0,83 |
| **De 6 a 12 h** | 1.870 | **59%** (sem o enfraquecimento: 7%) | 1,09 |

- **Até 3 horas o modelo acerta bem.** Por vegetação: lavrado 59%, floresta 76%, pasto 64%.
- **O fogo típico enfraquece com as horas.** No cenário provável, a velocidade cai à metade a cada 1,2 hora: é o fogo como os satélites o veem, com a noite, o combate e o fim do capim dentro. A meia-vida foi calibrada nos casos de calibração junto com a velocidade de cada vegetação, com peso igual para as projeções curtas e longas. Levou o acerto de 6 a 12 h de 7% para 59%, sem piorar o de 3 h. O pior caso não tem esse enfraquecimento: mostra até onde o fogo livre pode chegar.
- **O pior caso alcança o avanço real em 90% dos casos de teste** (84% nos de calibração). A meta de 80% foi fixada antes de medir.
- **Limite conhecido: a projeção provável descreve a média, não cada fogo.** Num incêndio grande que segue ativo por muitas horas, ela tende a ficar curta; é para isso que o pior caso fica sempre na tela. A aba Confiança diz o acerto de cada horizonte.
- **O que a calibração não separa:** os satélites veem o fogo com combate e manejo incluídos. Para um fogo livre num dia de vento forte, o cenário provável tende a ser otimista. Por isso o pior caso fica sempre na tela.
- **O que o modelo não vê:** o vento de cada lugar (vale a previsão do ponto de ignição para toda a área) e o carbono da floresta (só o do lavrado é estimado).

O método, as variantes testadas e o que foi descartado estão em [docs/pesquisa/calibracao.md](docs/pesquisa/calibracao.md) e [docs/pesquisa/satelites-de-fogo.md](docs/pesquisa/satelites-de-fogo.md). Os ajustes em uso estão em [src/motor/calibracao.json](src/motor/calibracao.json).

## Dados

Só dados abertos. Nenhum dado pessoal e nenhum dado de incidente de órgão público.

| O quê | Fonte |
|---|---|
| Eventos, frentes de fogo e alertas | Painel do Fogo, Censipam (ao vivo) |
| Focos de calor, dias sem chuva e Risco de Fogo | Programa Queimadas, INPE |
| Previsão do tempo e chuva recente | Open-Meteo (ao vivo) |
| Cobertura e uso da terra | Projeto MapBiomas, coleção 11 (2025), no Brasil; ESA WorldCover 2021 fora dele |
| Derrubada recente | DETER e PRODES, INPE |
| Relevo | TOPODATA, INPE |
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
| [docs/dados/fontes.md](docs/dados/fontes.md) | Fontes de dados, licenças e atribuição |
| [docs/pesquisa/](docs/pesquisa/) | Calibração, validação, artigos científicos e sistemas de referência |
| [docs/competicao/](docs/competicao/) | Regras do Hack Brasil, cronograma, roteiro do vídeo e roteiro de publicação |
| [CHANGELOG.md](CHANGELOG.md) | Histórico de mudanças |

## Licença

O código é [MIT](LICENSE).

Os dados em `public/dados/` são derivados de fontes abertas e seguem a licença de cada fonte, não a do código. A grade de combustível (`public/dados/combustivel/`) é distribuída sob [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.pt-br), por incluir dados do PRODES e do DETER.

Créditos: Projeto MapBiomas, Coleção 11 da Série Anual de Mapas de Cobertura e Uso da Terra do Brasil. © ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium (CC BY 4.0). PRODES e DETER, INPE/TerraBrasilis (CC BY-SA 4.0). TOPODATA e Programa Queimadas, INPE. Painel do Fogo, Censipam. Funai, ICMBio e MMA. SIGGARR, FEMARH-RR. IBGE. CNES, Ministério da Saúde. EPE. Weather data by [Open-Meteo.com](https://open-meteo.com/). Mapa-base: [OpenFreeMap](https://openfreemap.org) [© OpenMapTiles](https://www.openmaptiles.org/), dados do [OpenStreetMap](https://www.openstreetmap.org/copyright).
