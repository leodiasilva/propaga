// Margens do enquadramento do mapa. No celular a folha da ficha come boa parte
// da tela, e margens que somam mais que o mapa fazem o MapLibre recusar o
// enquadramento ("Map cannot fit within canvas") e deixar o fogo fora do centro.

/** Quanto do mapa, no máximo, as margens de cada eixo podem ocupar juntas. */
export const FRACAO_MAXIMA_DE_MARGEM = 0.5

/**
 * Reduz as margens, na mesma proporção, para que sobre área de mapa em cada eixo.
 * @param {{width: number, height: number}} tamanho área do mapa em pixels
 * @param {{top: number, bottom: number, left: number, right: number}} margens as desejadas
 * @returns {{top: number, bottom: number, left: number, right: number}}
 */
export function ajustarMargens({ width, height }, margens) {
  const eixo = (a, b, total) => {
    const limite = FRACAO_MAXIMA_DE_MARGEM * total
    const soma = a + b
    const fator = soma > limite && soma > 0 ? limite / soma : 1
    return [Math.floor(a * fator), Math.floor(b * fator)]
  }
  const [top, bottom] = eixo(margens.top, margens.bottom, height)
  const [left, right] = eixo(margens.left, margens.right, width)
  return { top, bottom, left, right }
}

/** Margens ajustadas ao tamanho atual do mapa. */
export function margensDoMapa(mapa, margens) {
  const { clientWidth: width, clientHeight: height } = mapa.getContainer()
  return ajustarMargens({ width, height }, margens)
}
