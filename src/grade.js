import { CLASSE } from './motor/parametros.js'

const M_POR_GRAU_LAT = 110574
const M_POR_GRAU_LON_EQUADOR = 111320

/**
 * Monta uma grade quadrada em torno de um ponto de ignição.
 *
 * A grade é deslocada a favor do vento, para sobrar mais espaço na direção
 * em que a cabeça do fogo corre. Enquanto os dados do MapBiomas não entram,
 * o combustível é uniforme.
 *
 * @param {{lon: number, lat: number}} ponto
 * @param {{ventoDe: number}} clima
 * @param {{n?: number, celula?: number, classe?: number, deslocamento?: number}} [opcoes]
 */
export function gradeEmTornoDe(ponto, clima, opcoes = {}) {
  const { n = 801, celula = 120, classe = CLASSE.LAVRADO, deslocamento = 0.3 } = opcoes
  const extensao = n * celula // metros

  // direção para onde a cabeça vai
  const azimute = (((clima.ventoDe ?? 0) + 180) * Math.PI) / 180
  const lesteM = Math.sin(azimute) * deslocamento * extensao
  const norteM = Math.cos(azimute) * deslocamento * extensao

  const meio = (n - 1) / 2
  const col = Math.round(meio - lesteM / celula)
  const lin = Math.round(meio + norteM / celula) // a linha 0 é o norte

  const grausLat = celula / M_POR_GRAU_LAT
  const grausLon = celula / (M_POR_GRAU_LON_EQUADOR * Math.cos((ponto.lat * Math.PI) / 180))

  // bordas externas da grade; o ponto fica no centro da célula de ignição
  const oeste = ponto.lon - (col + 0.5) * grausLon
  const norte = ponto.lat + (lin + 0.5) * grausLat
  const leste = oeste + n * grausLon
  const sul = norte - n * grausLat

  return {
    grade: { nx: n, ny: n, celula, classes: new Uint8Array(n * n).fill(classe) },
    ignicao: { col, lin },
    // cantos na ordem que o MapLibre espera: NO, NE, SE, SO
    cantos: [
      [oeste, norte],
      [leste, norte],
      [leste, sul],
      [oeste, sul],
    ],
  }
}
