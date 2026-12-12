// Indicador de processamento no centro do mapa: um cartão com a marca do
// Propaga (a grade de células do logo, acendendo da ignição para fora) e uma
// frase que diz o passo em andamento. O mapa é onde a pessoa está olhando, e é
// ali que fica o sinal principal de que há um cálculo em curso.
//
// Quem pede é um "dono": a projeção, os incêndios passados, a carga dos fogos
// de agora. Cada dono tem no máximo um pedido ativo, marcado por uma "vez".
// Quando outra simulação toma a frente, a anterior perde a vez: ela não muda
// nem apaga o indicador da nova.

import './processando.css'

/** Um trabalho mais rápido que isto não mostra o indicador: ele não pisca na tela. */
export const ATRASO_MS = 250
/** Um passo que dure mais que isto esconde o indicador: ele nunca fica na tela para sempre. */
export const TETO_MS = 90_000

/** Uma frase curta por passo do trabalho. */
export const PASSOS = {
  clima: 'Buscando o vento, a umidade e os dias sem chuva…',
  soPrevisao: 'Buscando o vento e a umidade previstos…',
  soChuva: 'Buscando os dias sem chuva no lugar…',
  climaEscolhido: 'Usando o clima que você escolheu…',
  terreno: 'Lendo a vegetação e o relevo do lugar…',
  soVegetacao: 'Lendo a vegetação do lugar…',
  cenarios: 'Calculando os seis cenários do fogo…',
  comAceiro: 'Calculando os seis cenários com o aceiro…',
  semAceiro: 'Calculando os cenários sem o aceiro, para comparar…',
  painel: 'Buscando os fogos de agora…',
  passado: 'Carregando o incêndio passado…',
}

/**
 * A frase do primeiro passo diz só o que a tela vai buscar de fato: a previsão
 * do tempo (clima automático), os dias sem chuva (mata automática) ou os dois.
 * @param {{previsao: boolean, diasSemChuva: boolean}} busca
 */
export function fraseDoClima({ previsao, diasSemChuva }) {
  if (previsao && diasSemChuva) return PASSOS.clima
  if (previsao) return PASSOS.soPrevisao
  return diasSemChuva ? PASSOS.soChuva : PASSOS.climaEscolhido
}

/**
 * A frase do segundo passo só fala do relevo quando ele vai ser lido: se os
 * dados do relevo não carregaram, a projeção roda só com a vegetação.
 * @param {boolean} comRelevo
 */
export function fraseDoTerreno(comRelevo) {
  return comRelevo ? PASSOS.terreno : PASSOS.soVegetacao
}

// ---------- os pedidos, em funções puras ----------

/** Sem `vez`, vale para qualquer pedido do dono; com ela, só para o pedido daquela vez. */
const naVez = (pedido, vez) => vez === undefined || pedido.vez === vez

/** O pedido ainda conta: o passo atual não passou do teto. */
const emAndamento = (pedido, agora, tetoMs) => agora - pedido.desde < tetoMs

/**
 * Abre o pedido de um dono, no lugar do que ele tinha.
 * Se o dono já tinha um pedido em andamento, a espera que ele cumpriu continua
 * valendo: o indicador não some e volta quando uma simulação toma a frente de outra.
 * @param {Record<string, {vez: unknown, texto: string, desde: number, mostrarEm: number}>} pedidos
 * @param {string} dono
 * @param {{vez?: unknown, texto: string, agora: number, atrasoMs?: number, tetoMs?: number}} p
 */
export function comecarPedido(pedidos, dono, { vez, texto, agora, atrasoMs = ATRASO_MS, tetoMs = TETO_MS }) {
  const anterior = pedidos[dono]
  const novo = agora + atrasoMs
  const mostrarEm = anterior && emAndamento(anterior, agora, tetoMs) ? Math.min(anterior.mostrarEm, novo) : novo
  return { ...pedidos, [dono]: { vez, texto, desde: agora, mostrarEm } }
}

/** Troca a frase do pedido (o trabalho passou para o passo seguinte) e recomeça a contagem do teto. */
export function dizerNoPedido(pedidos, dono, { vez, texto, agora }) {
  const pedido = pedidos[dono]
  if (!pedido || !naVez(pedido, vez) || pedido.texto === texto) return pedidos
  return { ...pedidos, [dono]: { ...pedido, texto, desde: agora } }
}

/** Fecha o pedido do dono: resultado, erro ou abandono. */
export function terminarPedido(pedidos, dono, vez) {
  const pedido = pedidos[dono]
  if (!pedido || !naVez(pedido, vez)) return pedidos
  const resto = { ...pedidos }
  delete resto[dono]
  return resto
}

/**
 * O que o indicador mostra agora: nada, ou a frase do pedido mais novo que já
 * cumpriu a espera e não passou do teto. `proximaEmMs` diz daqui a quanto tempo
 * a resposta pode mudar (`null` quando não há o que esperar).
 */
export function oQueMostrar(pedidos, agora, { tetoMs = TETO_MS } = {}) {
  let escolhido = null
  let proximaEmMs = null
  for (const pedido of Object.values(pedidos)) {
    if (!emAndamento(pedido, agora, tetoMs)) continue
    const naTela = agora >= pedido.mostrarEm
    const falta = (naTela ? pedido.desde + tetoMs : pedido.mostrarEm) - agora
    if (proximaEmMs === null || falta < proximaEmMs) proximaEmMs = falta
    if (naTela && (!escolhido || pedido.desde >= escolhido.desde)) escolhido = pedido
  }
  return { visivel: escolhido !== null, texto: escolhido ? escolhido.texto : '', proximaEmMs }
}

