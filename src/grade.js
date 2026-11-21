const M_POR_GRAU_LAT = 110574
const M_POR_GRAU_LON_EQUADOR = 111320

/**
 * Escolhe a janela da grade de combustível que será simulada em torno de um
 * ponto de ignição.
 *
 * A janela é alinhada às células da grade de combustível (descrita em `meta`)
 * e deslocada a favor do vento, para sobrar mais espaço na direção em que a
 * cabeça do fogo corre.
 *
 * @param {{lon: number, lat: number}} ponto
 * @param {{ventoDe: number}} clima
 * @param {{oeste: number, norte: number, celulaGraus: number}} meta
 * @param {{n?: number, deslocamento?: number}} [opcoes]
 */
export function janelaEmTornoDe(ponto, clima, meta, opcoes = {}) {
  const { n = 801, deslocamento = 0.3 } = opcoes
  const g = meta.celulaGraus

  // direção para onde a cabeça vai
  const azimute = (((clima.ventoDe ?? 0) + 180) * Math.PI) / 180
  const meio = (n - 1) / 2
  const col = Math.round(meio - Math.sin(azimute) * deslocamento * n)
  const lin = Math.round(meio + Math.cos(azimute) * deslocamento * n) // a linha 0 é o norte

  // célula da grade de combustível onde o ponto cai
  const colGlobal = Math.floor((ponto.lon - meta.oeste) / g)
  const linGlobal = Math.floor((meta.norte - ponto.lat) / g)
  const col0 = colGlobal - col
  const lin0 = linGlobal - lin

  const oeste = meta.oeste + col0 * g
  const norte = meta.norte - lin0 * g
  const leste = oeste + n * g
  const sul = norte - n * g

  // lado da célula em metros: média entre o sentido norte-sul e o leste-oeste
  const metrosLon = M_POR_GRAU_LON_EQUADOR * Math.cos((ponto.lat * Math.PI) / 180) * g
  const celula = (M_POR_GRAU_LAT * g + metrosLon) / 2

  return {
    col0,
    lin0,
    n,
    celula,
    // canto noroeste e tamanho da célula em graus, para localizar polígonos
    oeste,
    norte,
    celulaGraus: g,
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
