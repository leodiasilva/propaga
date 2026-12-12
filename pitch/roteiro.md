# Roteiro do pitch do Propaga

Time Ignis Propaga · Hack Brasil 2026, trilha Meio ambiente e economia verde · final em 12/12/2026.

A apresentação da final, em PDF, está em <https://drive.google.com/file/d/1gPxqtSFXYT4_i0wvO7FsKGSrwClgLftT/view?usp=sharing>. O arquivo [slides.html](slides.html) é a versão em HTML, autocontida, deste roteiro. Este roteiro traz o texto de cada slide e, logo abaixo, a origem de cada número. Como gerar o PDF de novo está no fim.

Atualizado em 12/12/2026, depois de as frentes da final entrarem: o slide 4 é novo, e os de solução, modelo de negócio, tração e próximos passos foram ajustados ao que existe hoje.

Regras seguidas: nenhum número sem fonte e data; nada planejado aparece como pronto; nenhum usuário, parceria, receita ou depoimento inventado; nenhum dado pessoal além do que o README já publica.

---

## 1. Capa

**Propaga.** O avanço do fogo nas próximas 3 horas em Roraima, o alcance possível em 6 e 12 horas, e quem está no caminho.

Simulador experimental de propagação de incêndios florestais. Roda inteiro no navegador, com dados públicos e a previsão do tempo de agora. É apoio à decisão, não previsão exata.

- Demo: https://leodiasilva.github.io/propaga/
- Código: https://github.com/leodiasilva/propaga

**Fontes:** frase de abertura e descrição, README (início). Sem números além dos horizontes de 3, 6 e 12 horas.

## 2. Problema

**Os mapas de hoje mostram onde o fogo está. Não mostram até onde ele pode chegar.**

- Quem coordena a resposta a um incêndio tem uma pergunta só: para onde o fogo vai, e o que ele alcança primeiro?
- Os mapas disponíveis mostram os focos de calor que os satélites detectam. Não conhecemos um que mostre, para Roraima, até onde o fogo pode chegar nas próximas horas.
- Roraima tem dois fogos diferentes. No lavrado, o capim seco queima depressa e o vento manda. Na floresta, a mata úmida barra o fogo, até o chão da mata secar.
- 2026 é ano de El Niño forte. No El Niño de 1998 queimaram mais de 11 mil km² de floresta primária em Roraima.

| Número | Origem | Data |
|---|---|---|
| El Niño forte em 2026 | NOAA, boletim de 12/11/2026, como citado no README ("Limites conhecidos") | 12/11/2026 |
| Mais de 11 mil km² de floresta primária queimados em 1998 | Barbosa e Fearnside (2000), como citado no README ("Como o Propaga trata o lavrado e a mata") | 2000 |

O "não conhecemos" é do README: é o que o time levantou, não uma afirmação de que não exista.

## 3. Solução

**Um clique no fogo que o satélite viu, e o mapa mostra o avanço em 3 horas e quem está no caminho.**

- Lê o fogo ativo ao vivo (Painel do Fogo, do Censipam) e a previsão do tempo hora a hora (Open-Meteo).
- Calcula o fogo no campo e o fogo na mata de formas diferentes, com a vegetação, a derrubada recente e o relevo.
- Projeta 3 horas. Em 6 e 12 horas, mostra o alcance possível, marcado na tela como tal.
- Mostra a incerteza: seis cenários por simulação, com o cenário de referência pintado e os cenários adversos em listras.
- Lista o que está no caminho pela chegada mais cedo: localidades, terras indígenas, unidades de conservação, estradas, escolas, unidades de saúde e linhas de energia.
- Refaz incêndios passados sobre a imagem de satélite, para qualquer pessoa conferir o modelo.
- Funciona no celular, e a projeção não depende de servidor.

Imagens: `docs/imagens/projecao.jpg`, `docs/imagens/tela-inicial.jpg` e `docs/imagens/incendio-passado.jpg`. Capturas de 29/11/2026; a projeção é um fogo simulado com um clique no mapa.