// ---------- o controle ----------

/**
 * Guarda os pedidos, decide o que mostrar e marca a próxima conferência. Não
 * toca a tela: `desenhar` recebe `{ visivel, texto }` só quando algo muda.
 * @param {object} p
 * @param {(estado: {visivel: boolean, texto: string}) => void} p.desenhar
 * @param {() => number} [p.agora] relógio em milissegundos
 * @param {(f: () => void, ms: number) => unknown} [p.agendar]
 * @param {(id: unknown) => void} [p.cancelar]
 */
export function criarControle({
  desenhar,
  agora = () => performance.now(),
  agendar = (f, ms) => setTimeout(f, ms),
  cancelar = (id) => clearTimeout(id),
  atrasoMs = ATRASO_MS,
  tetoMs = TETO_MS,
}) {
  let pedidos = {}
  let relogio = null
  let naTela = { visivel: false, texto: '' }

  function conferir() {
    if (relogio !== null) cancelar(relogio)
    relogio = null
    const { visivel, texto, proximaEmMs } = oQueMostrar(pedidos, agora(), { tetoMs })
    if (visivel !== naTela.visivel || texto !== naTela.texto) {
      naTela = { visivel, texto }
      desenhar(naTela)
    }
    if (proximaEmMs !== null) relogio = agendar(conferir, Math.max(1, Math.ceil(proximaEmMs)))
  }

  return {
    /** Começa o trabalho de um dono. A `vez` identifica esta rodada dele. */
    comecar(dono, texto, vez) {
      pedidos = comecarPedido(pedidos, dono, { vez, texto, agora: agora(), atrasoMs, tetoMs })
      conferir()
    },

    /** O trabalho passou para outro passo. Não faz nada se o dono já está em outra vez. */
    dizer(dono, texto, vez) {
      pedidos = dizerNoPedido(pedidos, dono, { vez, texto, agora: agora() })
      conferir()
    },

    /** O trabalho acabou. Com `vez`, só vale se ela ainda for a do pedido ativo. */
    terminar(dono, vez) {
      pedidos = terminarPedido(pedidos, dono, vez)
      conferir()
    },
  }
}

// ---------- a marca ----------

// A grade do logo (public/logo.svg), em coluna e linha. A ignição fica à esquerda
// e o vento alonga a mancha para a direita; as faixas são as de 3, 6 e 12 horas.
const IGNICAO = [0, 2]
const FAIXAS_DA_MARCA = {
  h3: [[1, 1], [1, 2], [2, 2], [1, 3]],
  h6: [[2, 0], [2, 1], [3, 1], [3, 2], [4, 2], [2, 3], [3, 3], [2, 4]],
  h12: [[3, 0], [4, 0], [4, 1], [5, 1], [5, 2], [6, 2], [4, 3], [5, 3], [3, 4], [4, 4]],
}

/** Quanto o "fogo" da marca leva para andar uma célula, em milissegundos. */
export const MS_POR_CELULA = 120

/**
 * As células da marca, com a hora em que cada uma acende: quanto mais longe da
 * ignição, mais tarde.
 * @returns {{col: number, lin: number, faixa: 'ignicao'|'h3'|'h6'|'h12', atrasoMs: number}[]}
 */
export function celulasDaMarca() {
  const [col0, lin0] = IGNICAO
  const celulas = [{ col: col0, lin: lin0, faixa: 'ignicao', atrasoMs: 0 }]
  for (const [faixa, lista] of Object.entries(FAIXAS_DA_MARCA)) {
    for (const [col, lin] of lista) {
      celulas.push({ col, lin, faixa, atrasoMs: Math.round(Math.hypot(col - col0, lin - lin0) * MS_POR_CELULA) })
    }
  }
  return celulas
}

/** A marca em SVG, com as mesmas medidas do logo. É enfeite: o texto ao lado diz o que acontece. */
export function htmlDaMarca() {
  const celulas = celulasDaMarca()
    .map(
      ({ col, lin, faixa, atrasoMs }) =>
        `<rect class="celula ${faixa}" x="${6 + 17 * col}" y="${23 + 17 * lin}" width="14" height="14" rx="2" style="animation-delay:${atrasoMs}ms"/>`,
    )
    .join('')
  return `<svg class="processando-marca" viewBox="0 17 128 94" width="128" height="94" aria-hidden="true" focusable="false">${celulas}</svg>`
}

// ---------- a tela ----------

/**
 * Monta o indicador dentro de `onde` (o mapa) e devolve o controle dele.
 * Escondido, o cartão fica sem texto nenhum.
 * @param {HTMLElement} onde
 * @param {object} [relogio] `agora`, `agendar` e `cancelar` de `criarControle`, para os testes
 */
export function criarIndicador(onde, relogio = {}) {
  const raiz = document.createElement('div')
  raiz.className = 'processando'
  raiz.setAttribute('role', 'status')
  raiz.setAttribute('aria-live', 'polite')
  raiz.innerHTML = `<div class="processando-cartao" hidden>${htmlDaMarca()}<p class="processando-texto"></p></div>`
  onde.append(raiz)
  const cartao = raiz.firstElementChild
  const frase = cartao.querySelector('.processando-texto')
  return criarControle({
    ...relogio,
    desenhar({ visivel, texto }) {
      frase.textContent = texto
      cartao.hidden = !visivel
    },
  })
}

let doMapa = null

/** O indicador do mapa. É um só na página: quem pede primeiro o cria, os outros recebem o mesmo. */
export function indicadorDoMapa(mapa) {
  doMapa ??= criarIndicador(mapa.getContainer())
  return doMapa
}
