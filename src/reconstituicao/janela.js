// Janela da grade de combustível que cobre um incêndio passado: centrada no
// evento (o fogo já aconteceu, então não há "a favor do vento" a considerar),
// com a folga de algumas células em volta.

import { poligonosDe } from '../rasterizar.js'

const M_POR_GRAU_LAT = 110574
const M_POR_GRAU_LON_EQUADOR = 111320

/**
 * @param {{geometria: object|null}[]} observacoes
 * @param {{oeste: number, norte: number, celulaGraus: number, colunas: number, linhas: number}} meta
 * @param {{minimo?: number, maximo?: number, margem?: number}} [opcoes] lados em células
 * @returns {{janela: object|null, motivo: string|null}} sem janela, o motivo em português
 */
export function escolherJanela(observacoes, meta, { minimo = 201, maximo = 801, margem = 20 } = {}) {
  let xMin = Infinity
  let xMax = -Infinity
  let yMin = Infinity
  let yMax = -Infinity
  for (const o of observacoes) {
    for (const aneis of poligonosDe(o.geometria)) {
      for (const [x, y] of aneis[0] ?? []) {
        if (x < xMin) xMin = x
        if (x > xMax) xMax = x
        if (y < yMin) yMin = y
        if (y > yMax) yMax = y
      }
    }
  }
  if (!Number.isFinite(xMin)) return { janela: null, motivo: 'Evento sem geometria' }

  const g = meta.celulaGraus
  let n = Math.ceil(Math.max((xMax - xMin) / g, (yMax - yMin) / g)) + 2 * margem
  n = Math.max(minimo, n)
  if (n % 2 === 0) n++
  if (n > maximo) return { janela: null, motivo: `Evento grande demais para a janela (${n} células de lado; o máximo é ${maximo})` }

  const lon = (xMin + xMax) / 2
  const lat = (yMin + yMax) / 2
  const meio = (n - 1) / 2
  const col0 = Math.floor((lon - meta.oeste) / g) - meio
  const lin0 = Math.floor((meta.norte - lat) / g) - meio
  if (col0 < 0 || lin0 < 0 || col0 + n > meta.colunas || lin0 + n > meta.linhas) {
    return { janela: null, motivo: 'Evento fora da grade de combustível' }
  }

  const oeste = meta.oeste + col0 * g
  const norte = meta.norte - lin0 * g
  const leste = oeste + n * g
  const sul = norte - n * g
  const metrosLon = M_POR_GRAU_LON_EQUADOR * Math.cos((lat * Math.PI) / 180) * g
  return {
    motivo: null,
    janela: {
      col0,
      lin0,
      n,
      celula: (M_POR_GRAU_LAT * g + metrosLon) / 2,
      oeste,
      norte,
      celulaGraus: g,
      centro: { lon, lat },
      // cantos na ordem que o MapLibre espera: NO, NE, SE, SO
      cantos: [
        [oeste, norte],
        [leste, norte],
        [leste, sul],
        [oeste, sul],
      ],
    },
  }
}
