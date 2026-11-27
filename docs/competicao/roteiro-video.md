# Roteiro do vídeo de 3 minutos

O vídeo mostra o produto funcionando e pesa no critério de comunicação (item 9.1 do regulamento). Se a demo cair durante a avaliação, o júri avalia só pelo vídeo e pelo código (item 7.3); por isso ele precisa se sustentar sozinho. Grave a tela com narração em português, em 1080p, e publique com link acessível sem login (por exemplo, YouTube não listado). Teste o link numa janela anônima antes de submeter.

**Quem narra:** o autor, em primeira pessoa, como oficial de bombeiros que combate fogo no lavrado. É o maior diferencial de comunicação do projeto. Não citar dados internos do CBMRR.

**O autor aparece na câmera.** A organização avisou em 27/11/2026 que o rascunho é recusado se o vídeo não mostra cada integrante na câmera explicando a ideia ([regulamento](regulamento.md#rascunho-no-painel-e-mail-da-organização-de-27112026)). O vídeo abre com o rosto do autor e volta a ele no fecho; no meio, a tela com a narração (ou o rosto num quadro pequeno no canto).

**Números da validação:** são os do motor congelado em 23/11 e estão em `src/motor/calibracao.json` (bloco `validacao`); a aba Confiança mostra os mesmos. Se o arquivo mudar por correção de defeito, este roteiro muda no mesmo commit. **Números entre colchetes** dependem do evento escolhido e saem da tela no dia da gravação. Não gravar com número inventado.

| Tempo | Tela | Narração (rascunho) |
|---|---|---|
| 0:00 a 0:20 | **O autor na câmera**; depois, foto ou vídeo de fogo no lavrado e o mapa de Roraima com os eventos ativos do Censipam | "Em 2024 o fogo queimou 2,1 milhões de hectares em Roraima, três vezes a média histórica. E 2026 é ano de El Niño forte de novo. Eu sou bombeiro aqui, e quando o fogo começa a pergunta é uma só: para onde ele vai, e quem está no caminho?" |
| 0:20 a 0:35 | Tela inicial: a lista "Fogos de agora", cada fogo com a localidade mais próxima; o mapa com o relevo, as vicinais e os fogos pequenos e urbanos | "O Propaga responde isso em segundos: projeta o avanço do fogo em 3, 6 e 12 horas, com dados abertos e a previsão do tempo de agora. A tela abre com os fogos de agora, cada um com o lugar mais próximo, inclusive o fogo pequeno e o de dentro da cidade, que o painel oficial deixa de fora." |
| 0:35 a 1:05 | Clique no primeiro fogo da lista; a mancha aparece a partir da frente de fogo e a régua anima; mostrar o provável e o pior caso | "Este é um incêndio ativo hoje, detectado por satélite. O Propaga parte da frente de fogo das últimas 24 horas, usa o vento e a umidade hora a hora, a vegetação do MapBiomas e o relevo do INPE. O sólido é o cenário provável; o listrado é o pior caso." |
| 1:05 a 1:30 | "Todos os fogos" e, com o convite "E se pegar fogo aqui?" na tela, um clique num ponto do lavrado e outro encostado na mata | "E dá para perguntar: e se pegar fogo aqui? Um clique em qualquer ponto simula, até no terreno de quem vai fazer uma queima. Roraima tem dois fogos. No lavrado, o capim queima rápido e o vento manda. Na mata, o fogo é rasteiro e mais lento, e entra quando a serrapilheira seca. Em ano de El Niño ela seca, e a mata queima." |
| 1:30 a 1:55 | Lista "no caminho do fogo": localidade, terra indígena, vicinal, com a janela de chegada; pessoas e carbono | "E o mais importante para quem decide: o que está no caminho. Esta comunidade entre [hora mais cedo] e [hora provável], esta terra indígena, esta vicinal. Para avisar e proteger, vale a hora mais cedo. E [N] hectares de vegetação, o equivalente a [N] toneladas de carbono." |
| 1:55 a 2:20 | Modo Incêndios passados: abrir o de 5.320 ha (evento 6497033); a imagem de satélite de depois do fogo por baixo, a cicatriz em tracejado branco; tocar e acelerar para 4× | "Dá para conferir com fogo que já aconteceu. Este incêndio de fevereiro queimou mais de 5 mil hectares. Por baixo está a imagem de satélite de depois do fogo: o escuro é o que queimou de verdade. Por cima, o Propaga anda de novo com o vento daquela época, passagem a passagem." |
| 2:20 a 2:45 | Aba Confiança: os três números (72%, 87% e 6,7×) e, aberto, "Como foi testado" | "Não é chute. Calibramos o Propaga com incêndios reais de Roraima e testamos em 871 avanços de fogo que ele nunca tinha visto. Até 3 horas, onde o satélite consegue medir o avanço, ele fica entre a metade e o dobro do real em 72% dos casos. Contando todos, 62%; sem calibrar, eram 28%. E o pior caso alcançou o fogo real em 87% dos casos. De 6 a 12 horas o modelo exagera, e a tela diz isso. É apoio para decidir o que proteger primeiro, não previsão exata, e não serve para posicionar equipe." |
| 2:45 a 3:00 | **O autor na câmera**; depois o logo, o link do repositório e as fontes | "Propaga: código aberto, dados abertos do INPE, Censipam, MapBiomas e FEMARH. O próximo passo é conferir o modelo com mais referências independentes, como o Global Fire Atlas, e com quem pesquisa fogo em Roraima." |

## De onde vem cada número da narração

| Dito no vídeo | Valor no `calibracao.json` | Observação |
|---|---|---|
| 871 avanços nunca vistos | `validacao.casos` | pares de satélite de até 3 h, de julho de 2025 em diante |
| 62% entre a metade e o dobro | `validacao.dentroDoDobro` (0,6154) | |
| 28% sem calibrar | `validacao.dentroDoDobroSemAjuste` (0,2836) | |
| 72% acima do erro do satélite | `validacao.acimaDoPiso.dentroDoDobro` (0,7249) | 469 casos; a incerteza de posição da borda é de 377 m |
| 87% no pior caso | `validacao.piorCasoCobre` (0,8669) | 81% no treino; 94% nos casos de 2026 e 80% nos de 2023-24 |
| De 6 a 12 h exagera | `validacao.longos` | 7% entre a metade e o dobro, razão mediana de 6,7 |

Não dito, mas pronto para pergunta do júri: em 13% dos casos de até 3 h o provável ficou abaixo da metade do avanço real (`validacao.erroPerigoso`), e por isso a tela manda planejar pela hora mais cedo. O estado do El Niño tem a fonte em `docs/pesquisa/teses-e-artigos.md` (boletim da NOAA de 12/11/2026).

**Área queimada de 2024:** 2.090.066 ha em Roraima, 204% acima da média anual de 1985 a 2024 (688.375 ha), quinto estado do país. Fonte primária, conferida em 23/11/2026: Relatório Anual do Fogo 2024 do MapBiomas, tabela de área queimada por estado, página 53 (ver `docs/dados/fontes.md`). A narração diz "três vezes a média histórica" (2.090.066 ÷ 688.375 = 3,04) e não diz "recorde", porque o relatório não afirma isso para Roraima. O Monitor do Fogo, outro produto do MapBiomas, com outro método, dá 2.517.096 ha segundo a imprensa; o roteiro usa o do relatório anual.

## Antes de gravar

- [x] Calibração concluída e número de acerto do teste na tela
- [ ] Câmera e microfone ensaiados: o rosto do autor aparece no começo e no fim (condição do rascunho, avisada pela organização em 27/11)
- [ ] Um evento ativo real escolhido no dia, com algo no caminho do fogo
- [ ] Um ponto de lavrado e um de borda de mata escolhidos e anotados (coordenadas)
- [ ] O botão de acelerar e a caixa da imagem de satélite ensaiados no evento 6497033
- [ ] Som do fogo ligado no alto-falante da régua antes de gravar (ele começa desligado), com o volume conferido contra a narração
- [ ] "Copiar aviso" mostrado em 1:30 a 1:55, colando o texto num aplicativo de mensagem
- [ ] Um evento da vitrine dos Incêndios passados escolhido (um dos 12 com cicatriz e imagem de satélite; o 6497033, de 5.320 ha e de 2026, abre em 4 s e é o melhor para gravar)
- [ ] Animações do Windows ligadas (Configurações, Acessibilidade, Efeitos visuais, Efeitos de animação): com elas desligadas, o navegador pede movimento reduzido e a projeção não anima
- [ ] Demo pública aberta numa janela anônima, sem erro no console
- [ ] Fonte de cada número dito na narração conferida na tabela acima
- [x] Área queimada de 2024 conferida no Relatório Anual do Fogo 2024 do MapBiomas (2.090.066 ha, página 53)

## Texto da submissão (rascunho)

- **Nome:** Propaga
- **Frase de apresentação:** Para onde o fogo vai em 3, 6 e 12 horas em Roraima, e quem está no caminho.
- **Descrição:** O Propaga projeta o avanço de incêndios em Roraima a partir dos fogos ativos detectados por satélite (Censipam), inclusive os pequenos e os urbanos que o painel oficial não mostra, da previsão do tempo hora a hora, do uso do solo do MapBiomas e do relevo do INPE. Trata os dois regimes de fogo do estado, o capim do lavrado e o sub-bosque da floresta, com modelos publicados e calibrados em 13.826 avanços de fogo medidos por satélite de 2023 a 2026. A cada simulação mostra o cenário provável e o pior caso, e lista as comunidades, terras indígenas, unidades de conservação e estradas que o fogo alcança, com a janela de chegada, e a vegetação e o carbono em risco. O modo Incêndios passados refaz um incêndio real com o tempo da época, ao lado do que o satélite registrou e, em 12 casos de até 6.190 ha, por cima da imagem de satélite da área queimada. Um clique em qualquer ponto simula um fogo começando ali. A validação fica na tela: em 871 avanços nunca vistos, até 3 horas, 72% entre a metade e o dobro do real onde o satélite consegue medir e 62% no total (28% sem calibrar), e o pior caso alcançou o fogo em 87%; de 6 a 12 horas o modelo exagera, e a tela diz. Roda inteiro no navegador, com código e dados abertos. É apoio para brigadas, defesa civil e bombeiros priorizarem o que avisar e proteger; não serve para posicionar equipes nem escolher rota de fuga.
- **Trilha:** Meio ambiente e economia verde