| Número | Origem | Data |
|---|---|---|
| Seis cenários por simulação | README, "O que a demo faz hoje" | 29/11/2026 |
| 5.727 eventos de Roraima no catálogo de incêndios passados, 12 casos de destaque | README, "O que a demo faz hoje" | 29/11/2026 |
| Incêndio de 5.320 ha de fevereiro de 2026 (legenda da captura) | README, legenda das capturas | 29/11/2026 |

## 4. Novo na final

**Feito na final, em 12/12/2026: testar um aceiro, mandar o aviso e ver Roraima de uma vez.**

- **"E se houvesse um aceiro?"** Uma linha riscada no mapa vira faixa sem combustível, e a ficha compara a área alcançada com e sem ela. É exercício: supõe o aceiro pronto, limpo e largo o bastante, e não foi validado contra incêndio real.
- **Aviso por WhatsApp e e-mail.** Dois botões abrem o aplicativo da própria pessoa com o texto pronto. Quem escolhe o destinatário e envia é ela.
- **Envio direto pelo Propaga.** Manda o aviso a um telefone ou e-mail informado na hora, por um serviço pequeno publicado à parte. O destino não é guardado pelo Propaga. Se o serviço não responder, ficam os dois botões.
- **"Usar minha localização".** Simula um fogo onde a pessoa está. A localização só é pedida no toque do botão e não é guardada.
- **Resumo de Roraima** no topo da tela: eventos ativos, área somada, alertas e quantos eventos estão perto de terra indígena, unidade de conservação ou localidade.
- **Risco de Fogo do INPE** como camada opcional, com crédito e data. É dado do INPE (Programa Queimadas), não é modelo do Propaga e não entra na projeção.

O motor e os números da conferência não mudaram: uma projeção sem aceiro dá o mesmo resultado de antes.

**Fontes:** README, "Novo na final (12/12/2026)"; CHANGELOG de 12/12/2026; ADR 0009 e specs 07 a 10. Sem números neste slide.

## 5. Como foi conferido

**Comparamos o que o Propaga simulou com o que os satélites viram depois, em incêndios reais que não entraram no ajuste.**

| Horizonte | Pares de teste | Dentro do dobro | Erro perigoso |
|---|---|---|---|
| Até 3 h, acima do piso de medida do satélite | 469, de 431 incêndios | 72% (intervalo de 95%: 68% a 76%) | 20% |
| Até 3 h, todos os pares em que o fogo cresceu | 871, de 752 incêndios | 62% (sem o ajuste: 28%) | 13% |
| De 6 a 12 h | 1.870 | 7% | 3% |

- "Dentro do dobro": o avanço simulado ficou entre a metade e o dobro do observado. Mede só a distância, não a direção nem a forma.
- "Erro perigoso": o simulado ficou abaixo da metade do observado, o erro que faz o aviso chegar tarde.
- Os cenários adversos alcançaram a distância do avanço observado em 87% de 496 pares de teste. Nos outros 13%, o fogo foi além: eles não são um limite.
- A base: 13.826 pares de observações de 5.130 incêndios (Painel do Fogo, junho de 2023 a novembro de 2026). O ajuste usou só 1.401 pares anteriores a julho de 2025.
- Um comando refaz as linhas de até 3 horas: `node scripts/reproducao/conferir_numeros.mjs`.

| Número | Origem | Data |
|---|---|---|
| Tabela (469, 431, 72%, 68% a 76%, 20%; 871, 752, 62%, 28%, 13%; 1.870, 7%, 3%) | README, "Como foi conferido"; vêm de `src/motor/calibracao.json` e `docs/pesquisa/calibracao.md` | Congelados em 23/11/2026; contagens e intervalo de 29/11/2026 |
| 87% de 496 pares; 13% além | README, "Como foi conferido" | 23/11/2026 |
| 13.826 pares, 5.130 incêndios, 1.401 pares no ajuste | README, "Como foi conferido" | 29/11/2026 |

## 6. Limites

