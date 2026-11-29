# Plano de design da interface

Proposta de 22/11/2026 para a versão de apresentação do Propaga, aprovada pelo autor no mesmo dia e construída em 22/11 (estrutura, ficha, camadas, "Sobre", régua do tempo, chamas e celular).

## Para quem e para quê

- **Quem usa:** o oficial de dia num centro de operações, numa tela grande, e a equipe em campo, no celular. Também o júri, que vai abrir sem explicação nenhuma.
- **O trabalho da tela:** clicar num fogo e responder em poucos segundos **para onde ele vai, quando chega e quem está no caminho**. Depois, **quanto confiar nisso**.

## O que está errado hoje

- Uma coluna única e longa mistura controles, resultado, camadas, validação e créditos. O resultado fica no meio da rolagem.
- O primeiro item em risco, que é o que importa, aparece depois de áreas em hectares.
- Os rótulos estão em caixa-alta ("ÁREA NOVA PROJETADA"), e o cabeçalho é escuro com um único laranja: aparência de modelo pronto.
- A mancha aparece de uma vez, sem mostrar o fogo andando.

## Direção visual

**Ideia central:** carta de operações do lavrado. Fundo frio e claro, como papel de mapa ao sol, para o mapa respirar. A cor quente fica reservada ao fogo e ao tempo de chegada. Nada mais na tela é vermelho ou laranja.

| Papel | Cor | Uso |
|---|---|---|
| Tinta | `#1F2A2E` | texto e ícones (cinza-ardósia, não preto) |
| Papel | `#EEF1EF` | fundo do painel (cinza frio, não creme) |
| Brasa, até 3 h | `#B3261E` | faixa de 3 h e frente ativa |
| Chama, até 6 h | `#E0662A` | faixa de 6 h |
| Âmbar, até 12 h | `#F2B84B` | faixa de 12 h |
| Fumaça | `#7C8A8F` | cenários adversos (hachurado) e área já queimada |
| Pessoas | `#3F5BA8` | população, escolas e saúde: o que se protege, em contraste frio com o fogo |

**Tipografia:**
- **Atkinson Hyperlegible Next** em tudo o que se lê: feita para leitura rápida e com baixa visão, boa para tela de operações e sol no celular.
- **Barlow Semi Condensed** só para os números grandes: hectares, horas e a régua do tempo. Lembra a sinalização de estrada e de emergência.

Os rótulos ficam em caixa normal. Não usar fonte monoespaçada nem caixa-alta.

## Organização

```
┌──────────────────────────────────────────────────────────────┬──────────────┐
│ Propaga   Roraima · previsão real às 14h          [Camadas]  │ Ficha do fogo│
│                                                              │              │
│                         MAPA EM TELA CHEIA                   │ Primeiro no  │
│                   (o fogo anda sobre o lavrado)              │ caminho:     │
│                                                              │ Escola X     │
│                                                              │ em 3 h 40    │
│                                                              │              │
│                                                              │ [Projeção]   │
│                                                              │ [No caminho] │
│                                                              │ [Confiança]  │
├──────────────────────────────────────────────────────────────┤              │
│  ▶  agora ━━━━━━━━●━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ 12 h        │              │
│     14h       17h (3 h)       20h (6 h)              02h     │              │
└──────────────────────────────────────────────────────────────┴──────────────┘
```

- **Mapa em tela cheia**, e ele é o destaque.
- **Ficha do fogo** à direita, sempre na mesma ordem:
  1. o primeiro item ameaçado e a hora em que o fogo chega;
  2. três abas.
- **As três abas:**

| Aba | O que mostra |
|---|---|
| **Projeção** | Hectares novos em 3, 6 e 12 h e nos cenários adversos, vento, condição da mata |
| **No caminho** | Lista em ordem de chegada (pessoas, escolas, saúde, localidades, terras indígenas, rodovias, linhas de transmissão), cada item com a hora |
| **Confiança** | 62% dentro do dobro, 87% de alcance em distância dos cenários adversos e o que o modelo não vê (combate, noite, vento local), em linguagem simples |

