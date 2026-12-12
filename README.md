<img src="public/logo.svg" width="96" align="right" alt="Logo do Propaga: uma grade de células que se espalha a partir de um ponto" />

# Propaga

**O avanço do fogo nas próximas 3 horas em Roraima, o alcance possível em 6 e 12 horas, e quem está no caminho.**

Simulador experimental de propagação de incêndios florestais que roda inteiro no navegador, com dados públicos e a previsão do tempo de agora. Projeto do time **Ignis Propaga** no **Hack Brasil 2026**, trilha **Meio ambiente e economia verde**.

| | |
|---|---|
| **Demo** | <https://leodiasilva.github.io/propaga/> |
| **Vídeo (2 min 36 s)** | <https://drive.google.com/file/d/16XpMBA3oQBpjtRtp7XDpKaAWND1dVZoo/view> |
| **Slides do pitch (PDF)** | <https://drive.google.com/file/d/1UfJjjV6lvnr4jMYmAtsIgydsz4nyOi0r/view?usp=sharing> |
| **Para que serve e quem usa** | <https://leodiasilva.github.io/propaga/para-quem/> |
| **Políticas** | [Privacidade](https://leodiasilva.github.io/propaga/privacidade/) · [Termos de uso](https://leodiasilva.github.io/propaga/termos/) · [Perguntas frequentes](https://leodiasilva.github.io/propaga/perguntas/) |
| **Testes** | [![Testes e build](https://github.com/leodiasilva/propaga/actions/workflows/ci.yml/badge.svg)](https://github.com/leodiasilva/propaga/actions/workflows/ci.yml) |

| Fogos de agora | Projeção de 3 horas e alcance em 6 e 12 | Incêndio passado, ao lado do que o satélite viu |
|---|---|---|
| ![Tela inicial: Roraima com os fogos de agora e a lista com o lugar de cada um](docs/imagens/tela-inicial.jpg) | ![Projeção de um evento real a 18 km de Anzol (Boa Vista), com as faixas de 3, 6 e 12 horas, os cenários adversos em listras e o que já está na área do fogo](docs/imagens/projecao.jpg) | ![Incêndio de 5.320 ha de fevereiro de 2026: o fogo simulado, o perímetro que o satélite viu e a cicatriz medida no Sentinel-2](docs/imagens/incendio-passado.jpg) |

Capturas da tela em 12/12/2026, com os fogos reais daquele dia. A do meio é a projeção de um evento real do Painel do Fogo.

## A ideia, em um minuto

Quando um incêndio começa em Roraima, quem coordena a resposta tem uma pergunta só: **para onde o fogo vai, e o que ele alcança primeiro?** Os mapas que existem hoje mostram onde o fogo **está**, pelos focos de calor que os satélites detectam. Não conhecemos um que mostre, para Roraima, **até onde ele pode chegar** nas próximas horas.

O Propaga é uma tentativa experimental de responder a essa pergunta. Pega o fogo que o satélite acabou de ver, a previsão do tempo de agora, o tipo de vegetação e o relevo, e desenha no mapa o avanço esperado em 3 horas e o alcance possível em 6 e 12 horas. Depois lista o que está no caminho (comunidades, terras indígenas, unidades de conservação, estradas, escolas, postos de saúde, linhas de energia), com a hora em que o fogo pode chegar a cada um.

A ideia nasceu da experiência do autor, bombeiro em Roraima, e se apoia em três convicções:

1. **O fogo não se comporta igual em todo lugar, e um modelo só não serve.** No lavrado (a savana de Roraima) o capim seco queima depressa e o vento manda. Na floresta a mata úmida barra o fogo, e ele só anda quando o chão da mata seca. O Propaga calcula o fogo no campo e o fogo na mata de formas diferentes.
2. **Um simulador só merece confiança se for conferido contra fogo de verdade.** O Propaga foi ajustado e conferido com cerca de 2.000 incêndios reais de Roraima vistos por satélite, e mostra na própria tela o que a conferência mediu e onde ele erra.
3. **Quem decide precisa ver a incerteza, não um cenário só.** Cada simulação mostra o cenário de referência e os cenários adversos, e a hora de chegada vem como uma janela, com a hora mais cedo na frente, porque o erro que custa caro é o aviso e a proteção chegarem tarde. Nenhum dos dois é limite: o fogo pode chegar antes.

É **apoio à decisão**, não previsão exata. Serve a brigadas, defesa civil, bombeiros e gestores de áreas protegidas, para decidir cedo o que avisar e proteger primeiro. O objetivo é reduzir a área de vegetação perdida e as emissões; esse benefício ainda não foi medido. **Não serve para posicionar equipes nem para escolher rota de fuga:** o vento no local pode mudar de repente, a previsão não vê isso, e o fogo pode passar dos cenários adversos. A direção, a área e os horários de chegada ainda não foram validados para uso operacional.

## O que a demo faz hoje

**Fogo de agora**

- **Mostra o fogo ativo:** eventos de fogo, frentes das últimas 24 horas e alertas de possível novo evento, lidos ao vivo do Painel do Fogo do Censipam. Os focos de calor do INPE são uma camada opcional.
- **Mostra também o fogo pequeno e o de dentro da cidade.** O painel oficial só cria um evento quando há pelo menos 3 focos e 1 km², e mascara as áreas urbanas. A camada "Fogos pequenos e urbanos" agrupa as detecções que ficaram de fora e deixa simular a partir delas, com o aviso de que uma detecção isolada pode ser falso alarme.
- **Mostra a imagem de satélite mais recente** do lugar (Sentinel-2, pelo Censipam), com a data da passagem, para conferir a olho o que a projeção diz.

**Projeção**

- **Acha o fogo sem caçar no mapa:** a tela abre com a lista dos fogos de agora, os ativos e maiores primeiro, cada um com a localidade mais próxima. Um clique simula; "Todos os fogos" volta à lista, e um botão do mapa mostra Roraima inteira.
- **"E se pegar fogo aqui?":** um clique em qualquer ponto de Roraima simula um fogo começando ali, agora. Serve também a quem vai fazer uma queima: clicar no próprio terreno mostra o que o fogo alcançaria se ela escapasse. Não substitui a autorização do órgão ambiental nem o aceiro.
- **Simula com um clique:** num evento real, a projeção parte da frente de fogo e trata a área já queimada como sem combustível; em qualquer outro ponto de Roraima, simula um fogo começando ali.
- **Projeta 3 horas e mostra o alcance possível em 6 e 12 horas** com o vento, a temperatura e a umidade previstos hora a hora para o lugar (Open-Meteo), o tipo de vegetação, a derrubada recente e o relevo. A área de cada faixa sai em hectares. Depois de 3 horas, a tela marca o resultado como alcance possível, não previsão.
- **Mostra a incerteza:** cada simulação roda seis cenários. O mapa pinta o cenário de referência e marca com listras o que só os cenários adversos alcançam.
- **Anima o avanço:** uma régua do tempo faz o fogo andar pelo mapa, de agora até 12 horas. Um botão liga o som do fogo queimando, gerado pelo próprio navegador; ele começa desligado.
- **Copia o aviso:** um botão resume o fogo aberto em texto (onde está, quanto avança, o que alcança primeiro e a hora mais cedo), para mandar por mensagem a quem precisa ser avisado. No celular, abre o compartilhamento do aparelho.
- **Lista quem está no caminho,** pela chegada mais cedo: localidades, terras indígenas, unidades de conservação, rodovias e vicinais, escolas, unidades de saúde e linhas de transmissão. A chegada vem como uma janela entre os cenários adversos e o de referência. Estima quantas pessoas vivem na área projetada (Censo 2022) e o carbono do lavrado em risco.

**Novo na final (12/12/2026)**

- **"E se houvesse um aceiro?":** com uma projeção aberta, risca-se uma linha no mapa e ela vira faixa sem combustível. A ficha compara a área alcançada com e sem o aceiro. É exercício: supõe o aceiro pronto, limpo e largo o bastante, e não foi validado contra incêndio real.
- **"Usar minha localização":** simula um fogo onde a pessoa está. A localização só é pedida no toque do botão e não é guardada.
- **Manda o aviso por WhatsApp ou e-mail:** com uma projeção aberta, os botões "WhatsApp" e "E-mail" abrem o envio direto pelo Propaga, que manda o texto a um telefone ou e-mail informado na hora, por um serviço pequeno publicado à parte (`servico-envio/`), que guarda as chaves fora do site. O telefone ou e-mail é usado só para aquele envio: passa pelo serviço e pelo provedor da mensagem (Resend ou WhatsApp) e não é guardado pelo Propaga. Sem o serviço de envio, os mesmos botões abrem o aplicativo da própria pessoa com o texto pronto.
- **Resumo de Roraima** no topo da tela: quantos eventos ativos, a área somada, os alertas e quantos eventos estão perto de terra indígena, unidade de conservação ou localidade.
- **Risco de Fogo do INPE** como camada opcional, com crédito e data. É dado do INPE (Programa Queimadas), não é modelo do Propaga.
- **Busca de lugar ou endereço:** ao lado de "Usar minha localização", um campo procura primeiro nas localidades de Roraima que o próprio site publica, sem sair do aparelho. Quando não acha, o texto digitado vai ao serviço de busca do OpenStreetMap (Nominatim), só dentro de Roraima. A tela diz isso junto do campo.
- **Indicador de processamento:** enquanto o Propaga calcula, um cartão animado no centro do mapa diz o passo (o vento e a umidade, a vegetação e o relevo, os seis cenários) e some no resultado ou no erro.
- **Páginas de política:** [para que serve e quem usa](https://leodiasilva.github.io/propaga/para-quem/), [privacidade](https://leodiasilva.github.io/propaga/privacidade/), [termos de uso](https://leodiasilva.github.io/propaga/termos/) e [perguntas frequentes](https://leodiasilva.github.io/propaga/perguntas/), estáticas e sem JavaScript, todas no sitemap.
- **Para rastreadores e agentes de IA:** [sitemap.xml](https://leodiasilva.github.io/propaga/sitemap.xml), [robots.txt](https://leodiasilva.github.io/propaga/robots.txt) e [llms.txt](https://leodiasilva.github.io/propaga/llms.txt), com a data da atualização (12/12/2026) e o período dos dados (junho de 2023 a novembro de 2026). O `robots.txt` e o `llms.txt` também respondem na raiz do domínio ([como](scripts/site/raiz-do-dominio/LEIAME.md)).

**Incêndios passados**

- **Refaz um incêndio que já aconteceu.** Escolhe-se um evento pelo número do Painel do Fogo ou pelo dia, e o fogo anda de novo no mapa com o vento e a umidade daquela época, ao lado do que o satélite registrou em cada passagem. Serve para qualquer pessoa conferir o modelo com os próprios olhos. O catálogo tem 5.727 eventos de Roraima, e 12 casos de destaque, com a cicatriz da queimada medida no Sentinel-2, abrem mesmo sem acesso às fontes. Entre eles estão incêndios grandes de 2024, 2025 e 2026 (até 6.190 ha). Nesses 12, a simulação anda por cima da imagem de satélite de depois do fogo, onde se vê a área que queimou de verdade.

**Confiança**

- **Diz quanto confiar:** a aba Confiança abre com três números (a parcela dentro do dobro até 3 horas, quanto os cenários adversos alcançaram e o exagero de 6 a 12 horas) e o que o modelo não vê. O detalhe do teste fica a um clique.
- **Funciona no celular,** e a projeção não depende de servidor: se o Censipam falhar, a tela mostra a última cópia guardada naquele navegador e avisa a hora. Quem abre a demo pela primeira vez, sem cópia, vê os fogos de um retrato guardado no próprio site, com a data à vista. A simulação num ponto clicado e os casos de destaque dos incêndios passados também seguem funcionando.
- **Mostra só Roraima:** o uso do solo, o relevo, as estradas e os fogos aparecem recortados pelo contorno do estado.

## Como o Propaga trata o lavrado e a mata

O fogo não se comporta igual em todo lugar. O Propaga usa um modelo para o fogo de capim e outro para o fogo na mata.

| Regime | Como queima | O que manda | No Propaga |
|---|---|---|---|
| **Lavrado** (savana), pasto e campo úmido | Capim seco, fogo rápido | O vento, que decide a direção e alonga a mancha | Modelo de capim de Cheney, Gould e Catchpole (1998), com a velocidade calibrada para Roraima |
| **Floresta** | Fogo rasteiro sob o dossel, lento na mata fechada | A umidade da serrapilheira | A mata úmida barra o fogo. Ela passa a queimar depois de cerca de 4 dias seguidos sem chuva, limiar tirado dos incêndios de Roraima e aplicado a toda mata. Em ano de El Niño forte, a floresta fechada também queima: em 1998 queimaram mais de 11 mil km² de floresta primária em Roraima (Barbosa e Fearnside, 2000). A velocidade calibrada da mata parou no limite do ajuste e não é uma taxa validada de fogo em mata fechada (ver os limites abaixo) |

A floresta cortada nos últimos 24 meses (DETER e PRODES) é uma classe à parte, a derrubada recente, que queima como capim baixo.

## Como foi conferido

Comparamos o avanço que o Propaga simulou com o que os satélites viram depois, em incêndios reais de Roraima que não entraram no ajuste. Cada caso é um par de observações seguidas do mesmo incêndio: a simulação parte da primeira, com o clima daquela hora (reanálise ERA5, que não é a previsão disponível no momento do fogo), e é comparada com o que o fogo andou até a segunda. "Dentro do dobro" quer dizer que o avanço simulado ficou entre a metade e o dobro do observado.

<!-- Números de src/motor/calibracao.json (validacao), de docs/pesquisa/calibracao.md e de scripts/calibracao/linha_de_base_constante.mjs. Congelados em 23/11/2026; contagem de eventos, intervalo e linha de base de 29/11/2026. -->

| Horizonte | Pares de teste | Dentro do dobro | Simulado ÷ observado (mediana) | Erro perigoso |
|---|---|---|---|---|
| **Até 3 h**, acima do piso de medida do satélite | 469, de 431 incêndios | **72%** (intervalo de 95%: 68% a 76%) | 0,91 | 20% |
| **Até 3 h**, todos os pares em que o fogo cresceu | 871, de 752 incêndios | 62% (sem o ajuste: 28%) | 1,21 | 13% |
| **De 6 a 12 h** | 1.870 | 7% | 6,7 | 3% |

"Erro perigoso" é a parcela em que o simulado ficou abaixo da metade do observado: o erro que faz o aviso chegar tarde. O "piso de medida" é uma referência empírica da incerteza de posição do satélite, de cerca de 377 m (a mediana do "avanço" medido na mata em 1 a 2 horas, onde o fogo quase não anda): abaixo disso, avanço e ruído não se distinguem bem.

**O que fica fora da tabela.** Os pares curtos de teste são 1.206. Em 335 deles o avanço observado foi menor que uma célula (111 m), e eles não entram na medida; em 173, o fogo não cresceu nada. Nesses 335, o motor simulou um avanço de 442 m na mediana: é avanço projetado onde o satélite não viu crescimento, e a tabela não conta esse erro.

Os cenários adversos alcançaram a distância do avanço observado em 87% dos 496 pares de teste com o dado de chuva do INPE. Nos outros 13%, o fogo foi além deles: eles não são um limite. Essa medida é de distância, em qualquer direção; não é cobertura da área.

**Limites conhecidos**

- **A medida distingue pouco.** O avanço observado varia pouco de um par para outro, por causa do piso de medida. Prever sempre 377 m, sem modelo nenhum, fica dentro do dobro em 75% dos 871 pares, contra 62% do motor; acima do piso, uma constante de 500 m chega a 84%, contra 72%. O número de 72% descreve o tamanho do erro, e não prova que o motor prevê melhor que uma regra simples.
- **O motor ordena pouco e aponta pouco.** A relação entre o avanço simulado e o observado existe e é fraca (correlação de postos de 0,17 em 871 pares, com intervalo de 0,10 a 0,24; uma previsão constante não ordena nada), e vem do lavrado: na floresta e no pasto ela é nula. Na direção, 29% dos 854 pares com direção definida ficam a até 45° do lado projetado (intervalo de 26% a 32%), contra 25% se a direção fosse ao acaso; no lavrado acima do piso, 35%.
- **Em incêndios futuros, a direção não se mostrou melhor que um círculo.** De 23 a 27/11/2026 gravamos as projeções antes de o fogo acontecer e conferimos depois, com a regra escrita antes de medir. Das detecções novas dos satélites, o cenário de referência alcançou 21% em 3 h e os cenários adversos, 44% (70% em 12 h). Contra um anel de mesma área, crescendo igual para todos os lados, a diferença não se distingue de zero em nenhum horizonte. Isso não prova que os dois sejam iguais: os intervalos são largos (em 3 h, no cenário de referência, de −14 a +2 pontos). Uma análise posterior corrigiu a referência (o anel saía até 9% maior que a mancha do motor e levava vantagem na tolerância): a diferença em 3 h passa de −4,7 para −0,1 ponto, e a conclusão é a mesma. O teste compara a forma; não diz se a área projetada está certa. São três dias, cerca de 50 incêndios e 729 detecções distintas, cada uma contada em várias projeções; é a primeira evidência prospectiva, não a última ([detalhe](docs/pesquisa/acompanhamento-ao-vivo.md)).
- **A velocidade da floresta parou no teto do otimizador** (×12), em pares dominados pelo piso de medida. O multiplicador pode refletir características dos incêndios observados e limitações dos dados (posição dos focos, classificação da vegetação, borda e mata alterada); não é uma taxa física validada de propagação em floresta fechada. A velocidade que resulta é cerca de dez vezes a do fogo de sub-bosque da literatura, e pesa muito no exagero das faixas longas. Com a velocidade da literatura, o exagero de 6 a 12 h cai de 6,7 para 2 vezes, mas o erro perigoso das primeiras horas triplica (de 13% para 38%): os dados não fixam esse valor, e o projeto ficou com o lado que erra para mais.
- **Na derrubada recente o modelo exagera.** Nos 8 casos de teste até 3 h em que o fogo cresceu, o avanço simulado ficou na mediana em cerca de 4 vezes o observado (1.087 m contra 221 m), e só um quarto ficou dentro do dobro, o mesmo que sem ajuste. São poucos casos para calibrar de novo; a tela avisa quando o fogo começa nessa vegetação.
- **De 6 a 12 horas não é previsão.** A projeção supõe o fogo ativo o tempo todo e anda, na mediana, 6,7 vezes o observado. A tela marca essas faixas como alcance possível. Em ano de El Niño forte, como este (NOAA, boletim de 12/11/2026), o projeto preferiu errar para mais nessas faixas. Isso também tem custo: o do alerta que não se confirma.
- **Os satélites veem o fogo com combate e manejo incluídos.** Para um fogo livre num dia de vento forte, o cenário de referência tende a ser otimista.
- **O conjunto de teste não é intocado.** Os casos de teste são posteriores a julho de 2025 e nenhum incêndio aparece dos dois lados, mas o teste foi consultado 45 vezes para comparar variantes e medidas. O conjunto dos incêndios futuros só foi consultado depois de a regra estar registrada; desde a análise posterior, ele também já foi visto.
- **O que o modelo não vê:** o vento de cada lugar (vale a previsão do ponto de ignição para toda a área), o fogo entre edificações e o carbono da floresta (só o do lavrado é estimado).

Os casos saem do Painel do Fogo, de junho de 2023 a novembro de 2026: 13.826 pares de 5.130 incêndios. O ajuste usou só os pares de até 3 horas anteriores a julho de 2025 (1.401).

**Para conferir:** a tabela dos 1.206 pares de teste está no repositório, e `node scripts/reproducao/conferir_numeros.mjs` refaz em um segundo as linhas de até 3 horas da tabela acima e falha se os pares, o "dentro do dobro", a razão mediana ou o erro perigoso não baterem. A constante, a correlação e a direção saem impressas, sem conferência automática. A linha de 6 a 12 horas, o intervalo de 95% e os 87% dos cenários adversos não saem dessa tabela. O roteiro completo e as impressões digitais dos dados estão em [docs/reproducao/](docs/reproducao/LEIAME.md).

Tudo o que foi testado e não entrou, com o motivo de cada recusa, está em [docs/pesquisa/nao-adotados.md](docs/pesquisa/nao-adotados.md). O método e as variantes estão em [docs/pesquisa/calibracao.md](docs/pesquisa/calibracao.md) e [docs/pesquisa/satelites-de-fogo.md](docs/pesquisa/satelites-de-fogo.md). Os ajustes em uso estão em [src/motor/calibracao.json](src/motor/calibracao.json).

## Palavras usadas aqui

| Termo | O que quer dizer |
|---|---|
| **Lavrado** | A savana de Roraima: campo de capim com árvores esparsas, no nordeste do estado |
| **Foco de calor** | Um ponto em que o satélite detectou calor de fogo. Não diz o tamanho nem a direção do fogo |
| **Evento de fogo** | Um conjunto de focos próximos, agrupado pelo Censipam como um mesmo incêndio, com área e frente |
| **Passagem** | Cada vez que um satélite de órbita polar passa sobre o lugar e registra o fogo, algumas vezes por dia |
| **Cenário de referência** | A projeção com o tempo previsto e os ajustes medidos nos incêndios reais. Chamado de "cenário provável" até 29/11/2026; o nome mudou porque os testes não mostram que ele seja o mais provável |
| **Cenários adversos** | Tudo o que algum dos seis cenários alcança, numa área só: o de referência e cinco variações (vento mais forte e ar mais seco; vento girado para cada lado; vento mais fraco e ar mais úmido; fogo duas vezes mais rápido, com a mata queimando pela borda). Chamados de "pior caso" até 29/11/2026; o nome mudou porque o fogo pode passar deles |
| **Dentro do dobro** | O avanço simulado ficou entre a metade e o dobro do avanço real. É a medida usada na conferência; mede só a distância do avanço, não a direção nem a forma |
| **Erro perigoso** | O simulado ficou abaixo da metade do real: o modelo disse que o fogo demoraria e ele chegou antes |
| **Piso de medida** | A incerteza de posição do próprio satélite (cerca de 377 m). Avanço menor que isso não dá para medir |
| **Cicatriz** | A área queimada vista depois do fogo numa imagem de satélite de alta resolução |
| **Serrapilheira** | A camada de folhas e galhos secos no chão da mata, que é o que queima no fogo de floresta |

## Dados

Só dados públicos, a maior parte com licença aberta. Nenhum dado pessoal e nenhum dado de incidente de órgão público. Um teste exploratório com registros de combate foi feito fora do repositório e deu negativo: nenhum dado, ajuste ou número do Propaga depende dele ([ADR 0005](docs/produto/decisoes/0005-dados-de-combate-na-calibracao.md)).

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

Nem toda fonte pública declara licença por escrito (é o caso do SIGGARR e do Painel do Fogo). A licença, a atribuição e o que ainda falta confirmar de cada fonte estão em [docs/dados/fontes.md](docs/dados/fontes.md).

## Arquitetura

- **Tudo no navegador, sem servidor** ([ADR 0002](docs/produto/decisoes/0002-stack-no-navegador.md)): Vite, MapLibre GL e Vitest. A demo é um site estático. A única peça fora do navegador é o serviço de envio do aviso, opcional: sem ele a projeção funciona igual ([ADR 0009](docs/produto/decisoes/0009-final-modulos-novos-e-servico-de-envio.md)).
- **Motor** ([ADR 0003](docs/produto/decisoes/0003-motor-taxa-e-hora-de-chegada.md)): taxa de propagação em m/min por célula de 111 m, em função do combustível, do vento, da umidade e da declividade; forma elíptica; hora de chegada por caminho mínimo em 96 direções; clima diferente a cada hora. Os seis cenários rodam num Web Worker, sem travar a tela.
- **Dados preparados antes:** os scripts de `scripts/` convertem as fontes em blocos PNG e GeoJSON estáticos (`public/dados/`). O fogo ativo e a previsão são lidos ao vivo.
- **Calibração** ([ADR 0004](docs/produto/decisoes/0004-calibracao-com-eventos-reais.md)): `scripts/calibracao/` monta os casos reais, mede o erro do avanço e ajusta só a velocidade de cada vegetação. O vento e a forma da elipse ficam no valor da literatura.
- As outras decisões, inclusive o que foi proposto e não adotado, estão em [docs/produto/decisoes/](docs/produto/decisoes/). O detalhe por arquivo está em [docs/arquitetura.md](docs/arquitetura.md).

## Serviços usados

O que o Propaga usa de terceiros, e para quê. Nenhuma chave desses serviços está no repositório: as do envio ficam nos segredos do serviço, e a do Firecrawl vem do ambiente de quem roda a conferência (`.env.example`).

| Serviço | Para quê | Onde aparece |
|---|---|---|
| GitHub Pages e GitHub Actions | Hospedam o site e rodam os testes e o build antes de publicar | `.github/workflows/` |
| Cloudflare Workers | Hospeda o serviço de envio do aviso, que guarda as chaves fora do site | [servico-envio/](servico-envio/LEIAME.md) |
| Resend | Entrega o e-mail do aviso | [spec 10](specs/10-envio-do-aviso.md) |
| Evolution API | Entrega o aviso por WhatsApp | [spec 10](specs/10-envio-do-aviso.md) |
| Firecrawl | Confere o que um rastreador de IA lê do site publicado, página por página do sitemap | [conferência do site](docs/pesquisa/conferencia-do-site.md) e `scripts/site/conferir_rastreio.mjs` |
| Nominatim, do OpenStreetMap | Busca de endereço, quando a lista de lugares do site não acha | [spec 11](specs/11-busca-de-lugar.md) |
| OpenFreeMap, com dados do OpenStreetMap | Mapa de fundo | [fontes](docs/dados/fontes.md) |
| Open-Meteo | Previsão do tempo e chuva recente | [fontes](docs/dados/fontes.md) |
| Painel do Fogo (Censipam) e Programa Queimadas (INPE) | Fogo ativo, dias sem chuva e Risco de Fogo | [fontes](docs/dados/fontes.md) |
| Google Fonts | Letras da página principal | `index.html` |

O Resend e o Firecrawl estão entre os parceiros do Hack Brasil 2026 (hackbrasil.com, consulta em 12/12/2026).

## Peso e carregamento

Medido em 12/12/2026, com o site montado por `npm run build`. "Na rede" é o que o GitHub Pages envia: ele comprime texto (HTML, CSS, JavaScript, JSON e GeoJSON) e não comprime imagem.

**Ao abrir a página,** o navegador baixa do Propaga 3,9 MB, que viajam como 1,1 MB:

| O quê | Em disco | Na rede |
|---|---|---|
| Página, estilos e código do Propaga | 0,26 MB | 0,09 MB |
| MapLibre GL, a biblioteca do mapa, em arquivos separados | 1,70 MB | 0,46 MB |
| Dados do mapa: limite do estado, terras indígenas, unidades de conservação, localidades, estradas, escolas, unidades de saúde, linhas de transmissão, população e a imagem do uso do solo | 1,98 MB | 0,59 MB |

Fora dessa conta ficam o mapa-base, as fontes de letra e os dados ao vivo, que vêm de outros servidores.

**Só quando a pessoa usa:**

- **Simular um fogo num ponto:** de 4 a 9 blocos de relevo e de vegetação em volta do ponto. O relevo pesa de 0,4 a 2,1 MB por lugar novo, perto de 1 MB no caso mais comum; a vegetação, de 4 a 290 kB. Cada bloco é baixado uma vez enquanto a página está aberta. É a parte mais pesada para a rede do celular.
- **Abrir "Incêndios passados":** o catálogo dos eventos (0,29 MB; 0,10 MB na rede). Ao abrir um incêndio da lista: os dados guardados dele (de 9 a 112 kB na rede), a imagem de satélite (de 49 a 275 kB) e os blocos do lugar.
- **Ligar a camada Risco de Fogo:** 26 kB.
- **Se o Painel do Fogo não responder:** o retrato de reserva dos fogos (0,83 MB; 0,21 MB na rede).

A pasta `public/dados/` soma 56,8 MB em 656 arquivos, e 46 MB são os 276 blocos de relevo do estado inteiro. Ninguém baixa tudo: só os blocos do lugar que simula.

O teste `src/peso.test.js` segura esses números. Ele falha se um arquivo de `public/` passar de 1,2 MB, se os dados da primeira carga passarem de 2,03 MB (0,61 MB na rede) ou se um JSON for publicado com espaços.

**Limite conhecido:** o relevo não encolheu. Os blocos já estão perto do menor tamanho que a compressão sem perda alcança (o ganho medido ficou abaixo de 2%), e baixar a resolução mudaria o resultado do simulador.

## Como rodar e testar

Requer Node 22 ou mais recente.

```bash
npm install
npm run dev      # abre em http://localhost:5173
npm test         # testes automatizados (Vitest)
npm run build    # gera o site estático em dist/
npm run preview  # serve o dist/ em http://localhost:4173
npm run conferir:rastreio  # confere o site publicado com o Firecrawl (pede FIRECRAWL_API_KEY)
```

Para propor uma mudança, veja [CONTRIBUTING.md](CONTRIBUTING.md). Para avisar de uma falha de segurança, [SECURITY.md](SECURITY.md).

Os dados da demo já estão em `public/dados/`. Os scripts em Python e em Node de `scripts/` só são necessários para gerá-los de novo ou para repetir a calibração.

## Time

O time Ignis Propaga é formado por quatro bombeiros militares de Roraima. Durante o concurso, o Propaga foi demonstrado internamente no Corpo de Bombeiros Militar de Roraima, do qual o time faz parte. Não houve uso operacional, e nenhum dado da corporação entrou no projeto.

| Quem | Papel no time | Formação |
|---|---|---|
| **Leonardo Dias da Silva** | Líder: produto, modelo e código | Bacharel em Administração, bombeiro militar, especialista em incêndio florestal e desenvolvedor |
| **Eduardo Ribeiro** | Finanças e custos | Bacharel em Contabilidade, bombeiro militar, especialista em incêndio florestal e estrutural |
| **Adriane Rocha** | Gestão pública e parcerias | Bacharel em Segurança Pública, bombeiro militar, especialista em gestão pública |
| **Jennifer Rêgo** | Validação em campo e infraestrutura | Bacharel em Engenharia Civil, bombeiro militar, especialista em incêndio florestal e estrutural |

O que o time ainda não tem: alguém dedicado a negócios e vendas para empresas. Informações do time em 12/12/2026.

## Uso de IA no desenvolvimento

O Propaga foi concebido e dirigido por Leonardo Dias, bombeiro em Roraima, que definiu o problema, o tratamento separado do fogo no lavrado e na mata, os critérios de decisão e o que entrou ou não no produto. O código, os scripts e a documentação foram escritos com o Claude Code (Anthropic) como ferramenta de programação, sob sua direção e revisão. O levantamento bibliográfico também teve assistência de IA: os documentos de pesquisa indicam o que o agente abriu e leu. Os commits trazem a linha `Co-Authored-By`, as regras dadas ao agente estão em [CLAUDE.md](CLAUDE.md) e cada decisão tem o motivo registrado nas ADRs.

A demo em si não usa IA generativa. O motor é um modelo semiempírico com poucos parâmetros: fórmulas da literatura e um multiplicador de velocidade por tipo de vegetação, ajustado com incêndios reais.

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
| [docs/pesquisa/acompanhamento-ao-vivo.md](docs/pesquisa/acompanhamento-ao-vivo.md) | A avaliação em incêndios futuros: regra, resultado e limites |
| [docs/reproducao/](docs/reproducao/LEIAME.md) | Como refazer os números: tabela dos pares de teste, roteiro e manifesto |
| [docs/pesquisa/nao-adotados.md](docs/pesquisa/nao-adotados.md) | O que foi testado e não entrou, e por quê |
| [docs/pesquisa/](docs/pesquisa/) | Os demais estudos: satélites, fontes, artigos científicos e sistemas de referência |
| [specs/](specs/README.md) | O que cada parte da demo tem de fazer, com critérios de aceite |
| [AGENTS.md](AGENTS.md) | Regras para agentes e pessoas que mexem no repositório |
| [CONTRIBUTING.md](CONTRIBUTING.md), [SECURITY.md](SECURITY.md), [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) | Como contribuir, como avisar de uma falha e o código de conduta |
| [docs/pesquisa/conferencia-do-site.md](docs/pesquisa/conferencia-do-site.md) | O que um rastreador de IA lê do site, antes e depois da final |
| [docs/pesquisa/mercado.md](docs/pesquisa/mercado.md) | Pesquisa de mercado com fontes: números do pitch conferidos, por que agora, mercado em reais como hipótese, custo de operação e caminhos de contratação |
| [scripts/LEIAME.md](scripts/LEIAME.md) | O que cada pasta de scripts faz |
| [pitch/](pitch/roteiro.md) | Roteiro do pitch, com a fonte de cada número. A apresentação da final, em PDF, está em <https://drive.google.com/file/d/1UfJjjV6lvnr4jMYmAtsIgydsz4nyOi0r/view?usp=sharing> |
| [docs/produto/linguagem-simples.md](docs/produto/linguagem-simples.md) | As regras de linguagem simples e os exemplos de antes e depois |
| [servico-envio/](servico-envio/LEIAME.md) | Serviço opcional de envio do aviso: o que faz e como publicar |
| [CHANGELOG.md](CHANGELOG.md) | Histórico de mudanças |

## Licença

O código é [MIT](LICENSE).

Os dados em `public/dados/` são derivados de fontes abertas e seguem a licença de cada fonte, não a do código. A grade de combustível (`public/dados/combustivel/`) é distribuída sob [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.pt-br), por incluir dados do PRODES e do DETER.

Créditos: Projeto MapBiomas, Coleção 11 da Série Anual de Mapas de Cobertura e Uso da Terra do Brasil. © ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium (CC BY 4.0). PRODES e DETER, INPE/TerraBrasilis (CC BY-SA 4.0). TOPODATA e Programa Queimadas, INPE. Relevo sombreado: Mapzen Terrain Tiles (AWS Open Data); SRTM and GMTED2010 terrain data courtesy of the U.S. Geological Survey; ETOPO1, U.S. National Oceanic and Atmospheric Administration. Painel do Fogo, Censipam. Imagens dos incêndios passados: contém dados Copernicus Sentinel modificados (2024 a 2026). Funai, ICMBio e MMA. SIGGARR, FEMARH-RR. IBGE. CNES, Ministério da Saúde. EPE. Weather data by [Open-Meteo.com](https://open-meteo.com/). Mapa-base: [OpenFreeMap](https://openfreemap.org) [© OpenMapTiles](https://www.openmaptiles.org/), dados do [OpenStreetMap](https://www.openstreetmap.org/copyright).
