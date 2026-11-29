// Contas da animação do fogo andando: o que cada célula mostra num instante
// e quais células formam a frente. Funções puras, sem tela, testadas no Vitest.
//
// O instante `t` é em minutos desde agora (o início da simulação). A hora de
// chegada de cada célula vem do motor.

import { COR_PIOR_CASO, FAIXAS } from '../mancha.js'

// a frente é o que chegou nos últimos minutos
export const LARGURA_DA_FRENTE = 20
// cor da brasa na frente e da fuligem para onde o queimado escurece
const BRASA = [255, 214, 122]
const FULIGEM = [74, 66, 62]
const OPACIDADE = 165
const OPACIDADE_PIOR_CASO = 80
// minutos para o queimado chegar ao máximo de fuligem
const TEMPO_DAS_CINZAS = 150
const MAXIMO_DE_CINZAS = 0.55

/**
 * Retângulo das células que algum cenário alcança até o horizonte, com uma
 * célula de folga. null se nada é alcançado.
 */
export function recorteDoFogo(chegada, piorCaso, nx, ny, horizonte) {
  let c0 = nx
  let c1 = -1
  let l0 = ny
  let l1 = -1
  for (let i = 0; i < chegada.length; i++) {
    const alcanca = chegada[i] <= horizonte || (piorCaso && piorCaso[i] <= horizonte)
    if (!alcanca) continue
    const col = i % nx
    const lin = (i - col) / nx
    if (col < c0) c0 = col
    if (col > c1) c1 = col
    if (lin < l0) l0 = lin
    if (lin > l1) l1 = lin
  }
  if (c1 < 0) return null
  c0 = Math.max(0, c0 - 1)
  l0 = Math.max(0, l0 - 1)
  c1 = Math.min(nx - 1, c1 + 1)
  l1 = Math.min(ny - 1, l1 + 1)
  return { c0, l0, largura: c1 - c0 + 1, altura: l1 - l0 + 1 }
}

/** Faixa (3, 6 ou 12 h) de uma hora de chegada, ou null além do horizonte. */
export const faixaDe = (minutos) => (minutos === Infinity ? null : (FAIXAS.find((f) => minutos <= f.horas * 60) ?? null))

const misturar = (a, b, f) => [0, 1, 2].map((k) => Math.round(a[k] + (b[k] - a[k]) * f))

/**
 * Cor do queimado num incêndio que dura dias: da cor das 3 h (brasa) para a
 * das 12 h (âmbar) ao longo da duração, o que queimou antes fica mais escuro.
 * Serve de `faixa` de `corNoInstante`.
 * @param {number} duracaoMin minutos do primeiro ao último instante
 */
export const faixaPorDuracao = (duracaoMin) => (minutos) =>
  minutos === Infinity || !(duracaoMin > 0)
    ? null
    : { cor: misturar(FAIXAS[0].cor, FAIXAS.at(-1).cor, Math.min(1, Math.max(0, minutos / duracaoMin))) }

/**
 * Cor de uma célula no instante t: [r, g, b, a], ou null se ela não aparece.
 *  - à frente do fogo: nada (ou as listras dos cenários adversos, se só ele chega);
 *  - na frente (chegou há menos de LARGURA_DA_FRENTE min): brasa;
 *  - queimada: a cor da faixa, escurecendo para fuligem com o tempo, se
 *    `cinzas` (durante a reprodução); sem `cinzas`, as faixas puras.
 */
export function corNoInstante(
  minutos,
  t,
  {
    cinzas = true,
    piorCaso = Infinity,
    listra = false,
    horizonte = 720,
    // a projeção usa as faixas de 3, 6 e 12 h; a reconstituição de incêndios
    // passados, que dura dias, dá a sua cor e a sua escala de tempo
    faixa: faixaDoTempo = faixaDe,
    larguraDaFrente = LARGURA_DA_FRENTE,
    tempoDasCinzas = TEMPO_DAS_CINZAS,
  } = {},
) {
  if (minutos <= t) {
    const faixa = faixaDoTempo(minutos)
    if (!faixa) return null
    const desde = t - minutos
    if (cinzas && desde < larguraDaFrente && minutos > 0) {
      // da brasa para a cor da faixa ao longo da frente
      return [...misturar(BRASA, faixa.cor, desde / larguraDaFrente), 235]
    }
    const escurecer = cinzas ? Math.min(MAXIMO_DE_CINZAS, (MAXIMO_DE_CINZAS * desde) / tempoDasCinzas) : 0
    return [...misturar(faixa.cor, FULIGEM, escurecer), OPACIDADE]
  }
  if (listra && piorCaso <= horizonte) return [...COR_PIOR_CASO, OPACIDADE_PIOR_CASO]
  return null
}

/**
 * Pinta o recorte no instante t num vetor RGBA (largura x altura x 4).
 * Os cenários adversos aparecem em listras diagonais onde o cenário de referência não chega.
 */
export function pintarInstante(px, chegada, piorCaso, nx, recorte, t, { cinzas = true, horizonte = 720, ...escala } = {}) {
  const { c0, l0, largura, altura } = recorte
  for (let l = 0; l < altura; l++) {
    for (let c = 0; c < largura; c++) {
      const i = (l0 + l) * nx + (c0 + c)
      const p = (l * largura + c) * 4
      const minutosPior = piorCaso ? piorCaso[i] : Infinity
      const listra = (c0 + c + l0 + l) % 6 < 3 && !(chegada[i] <= horizonte)
      const cor = corNoInstante(chegada[i], t, { cinzas, piorCaso: minutosPior, listra, horizonte, ...escala })
      if (cor) {
        px[p] = cor[0]
        px[p + 1] = cor[1]
        px[p + 2] = cor[2]
        px[p + 3] = cor[3]
      } else {
        px[p + 3] = 0
      }
    }
  }
}

/**
 * Células da frente no instante t (chegaram nos últimos LARGURA_DA_FRENTE
 * minutos), no máximo `maximo`, escolhidas em passo fixo para a escolha ser a
 * mesma a cada quadro e as chamas não piscarem de lugar.
 */
export function celulasDaFrente(chegada, nx, recorte, t, maximo = 300, larguraDaFrente = LARGURA_DA_FRENTE) {
  const { c0, l0, largura, altura } = recorte
  const frente = []
  for (let l = 0; l < altura; l++) {
    for (let c = 0; c < largura; c++) {
      const i = (l0 + l) * nx + (c0 + c)
      const m = chegada[i]
      if (m > 0 && m <= t && t - m < larguraDaFrente) frente.push(i)
    }
  }
  if (frente.length <= maximo) return frente
  const passo = frente.length / maximo
  return Array.from({ length: maximo }, (_, k) => frente[Math.floor(k * passo)])
}

/** Forma de uma chama: tremor estável por célula (fase de 0 a 2π). */
export const faseDaChama = (indice) => ((indice * 2654435761) % 1000) / 1000 * 2 * Math.PI