- **Camadas** viram um botão que abre um painel por cima do mapa, sem ocupar a coluna.
- **Créditos e fontes** vão para "Sobre os dados", aberto por um link no rodapé do mapa.
- **No celular**, a ficha vira uma folha que sobe de baixo: fechada, mostra só o primeiro ameaçado e a hora; puxada, mostra as abas. A régua do tempo fica logo acima da folha.
- **Alinhamento:** tudo alinhado à esquerda. Números grandes alinhados pela unidade.

## A animação: as chamas percorrendo o caminho

É o único momento de movimento sem clique, e é o que a apresentação vai lembrar.

- **Régua do tempo** de agora até 12 h, com as horas reais do relógio de Boa Vista. Depois de cada simulação, ela toca uma vez sozinha, em cerca de 8 s.
- **A cada quadro**, a hora de chegada de cada célula, que o motor já calcula, define o estado da célula:
  - **na frente** (chegou nos últimos minutos): brilho de brasa, com chamas tremulando;
  - **queimada** (chegou antes): cor da faixa (3, 6 ou 12 h) escurecendo para cinza de fuligem;
  - **à frente do fogo:** nada.
- **Chamas:** pequenas chamas desenhadas num canvas sobre o mapa, nas células da frente. Cada uma tem um tremor próprio e se inclina a favor do vento daquela hora. Na madrugada ficam menores e mais lentas, porque o fogo quase para (ciclo diário).
- **Itens no caminho:** quando a frente chega a uma escola, um posto de saúde ou uma localidade, o marcador acende e o item da aba "No caminho" se destaca.
- **Controle:** a régua pode ser arrastada para qualquer hora. Barra de espaço toca e pausa.
- **Cenários adversos:** ficam hachurados em fumaça por trás de tudo, parado.
- **Movimento reduzido:** quem pede menos movimento no sistema vê as faixas paradas, e a régua continua funcionando sem chamas.

**Como fazer sem pesar:**
- Recortar a grade só onde o fogo chega e redesenhar só a faixa que mudou.
- No máximo cerca de 300 chamas na tela.
- Meta de 30 quadros por segundo num celular comum.

## Organização do código

O `main.js` tem 871 linhas e mistura tudo. Ele vira:

| Arquivo | Papel |
|---|---|
| `src/ui/ficha.js` | ficha do fogo e as três abas |
| `src/ui/camadas.js` | painel de camadas e legendas |
| `src/ui/regua.js` | régua do tempo e reprodução |
| `src/ui/chamas.js` | animação: estado das células por instante e as chamas |
| `src/ui/sobre.js` | "Sobre os dados" |
| `src/main.js` | só a orquestração |

As contas da animação ficam em funções puras, testadas no Vitest: o estado de cada célula num instante e a escolha das células da frente.

## Revisão contra o modelo pronto

- **Troquei** o cabeçalho escuro com um só laranja (aparência de modelo) pelo fundo frio e claro. O quente ficou só para o fogo.
- **Troquei** o fundo creme, que seria a segunda tentação para "mapa antigo", pelo cinza frio do papel.
- **Tirei** a caixa-alta, os cartões iguais com sombra e a fonte monoespaçada para dados.
- **A única ousadia** é o fogo andando pela régua do tempo. O resto fica quieto.

## Como ficou (22/11)

- Tudo o que está acima foi feito, com três acréscimos vistos ao abrir a tela:
  - um marcador no centro de cada evento de fogo, porque de longe o polígono do evento some;
  - a ficha vazia mostra logo o acerto medido (62% dentro do dobro);
  - se a pessoa pede menos movimento no sistema, nada toca sozinho, mas o play mostra a animação, porque foi pedida.
- Pendências: conferir num celular de verdade e medir quadros por segundo; as chamas na madrugada dependem do ciclo diário entrar no motor.