**O que os testes não mostraram. Dizer isso faz parte do produto.**

- A medida distingue pouco: prever sempre 377 m, sem modelo nenhum, fica dentro do dobro em 75% dos 871 pares, contra 62% do motor. Os 72% descrevem o tamanho do erro; não provam que o motor é melhor que uma regra simples.
- Em incêndios futuros (23 a 27/11/2026), a direção não se mostrou melhor que um círculo de mesma área. O cenário de referência alcançou 21% das detecções novas em 3 h; os cenários adversos, 44%.
- De 6 a 12 horas não é projeção: o modelo anda, na mediana, 6,7 vezes o observado. A tela marca essas faixas como alcance possível.
- A velocidade na floresta não é uma taxa validada, e na derrubada recente o modelo exagera (cerca de 4 vezes, em 8 casos).
- O modelo não vê o vento de cada lugar, nem o fogo entre edificações.
- Não serve para posicionar equipes nem para escolher rota de fuga. O fogo pode passar dos cenários adversos.

| Número | Origem | Data |
|---|---|---|
| Constante de 377 m: 75% de 871 pares, contra 62% | README, "Limites conhecidos" (`scripts/calibracao/linha_de_base_constante.mjs`) | 29/11/2026 |
| 21% e 44% das detecções novas em 3 h; teste de 23 a 27/11/2026 | README, "Limites conhecidos"; `docs/pesquisa/acompanhamento-ao-vivo.md` | 29/11/2026 |
| 6,7 vezes o observado, de 6 a 12 h | README, tabela de "Como foi conferido" | 23/11/2026 |
| Derrubada recente: cerca de 4 vezes, em 8 casos | README, "Limites conhecidos" | 29/11/2026 |

## 7. Mercado: quem usa

**Quem decide cedo o que avisar e proteger primeiro.**

- Brigadas de incêndio florestal: para ver o que o fogo pode alcançar antes de sair.
- Defesa civil, estadual e municipal: para decidir quais comunidades avisar primeiro.
- Corpos de bombeiros: para priorizar entre vários fogos ao mesmo tempo.
- Órgãos ambientais e gestores de áreas protegidas: unidades de conservação e terras indígenas no caminho do fogo.
- Quem vai fazer uma queima: um clique no próprio terreno mostra o que o fogo alcançaria se ela escapasse. Não substitui a autorização do órgão ambiental nem o aceiro.

Começa por Roraima, onde o modelo foi ajustado: o lavrado é o maior bloco contínuo de savana da Amazônia, com cerca de 40 mil km². Levar a outros estados exige ajustar e conferir de novo com os incêndios de lá.

Não apresentamos tamanho de mercado em reais: não encontramos fonte pública que pudéssemos abrir e citar com data.

| Número | Origem | Data |
|---|---|---|
| Cerca de 40 mil km² de savana, maior bloco contínuo da Amazônia | Barbosa e Fearnside (2005), como citado em `docs/pesquisa/sistemas-de-referencia.md` | Artigo de 2005; levantamento de 21/11/2026 |

## 8. Modelo de negócio (PROPOSTA)

**Proposta, não fato: hoje o Propaga não tem receita nem cliente.**

- Núcleo aberto e gratuito: o simulador, os dados preparados e a conferência continuam públicos (código sob licença MIT).
- Serviço pago para órgãos públicos: implantação, ajuste do modelo à região com os incêndios de lá, treinamento e suporte.
- Módulos sob contrato: os itens planejados do slide 12, como a central estadual e a dispersão de fumaça.
- Custo baixo de operação: é um site estático, com dados públicos. A única peça fora do navegador é o serviço opcional de envio do aviso.
- Caminhos de financiamento a explorar: contratação pública e editais de inovação e de meio ambiente.

**Fontes:** licença MIT, arquivo `LICENSE` e README ("Licença"); site estático e serviço opcional de envio, README ("Arquitetura"). Nenhum valor, preço ou receita: não existem.

## 9. Concorrência

**Há simuladores maduros. Não conhecemos um ajustado e conferido para Roraima, aberto e com a incerteza na tela.**

