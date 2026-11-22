// Medidas de acerto da reconstituição, sobre a corrida a cada passagem.
// Todas comparam a simulação com o que o satélite viu, que só diz em que
// intervalo (entre duas passagens) cada célula passou a fazer parte do evento.

import { intervaloDaObservacao } from './observado.js'

const MIN = 60000
const HORA = 3600000
const MAX_PARES = 2000 // células usadas no tau-b (custo quadrático)

const mediana = (valores) => {
  if (valores.length === 0) return null
  const v = [...valores].sort((a, b) => a - b)
  const meio = v.length >> 1
  return v.length % 2 ? v[meio] : (v[meio - 1] + v[meio]) / 2
}

/** Células com chegada a partir da ignição, fora da frente (que chega em 0). */
const alcancadas = (s) => {
  const lista = []
  for (let i = 0; i < s.chegada.length; i++) if (s.chegada[i] > 0 && s.chegada[i] < Infinity) lista.push(i)
  return lista
}

/** Correlação de postos de Kendall (tau-b), com tratamento de empates. NaN se um lado não varia. */
export function tauB(x, y) {
  let concordantes = 0
  let discordantes = 0
  let empatesX = 0
  let empatesY = 0
  for (let i = 0; i < x.length; i++) {
    for (let j = i + 1; j < x.length; j++) {
      const dx = Math.sign(x[i] - x[j])
      const dy = Math.sign(y[i] - y[j])
      if (dx === 0) empatesX++
      if (dy === 0) empatesY++
      if (dx === 0 || dy === 0) continue
      if (dx === dy) concordantes++
      else discordantes++
    }
  }
  const pares = (x.length * (x.length - 1)) / 2
  const denominador = Math.sqrt((pares - empatesX) * (pares - empatesY))
  return denominador === 0 ? NaN : (concordantes - discordantes) / denominador
}

/**
 * Distância, em horas, entre a hora simulada de cada célula alcançada e o
 * intervalo (entre duas passagens) em que ela apareceu de fato: zero dentro
 * dele, atraso se depois, adiantamento se antes. Mediana das células.
 * @param {{segmentos: object[], observacoes: object[], observada: Int16Array}} p
 */
export function erroDeHora({ segmentos, observacoes, observada }) {
  const erros = []
  for (const s of segmentos) {
    for (const i of alcancadas(s)) {
      const m = observada[i]
      if (m < 0) continue
      const t = s.de + s.chegada[i] * MIN
      const { de, ate } = intervaloDaObservacao(observacoes, m)
      erros.push(t > ate ? (t - ate) / HORA : t < de ? (de - t) / HORA : 0)
    }
  }
  return { medianaHoras: mediana(erros), n: erros.length }
}

/** Fração das células novas alcançadas até a passagem seguinte. */
export function alcance({ segmentos }) {
  let novas = 0
  let alcancou = 0
  for (const s of segmentos) {
    const limite = (s.ate - s.de) / MIN
    for (const i of s.novas) {
      novas++
      if (s.chegada[i] <= limite) alcancou++
    }
  }
  return novas === 0 ? null : alcancou / novas
}

/**
 * Área simulada que cresce até a passagem seguinte dividida pela observada,
 * por segmento com crescimento observado; mediana dos segmentos.
 */
export function razaoDeVelocidade({ segmentos }) {
  const razoes = []
  for (const s of segmentos) {
    if (s.novas.length === 0) continue
    const limite = (s.ate - s.de) / MIN
    const simuladas = alcancadas(s).filter((i) => s.chegada[i] <= limite).length
    razoes.push(simuladas / s.novas.length)
  }
  return { mediana: mediana(razoes), n: razoes.length }
}

/** Ordem simulada contra a observada (tau-b) nas células alcançadas, de todos os segmentos. */
function acertoDaOrdem({ segmentos, observacoes, observada }) {
  const x = []
  const y = []
  for (const s of segmentos) {
    for (const i of alcancadas(s)) {
      if (observada[i] < 0) continue
      x.push(s.de + s.chegada[i] * MIN)
      y.push(observacoes[observada[i]].tempo)
    }
  }
  const passo = Math.max(1, Math.ceil(x.length / MAX_PARES))
  const amostra = (v) => v.filter((_, i) => i % passo === 0)
  return x.length < 2 ? null : tauB(amostra(x), amostra(y))
}

/**
 * As quatro medidas da corrida a cada passagem. `null` onde não há o que medir.
 * `observacoes` é quantas observações os segmentos cobrem.
 */
export function medir({ segmentos, observacoes, observada }) {
  const ordem = acertoDaOrdem({ segmentos, observacoes, observada })
  return {
    erroDeHoraMedianaHoras: erroDeHora({ segmentos, observacoes, observada }).medianaHoras,
    acertoDaOrdem: Number.isNaN(ordem) ? null : ordem,
    razaoDeVelocidade: razaoDeVelocidade({ segmentos }).mediana,
    alcance: alcance({ segmentos }),
    observacoes: segmentos.length ? segmentos.length + 1 : 0,
  }
}