## Revisão de 26/11: achar, voltar e ler menos

O autor usou a tela como um jurado usaria e se perdeu em dois pontos: demorou para achar um incêndio entre mais de 400 marcadores e, depois de aproximar o mapa, não tinha como voltar. Também havia texto demais para quem não conhece fogo. O que mudou:

- **A ficha tem dois estados.** O começo (o que é, três passos e a lista dos fogos de agora) e um fogo aberto (lugar, primeiro no caminho, aviso e abas). "Todos os fogos" e Esc voltam ao começo.
- **O fogo tem nome de lugar.** O número do evento não diz nada a quem chega; o título é a localidade mais próxima e a distância, e o número fica na linha de baixo.
- **Roraima inteira a um clique,** num botão do mapa abaixo do zoom, sem desfazer a simulação.
- **Número antes de parágrafo.** A aba Confiança abre com três números e uma frase que define acerto. O texto completo do teste continua na tela, recolhido em "Como foi testado": nada foi apagado, só saiu da frente.
- **O que é de segurança não se recolhe.** O aviso de não posicionar equipe, a marca de alcance possível depois de 3 h e o contraponto do El Niño quando o cenário provável trata a mata como úmida continuam à vista.
- **Legenda no mapa,** porque as cores dos marcadores e das faixas só eram explicadas no painel de camadas.
- "Sobre os dados" virou "Como funciona": o que é, como ajuda e como funciona, com as fontes recolhidas.
- **Sem barra de rolagem.** A ficha inicial mede a própria altura e mostra só os fogos que cabem. Com um fogo aberto, as três abas cabem num notebook de 1366 × 768; a exceção é o provável parado, em que a frase de segurança fica à vista mesmo que role.
- **"E se pegar fogo aqui?"** fica em cima do mapa na tela inicial: simular num ponto qualquer é o que mais mostra o motor, e estava escondido numa linha.
- **O mapa mostra o terreno:** relevo sombreado e as vicinais por cima do uso do solo, em traço escuro sobre fundo claro (nada de vermelho ou laranja, que continuam só do fogo).

## Recorte, aviso e som (26/11)

- **Só Roraima no mapa.** Tudo o que fica fora do contorno do estado é coberto pela cor do papel: o estado aparece como uma ilha, sem o quadrado do uso do solo nem fogos dos vizinhos. O enquadramento inicial segue os limites do estado, e não mais a caixa com folga.
- **"Copiar aviso"** fica na linha de "Todos os fogos", sem ocupar altura: resume o fogo aberto em texto para mandar por mensagem. O texto leva a mesma ressalva de segurança da tela.
- **Som do fogo,** pedido pelo autor: um ronco e estalos gerados pelo navegador, só enquanto o fogo anda. Começa desligado (navegador nenhum toca som sem um clique, e quem abre a demo numa sala não espera barulho); liga-se no alto-falante da régua.
- **Reserva:** com o Censipam fora do ar, o topo diz "fogos guardados em" e a data; a tela nunca abre vazia.

## Logo (26/11)

Escolhido pelo autor entre quatro propostas: **a grade de células**. É o próprio simulador desenhado: a célula escura é a ignição, e as células em brasa, chama e âmbar são o alcance em 3, 6 e 12 horas, alongado pelo vento. Usa só as cores do fogo da paleta, sobre fundo claro. Arquivos: `public/logo.svg` (topo da tela e README) e `public/favicon.svg` (aba do navegador, com fundo claro para aparecer também em aba escura).

## Etapas

| Quando | O quê |
|---|---|
| 23/11 | Estrutura nova: mapa em tela cheia, ficha com abas, camadas e "Sobre". Celular com a folha de baixo |
| 24/11 | Régua do tempo e animação das chamas, com testes das contas |
| 25/11 | Itens que acendem no caminho, acessibilidade (teclado, contraste, movimento reduzido) e teste em celular |
| 26/11 | Revisão com capturas de tela, ajustes finos |
| 27/11 | Congelamento |