| Sistema | Quem | O que faz | Diferença para o Propaga |
|---|---|---|---|
| Painel do Fogo e Programa Queimadas | Censipam e INPE | Mostram onde o fogo está, quase em tempo real | São as fontes do Propaga, não concorrentes: ele acrescenta a projeção |
| FISC-Cerrado | UFMG, UnB, ICMBio e INPE | Simula a propagação em todo o Cerrado, três vezes ao dia | É o precedente brasileiro; cobre o Cerrado, não o lavrado de Roraima |
| FARSITE, FlamMap e FSPro | Serviço Florestal dos EUA | Hora de chegada do fogo e mapas de probabilidade de queima | Referência de método; feitos para os combustíveis e os dados dos EUA |
| Wildfire Analyst | Technosylva (comercial) | Simulação automática a cada foco novo; avaliado em 1.853 incêndios reais (2019 a 2021) | Produto comercial e mais maduro; o Propaga é aberto, gratuito e experimental |
| Cell2Fire | Universidade do Chile e Berkeley | Simulador em células, de código aberto | Ferramenta de pesquisa; o Propaga usa método parecido, pronto para abrir no navegador |

O que o Propaga tem de próprio: dois regimes de fogo (lavrado e mata) ajustados com incêndios de Roraima, e a conferência com os limites publicada na própria tela. O que ele não tem: a maturidade e a validação operacional desses sistemas.

| Número | Origem | Data |
|---|---|---|
| FISC-Cerrado: três vezes ao dia | `docs/pesquisa/sistemas-de-referencia.md` (Agência FAPESP) | Levantamento de 21/11/2026 |
| Wildfire Analyst: 1.853 incêndios, 2019 a 2021 | `docs/pesquisa/sistemas-de-referencia.md` (artigo no International Journal of Wildland Fire) | Levantamento de 21/11/2026 |

O levantamento foi feito com assistência de IA e o documento avisa disso; por isso a diferença é dita com cautela.

## 10. Tração (só a real)

**O que existe hoje, sem usuários, parcerias ou depoimentos: o projeto ainda não tem nenhum deles.**

- Conferido com incêndios reais: 1.206 pares de teste de até 3 horas, fora do ajuste, com a tabela no repositório.
- Testado em incêndios futuros: de 23 a 27/11/2026, as projeções foram gravadas antes de o fogo acontecer e conferidas depois, com a regra escrita antes de medir. O resultado foi publicado como saiu, inclusive onde foi desfavorável.
- Finalista do Hack Brasil 2026, na trilha Meio ambiente e economia verde.
- Demo pública no ar e repositório aberto: 162 commits de 21 a 30/11/2026, mais os da final (slide 4), e 690 testes automatizados passando.
- Vídeo de 2 min 36 s com a demo.

| Número | Origem | Data |
|---|---|---|
| 1.206 pares de teste de até 3 horas | README, "Como foi conferido" | 29/11/2026 |
| Teste de 23 a 27/11/2026, cerca de 50 incêndios e 729 detecções distintas | README, "Limites conhecidos"; `docs/pesquisa/acompanhamento-ao-vivo.md` | 29/11/2026 |
| 162 commits, de 21/11 a 30/11/2026 | `git rev-list --count 326f2b6` (o último commit de 30/11) e `git log` neste repositório | Medido em 12/12/2026 |
| Commits da final | `git rev-list --count 326f2b6..HEAD` no ramo da final: 26 até as 11h59 | Medido em 12/12/2026 |
| 690 testes passando, em 61 arquivos | `npx vitest run --exclude ".claude/**"` no ramo da final | Medido em 12/12/2026 |
| Vídeo de 2 min 36 s | README (início) | 30/11/2026 |
| Finalista | Situação do time na final de 12/12/2026 | 12/12/2026 |

## 11. Time

**Quem conhece o fogo do lavrado decide; a IA escreve o código sob essa direção.**

