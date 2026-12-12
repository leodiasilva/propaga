# Spec 02: projeção

**Situação:** entregue.

## Objetivo

A partir de um fogo real ou de um ponto clicado, a pessoa vê o avanço projetado em 3 horas e o alcance possível em 6 e 12 horas, com a incerteza à vista.

## Requisitos

### Ponto de partida

- **R1.** Num evento real, o fogo parte de todas as células da frente das últimas 24 horas, e a área que o evento já atingiu conta como sem combustível.
- **R2.** Num evento sem frente recente, a simulação parte da frente mais nova que o painel guarda ou, sem frente nenhuma, do polígono inteiro do evento. Nos dois casos a ficha e o texto copiado avisam que esse ponto de partida não foi validado.
- **R3.** Um clique em qualquer ponto de Roraima simula um fogo começando ali, agora ("E se pegar fogo aqui?"). Clique fora do estado não simula.

### Motor

- **R4.** A grade tem células de 0,001 grau (cerca de 111 m), numa janela de 801 × 801 células por simulação.
- **R5.** Cada célula tem uma classe de combustível: lavrado, floresta, pasto, campo úmido, derrubada recente ou não queima.
- **R6.** A taxa de propagação sai em m/min por célula, em função do combustível, do vento, da umidade e da declividade, com forma elíptica e hora de chegada por caminho mínimo em 96 direções.
- **R7.** O capim (lavrado, pasto, campo úmido) e a floresta usam modelos diferentes. A mata úmida barra o fogo e passa a queimar depois de cerca de 4 dias seguidos sem chuva.
- **R8.** O clima muda a cada hora: cada passo do fogo usa o vento, a temperatura e a umidade previstos para a hora em que acontece (Open-Meteo).
- **R9.** Os dias sem chuva da mata vêm do INPE; sem resposta ou sem foco perto, da chuva recente do Open-Meteo. A tela diz de qual fonte veio o número e deixa escolher mata "úmida" ou "seca".
- **R10.** O tempo de cada passo soma o combustível de todas as células atravessadas, de modo que uma barreira de uma célula segura o fogo, inclusive em diagonal.
- **R11.** Os ajustes de velocidade por vegetação vêm de `src/motor/calibracao.json`, gerado pela calibração ([spec 05](05-confianca.md)). O vento e a forma da elipse ficam no valor da literatura.

### Incerteza

- **R12.** Cada simulação roda seis cenários: o de referência e cinco variações (vento mais forte e ar mais seco; vento girado para cada lado; vento mais fraco e ar mais úmido; fogo duas vezes mais rápido, com a mata queimando pela borda).
- **R13.** O mapa pinta o cenário de referência e marca com listras o que só os cenários adversos alcançam.
- **R14.** A área de cada faixa sai em hectares.
- **R15.** Depois de 3 horas a tela marca o resultado como alcance possível, não como previsão.
- **R16.** Toda projeção vem com o aviso de uso: serve para priorizar, o fogo pode passar dos cenários adversos, não serve para posicionar equipes nem escolher rota de fuga.
- **R17.** Quando o fogo começa em derrubada recente, a tela avisa que o modelo exagera nessa vegetação.

### Tela

- **R18.** Os cenários rodam num Web Worker, sem travar a tela.
- **R19.** Uma régua do tempo anima o avanço de agora até 12 horas e pode ser arrastada. Respeita o pedido de menos movimento do sistema.
- **R20.** O som do fogo é opcional e começa desligado.
- **R21.** Enquanto a projeção busca os dados e calcula, um indicador no centro do mapa mostra a marca do Propaga animada (as células acendem da ignição para fora) e uma frase com o passo em andamento: buscar o vento, a umidade e os dias sem chuva; ler a vegetação e o relevo; calcular os seis cenários. Com aceiro, a frase diz que o cálculo é com ele e, depois, sem ele. O indicador:
  - só aparece se o trabalho passar de 250 ms, para não piscar em cálculo rápido;
  - some no resultado, no erro e quando a simulação é abandonada. Uma simulação que perdeu a vez não muda nem apaga o indicador da que tomou a frente;
  - some sozinho se um passo durar mais de 90 segundos;
  - não bloqueia o mapa: dá para arrastar e clicar por baixo dele;
  - é anunciado por leitor de tela (`role="status"`, `aria-live="polite"`) e, escondido, não guarda texto;
  - com o pedido de menos movimento do sistema, mostra a marca parada e a frase;
  - no celular fica no centro do mapa que sobra acima da ficha.

  O mesmo indicador aparece na busca inicial dos fogos de agora e, no modo Incêndios passados, do pedido até o fogo aparecer no mapa ([spec 04](04-incendios-passados.md)).

## Fora do escopo

- Vento diferente dentro da janela: vale a previsão do ponto de ignição para toda a área.
- Fogo entre edificações.
- Efeito do combate: a projeção supõe o fogo ativo o tempo todo.
- Posicionamento de equipes e rota de fuga.
- As opções testadas e não adotadas (meia-vida, ciclo dia e noite, atrito de estradas e rios, última queima, cura pelo NDVI), listadas em [nao-adotados.md](../docs/pesquisa/nao-adotados.md).

## Critérios de aceite

- Clicar num evento da lista: aparecem as faixas de 3, 6 e 12 horas, com as áreas em hectares, as listras dos cenários adversos e o aviso de uso.
- Clicar num ponto do lavrado e noutro de mata com a opção "úmida": no primeiro o fogo anda; no segundo a mata barra.
- A tela continua respondendo enquanto a simulação roda.
- Com a rede lenta, clicar num ponto do mapa: o indicador aparece no centro do mapa, a frase muda a cada passo e ele some quando as faixas aparecem. Dá para arrastar o mapa com ele na tela. Clicar em outro ponto antes do fim: o indicador continua, sem piscar, e some só com o resultado do segundo clique. Voltar à lista antes do fim: ele some na hora.
- `npm test` passa, incluindo `src/motor/*.test.js`, `src/cenarios.test.js`, `src/grade.test.js` e `src/ui/processando.test.js`.

## Onde está

| O quê | Arquivo |
|---|---|
| Parâmetros e classes de combustível | `src/motor/parametros.js` |
| Taxa de propagação | `src/motor/taxa.js` |
| Hora de chegada e área | `src/motor/propagacao.js` |
| Ajustes calibrados | `src/motor/calibracao.json` |
| Cenários e envelope | `src/cenarios.js`, `src/simulador.worker.js` |
| Janela, combustível e relevo | `src/grade.js`, `src/combustivel.js`, `src/relevo.js` |
| Clima e secura da mata | `src/clima.js`, `src/secura_inpe.js` |
| Frente do evento em células | `src/censipam.js`, `src/rasterizar.js` |
| Animação, régua e som | `src/ui/animacao.js`, `src/ui/chamas.js`, `src/ui/regua.js`, `src/ui/som.js` |
| Indicador de processamento | `src/ui/processando.js`, `src/ui/processando.css` |
| Avisos | `src/ui/avisos.js` |

Decisões: [ADR 0003](../docs/produto/decisoes/0003-motor-taxa-e-hora-de-chegada.md) (motor), [ADR 0008](../docs/produto/decisoes/0008-revisao-da-validacao-e-limites-de-uso.md) (limites de uso). Detalhe e motivos: [arquitetura](../docs/arquitetura.md#motor).
