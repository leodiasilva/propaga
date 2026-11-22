// Roda o motor da demo sobre um incêndio passado, dentro do domínio.
// Duas leituras do mesmo cálculo:
//   - a cada passagem: parte do perímetro real de cada observação e projeta
//     até a seguinte (o procedimento que a calibração validou);
//   - contínua: uma corrida só desde a ignição, com ignições extras para o que
//     o fogo não alcança, e depois o tempo do motor é trocado pelo das passagens.

import { CLASSE } from '../motor/parametros.js'
import { simular } from '../motor/propagacao.js'
import { climasAPartirDe } from './clima_passado.js'
import { aplicarDominio } from './dominio.js'
import { observacaoDeCadaCelula } from './observado.js'

const MIN = 60000

/** Quantas vezes o intervalo entre observações o motor corre em cada segmento. */
export const FOLGA_DE_TEMPO = 2

/**
 * O clima a partir de `de`, só até a hora em que a corrida acaba: o motor
 * calcula a taxa de cada hora da lista antes de rodar, e um evento de dias
 * teria centenas de horas que o segmento nunca usa.
 */
const climasDoTrecho = (climas, de, minutosMaximos) =>
  climasAPartirDe(climas, de).slice(0, Math.ceil(minutosMaximos / 60) + 1)

const grade = (janela, classes, elevacao) => ({
  nx: janela.n,
  ny: janela.n,
  celula: janela.celula,
  classes,
  ...(elevacao ? { elevacao } : {}),
})

const emCelulas = (indices, n) => indices.map((i) => ({ col: i % n, lin: Math.floor(i / n) }))

/** Índices das células do vetor com o valor dado (ou que passam no teste). */
function onde(vetor, teste) {
  const saida = []
  for (let i = 0; i < vetor.length; i++) if (teste(vetor[i])) saida.push(i)
  return saida
}

/**
 * @typedef {object} Segmento
 * @property {number} k índice da observação em que o segmento termina
 * @property {number} de tempo (ms) da observação anterior
 * @property {number} ate tempo (ms) da observação k
 * @property {Float64Array} chegada minutos desde `de`, até `FOLGA_DE_TEMPO` vezes
 *   o intervalo; Infinity onde não chega
 * @property {number[]} frente células em chamas no início
 * @property {number[]} novas células que apareceram na observação k
 */

/**
 * A cada observação, o motor parte da frente real e roda até a seguinte.
 * A frente é o que queimou desde a observação anterior (se nada, tudo o que já
 * queimou); o resto do já queimado vira área sem combustível, como na calibração.
 * @returns {Segmento[]}
 */
export function corridaPorPassagem({ observacoes, janela, classes, elevacao, climas, dominio, ajustes }) {
  const { n } = janela
  const obsDe = observacaoDeCadaCelula(observacoes, janela, dominio)
  const base = aplicarDominio(classes, dominio, n)
  const segmentos = []
  for (let k = 1; k < observacoes.length; k++) {
    const de = observacoes[k - 1].tempo
    const ate = observacoes[k].tempo
    if (!(ate > de)) continue
    let frente = onde(obsDe, (o) => o === k - 1)
    if (frente.length === 0) frente = onde(obsDe, (o) => o !== -1 && o <= k - 1)
    if (frente.length === 0) continue
    const naFrente = new Set(frente)
    const classesDoSegmento = new Uint8Array(base)
    for (let i = 0; i < obsDe.length; i++) {
      if (obsDe[i] !== -1 && obsDe[i] <= k - 1 && !naFrente.has(i)) classesDoSegmento[i] = CLASSE.NAO_QUEIMA
    }
    // corre além do intervalo para medir o atraso das células que chegam depois da passagem
    const tempoMaximo = (FOLGA_DE_TEMPO * (ate - de)) / MIN
    const { chegada } = simular(
      grade(janela, classesDoSegmento, elevacao),
      climasDoTrecho(climas, de, tempoMaximo),
      emCelulas(frente, n),
      { tempoMaximo, ajustes },
    )
    segmentos.push({ k, de, ate, chegada, frente, novas: onde(obsDe, (o) => o === k) })
  }
  return segmentos
}

/** Componentes de células (vizinhança de 8) dentro de `conjunto`. */
function componentes(conjunto, n) {
  const visto = new Set()
  const saida = []
  for (const inicio of conjunto) {
    if (visto.has(inicio)) continue
    const pilha = [inicio]
    const comp = []
    visto.add(inicio)
    while (pilha.length) {
      const i = pilha.pop()
      comp.push(i)
      const c = i % n
      const l = (i - c) / n
      for (let dl = -1; dl <= 1; dl++) {
        for (let dc = -1; dc <= 1; dc++) {
          const c2 = c + dc
          const l2 = l + dl
          if (c2 < 0 || c2 >= n || l2 < 0 || l2 >= n) continue
          const j = l2 * n + c2
          if (conjunto.has(j) && !visto.has(j)) {
            visto.add(j)
            pilha.push(j)
          }
        }
      }
    }
    saida.push(comp)
  }
  return saida
}