- O Propaga foi concebido e dirigido por Leonardo Dias, bombeiro em Roraima. Ele definiu o problema, o tratamento separado do fogo no lavrado e na mata, os critérios de decisão e o que entrou ou não no produto.
- O código, os scripts e a documentação foram escritos com o Claude Code (Anthropic) como ferramenta de programação, sob sua direção e revisão.
- Tudo fica registrado: os commits trazem a linha `Co-Authored-By`, as regras dadas ao agente estão no repositório e cada decisão tem o motivo escrito.
- O levantamento bibliográfico também teve assistência de IA, e os documentos dizem o que o agente abriu e leu.
- A demo em si não usa IA generativa: o motor é um modelo semiempírico com poucos parâmetros, ajustado com incêndios reais.

**Fontes:** README, "Uso de IA no desenvolvimento" e "A ideia, em um minuto". Nenhum dado pessoal além do que o README publica.

## 12. Próximos passos (PLANEJADO)

**Nada desta lista está pronto. São planos.**

Saíram desta lista na final: o simulador de aceiros e o envio do aviso por e-mail e WhatsApp. Estão no slide 4.

- **Propaga Command (planejado):** central de monitoramento estadual, com todos os fogos e as projeções numa tela só. Hoje existe só o resumo de Roraima no topo da tela.
- **Propaga Risk (planejado):** suscetibilidade ao fogo antes de haver foco. Hoje a demo mostra o Risco de Fogo do INPE de um dia fixo; falta atualizá-lo todo dia.
- **Propaga Air (planejado):** dispersão de fumaça. Não entra sem conferência contra dado real.
- **Validar o aceiro (planejado):** conferir o simulador de aceiros com incêndios em que houve aceiro documentado em fonte aberta.
- **Validação em campo (planejada):** conferir a direção, a área e os horários com quem combate o fogo, antes de qualquer uso operacional.

**Fontes:** o que existe hoje, README, "Novo na final (12/12/2026)"; o que fica para depois, ADR 0009. Sem números.

## 13. Pedido

**Um piloto com um órgão público e apoio para validar em campo.**

- Um piloto, numa temporada de fogo, com um órgão que responda a incêndios florestais: brigada, defesa civil, corpo de bombeiros ou órgão ambiental.
- Apoio para a validação em campo: comparar as projeções com o que as equipes veem no terreno.
- Parceria técnica com instituições de pesquisa e com os órgãos que publicam os dados, para melhorar o modelo e levá-lo a outros biomas.
- Recursos para manter o projeto aberto e dedicar tempo a ele. Não citamos valor: ainda não há orçamento fechado.

O objetivo é reduzir a área de vegetação perdida e as emissões. Esse benefício ainda não foi medido; o piloto é o caminho para medir.

Demo: https://leodiasilva.github.io/propaga/ · Código: https://github.com/leodiasilva/propaga

**Fontes:** objetivo e benefício ainda não medido, README, "A ideia, em um minuto". Sem números.

---

## O que ficou de fora por falta de fonte

- **Tamanho de mercado em reais ou em número de órgãos e brigadas:** sem fonte pública aberta e datada.
- **Área de vegetação protegida, emissões evitadas ou qualquer benefício medido:** o README diz que esse benefício ainda não foi medido.
- **Usuários, parcerias, clientes, receita e depoimentos:** não existem.
- **Valor do pedido:** não há orçamento fechado.
- **"Até 30 vezes mais rápido" (Cell2Fire) e outros números de artigos** marcados como "conferir" no levantamento.
- **Colocação ou nota na fase anterior do Hack Brasil:** só "finalista".

## Como gerar o PDF

Com o Chrome ou o Edge instalado, na pasta `pitch/`:

```
chrome --headless --disable-gpu --no-pdf-header-footer --print-to-pdf=propaga-pitch.pdf slides.html
```

Ou abrir `slides.html` no navegador, Imprimir, Salvar como PDF, margens "Nenhuma" e "Gráficos de segundo plano" ligado. O tamanho da página (13,33 por 7,5 polegadas, 16:9) já está no arquivo.
