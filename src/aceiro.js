// Aceiro desenhado pela pessoa: uma linha no mapa vira uma faixa de células sem
// combustível na janela da simulação, e a projeção roda de novo para comparar.
//
// É um exercício: supõe um aceiro limpo, largo o bastante e já pronto quando o
// fogo chega. A faixa tem uma célula de largura (cerca de 111 m), que é a menor
// barreira que a grade representa, e não a largura de um aceiro de verdade.

import { CLASSE } from './motor/parametros.js'
import { areaQueimadaHa } from './motor/propagacao.js'

/**
 * Células da janela que a linha atravessa. A sequência de cada trecho anda
 * sempre de lado (nunca em diagonal), para o fogo não passar pelo canto entre
 * duas células da faixa.
 *
 * @param {[number, number][]} pontos longitude e latitude, em graus
 * @param {{oeste: number, norte: number, celulaGraus: number, n: number}} janela
 * @returns {{col: number, lin: number}[]} sem repetição; só células da janela
 */
export function celulasDaLinha(pontos, janela) {
  const { oeste, norte, celulaGraus: g, n } = janela
  const validos = (pontos ?? []).filter((p) => Number.isFinite(p?.[0]) && Number.isFinite(p?.[1]))
  const marcadas = new Set()
  const marcar = (col, lin) => {
    if (col >= 0 && col < n && lin >= 0 && lin < n) marcadas.add(lin * n + col)
  }
  // posição em unidades de célula: x cresce para o leste, y para o sul
  const emCelulas = ([lon, lat]) => [(lon - oeste) / g, (norte - lat) / g]

  if (validos.length === 1) {
    const [x, y] = emCelulas(validos[0])
    marcar(Math.floor(x), Math.floor(y))
  }
  for (let i = 1; i < validos.length; i++) {
    const [x0, y0] = emCelulas(validos[i - 1])
    const [x1, y1] = emCelulas(validos[i])
    // trecho inteiro longe da janela: nada a marcar (e nada de percorrer milhares de células)
    if (Math.max(x0, x1) < 0 || Math.min(x0, x1) >= n || Math.max(y0, y1) < 0 || Math.min(y0, y1) >= n) continue
    let col = Math.floor(x0)
    let lin = Math.floor(y0)
    const colFim = Math.floor(x1)
    const linFim = Math.floor(y1)
    const dx = x1 - x0
    const dy = y1 - y0
    const passoCol = Math.sign(dx)
    const passoLin = Math.sign(dy)
    // instante (0 a 1) em que o trecho cruza a próxima borda de coluna e de linha
    let tCol = passoCol === 0 ? Infinity : ((passoCol > 0 ? col + 1 : col) - x0) / dx
    let tLin = passoLin === 0 ? Infinity : ((passoLin > 0 ? lin + 1 : lin) - y0) / dy
    const dtCol = passoCol === 0 ? Infinity : Math.abs(1 / dx)
    const dtLin = passoLin === 0 ? Infinity : Math.abs(1 / dy)
    marcar(col, lin)
    // um passo por borda cruzada; no canto exato anda primeiro de lado, depois na vertical
    let passos = Math.abs(colFim - col) + Math.abs(linFim - lin)
    while (passos-- > 0) {
      if (tCol <= tLin && col !== colFim) {
        col += passoCol
        tCol += dtCol
      } else if (lin !== linFim) {
        lin += passoLin
        tLin += dtLin
      } else {
        col += passoCol
        tCol += dtCol
      }
      marcar(col, lin)
    }
  }
  return [...marcadas].map((i) => ({ col: i % n, lin: Math.floor(i / n) }))
}

/**
 * Cópia da grade com as células da linha marcadas como "não queima". A grade
 * original não muda. As células de `manter` (onde o fogo já está) ficam como
 * eram: o aceiro não apaga fogo.
 *
 * @param {{nx: number, ny: number, classes: Uint8Array}} grade grade da janela
 * @param {[number, number][]} pontos linha em longitude e latitude
 * @param {{oeste: number, norte: number, celulaGraus: number, n: number}} janela
 * @param {{manter?: {col: number, lin: number}[]}} [opcoes]
 * @returns {{grade: object, marcadas: number}} `marcadas` conta as células que
 *   deixaram de queimar (0 se a linha ficou fora da janela)
 */
export function aplicarAceiro(grade, pontos, janela, { manter = [] } = {}) {
  const classes = new Uint8Array(grade.classes)
  const n = janela.n
  const intocadas = new Set(manter.map(({ col, lin }) => lin * n + col))
  let marcadas = 0
  for (const { col, lin } of celulasDaLinha(pontos, janela)) {
    const i = lin * n + col
    if (intocadas.has(i) || classes[i] === CLASSE.NAO_QUEIMA) continue
    classes[i] = CLASSE.NAO_QUEIMA
    marcadas++
  }
  return { grade: { ...grade, classes }, marcadas }
}

/**
 * Compara a área alcançada sem e com o aceiro, no cenário de referência e nos
 * cenários adversos, em cada horizonte. As áreas não contam o que já queimava
 * na hora zero.
 *
 * @param {{provavel: ArrayLike<number>, piorCaso: ArrayLike<number>}} sem horas de chegada sem o aceiro
 * @param {{provavel: ArrayLike<number>, piorCaso: ArrayLike<number>}} com horas de chegada com o aceiro
 * @param {number} celula lado da célula em metros
 * @param {number[]} [horas]
 * @returns {{horas: number, referencia: object, adversos: object}[]} em cada
 *   cenário: `semHa`, `comHa` e `diferencaHa` (sem menos com)
 */
export function compararAceiro(sem, com, celula, horas = [3, 6, 12]) {
  const area = (chegada, h) => areaQueimadaHa(chegada, h * 60, celula) - areaQueimadaHa(chegada, 0, celula)
  const lado = (a, b, h) => {
    const semHa = area(a, h)
    const comHa = area(b, h)
    return { semHa, comHa, diferencaHa: semHa - comHa }
  }
  return horas.map((h) => ({
    horas: h,
    referencia: lado(sem.provavel, com.provavel, h),
    adversos: lado(sem.piorCaso, com.piorCaso, h),
  }))
}