/**
 * Uma corrida só desde a primeira observação. O que ela não alcança (ilha,
 * fogo que saltou) ganha uma ignição extra na célula mais central do que
 * apareceu primeiro, com o clima a partir do início do intervalo em que
 * apareceu.
 * @returns {{chegada: Float64Array, extras: {k: number, tempo: number, celulas: number[]}[]}}
 *   `chegada` em minutos desde a primeira observação com geometria
 */
export function corridaContinua({ observacoes, janela, classes, elevacao, climas, dominio, ajustes }) {
  const { n } = janela
  const obsDe = observacaoDeCadaCelula(observacoes, janela, dominio)
  const k0 = observacoes.findIndex((o) => o.geometria)
  const t0 = observacoes[k0]?.tempo
  const ignicao = onde(obsDe, (o) => o === k0)
  if (k0 < 0 || ignicao.length === 0) throw new Error('Ignição fora do domínio')

  const base = aplicarDominio(classes, dominio, n)
  const g = grade(janela, base, elevacao)
  const chegada = simular(g, climasAPartirDe(climas, t0), emCelulas(ignicao, n), { ajustes }).chegada

  const extras = []
  // só conta como não alcançada a célula que tem combustível
  const sobra = new Set(onde(chegada, (c) => c === Infinity).filter((i) => dominio.celulas.has(i) && base[i] !== CLASSE.NAO_QUEIMA))
  for (const comp of componentes(sobra, n)) {
    const kmin = Math.min(...comp.map((i) => obsDe[i]))
    const primeiras = comp.filter((i) => obsDe[i] === kmin)
    const cx = primeiras.reduce((s, i) => s + (i % n), 0) / primeiras.length
    const cy = primeiras.reduce((s, i) => s + Math.floor(i / n), 0) / primeiras.length
    const semente = primeiras.reduce((a, b) =>
      Math.hypot((a % n) - cx, Math.floor(a / n) - cy) <= Math.hypot((b % n) - cx, Math.floor(b / n) - cy) ? a : b,
    )
    const de = observacoes[Math.max(0, kmin - 1)].tempo
    const extra = simular(g, climasAPartirDe(climas, de), emCelulas([semente], n), { ajustes }).chegada
    const deslocamento = (de - t0) / MIN
    let alcancou = false
    for (let i = 0; i < chegada.length; i++) {
      if (extra[i] === Infinity) continue
      const t = deslocamento + extra[i]
      if (t < chegada[i]) {
        if (chegada[i] === Infinity) alcancou = true
        chegada[i] = t
      }
    }
    if (alcancou) extras.push({ k: kmin, tempo: de, celulas: [semente] })
  }
  return { chegada, extras }
}

/**
 * Troca o tempo do motor pelo das passagens. Mapeamento linear por partes,
 * crescente, que leva o tempo em que o motor queimou a fração observada do
 * domínio até o tempo da observação em que essa fração apareceu.
 * @returns {Float64Array} minutos desde a primeira observação; Infinity onde o motor não chega
 */
export function reescalarNoTempo({ chegada, observacoes, observada, dominio }) {
  const celulas = [...dominio.celulas].filter((i) => observada[i] !== -1)
  const motor = celulas.map((i) => chegada[i]).filter(Number.isFinite).sort((a, b) => a - b)
  const saida = new Float64Array(chegada.length).fill(Infinity)
  if (motor.length === 0) return saida
  const t0 = observacoes.find((o) => o.tempo != null).tempo

  const total = celulas.length
  const pontos = [[0, 0]]
  for (let k = 0; k < observacoes.length; k++) {
    const ate = celulas.filter((i) => observada[i] <= k).length
    if (ate === 0) continue
    const tau = motor[Math.min(motor.length, Math.ceil((ate / total) * motor.length)) - 1]
    const real = (observacoes[k].tempo - t0) / MIN
    const ultimo = pontos.at(-1)
    if (tau > ultimo[0] && real > ultimo[1]) pontos.push([tau, real])
  }
  for (let i = 0; i < chegada.length; i++) {
    const t = chegada[i]
    if (!Number.isFinite(t)) continue
    let j = 1
    while (j < pontos.length - 1 && t > pontos[j][0]) j++
    if (pontos.length === 1) {
      saida[i] = t
      continue
    }
    const [x0, y0] = pontos[j - 1]
    const [x1, y1] = pontos[j]
    saida[i] = y0 + ((t - x0) / (x1 - x0)) * (y1 - y0)
  }
  return saida
}
