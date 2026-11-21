// Faixas de tempo da projeção: da mais próxima (mais escura) à mais distante.
export const FAIXAS = [
  { horas: 3, cor: [179, 0, 27] },
  { horas: 6, cor: [232, 89, 12] },
  { horas: 12, cor: [255, 194, 51] },
]

// Área que só o pior caso alcança: listras na cor da faixa de 12 h
export const COR_PIOR_CASO = [255, 194, 51]

const OPACIDADE = 150 // de 0 a 255
const OPACIDADE_PIOR_CASO = 120

/**
 * Pinta a grade de hora de chegada num canvas, uma cor por faixa de tempo,
 * e devolve a imagem como URL de dados. Se vier o envelope do pior caso, o
 * que só ele alcança até o horizonte aparece listrado por baixo.
 */
export function pintarMancha(chegada, nx, ny, piorCaso = null) {
  const canvas = document.createElement('canvas')
  canvas.width = nx
  canvas.height = ny
  const ctx = canvas.getContext('2d')
  const imagem = ctx.createImageData(nx, ny)
  const px = imagem.data
  const horizonte = FAIXAS.at(-1).horas * 60

  for (let i = 0; i < chegada.length; i++) {
    const p = i * 4
    const minutos = chegada[i]
    const faixa = minutos === Infinity ? null : FAIXAS.find((f) => minutos <= f.horas * 60)
    if (faixa) {
      px[p] = faixa.cor[0]
      px[p + 1] = faixa.cor[1]
      px[p + 2] = faixa.cor[2]
      px[p + 3] = OPACIDADE
      continue
    }
    if (!piorCaso || !(piorCaso[i] <= horizonte)) continue
    const col = i % nx
    const lin = (i - col) / nx
    if ((col + lin) % 6 >= 3) continue // listras diagonais
    px[p] = COR_PIOR_CASO[0]
    px[p + 1] = COR_PIOR_CASO[1]
    px[p + 2] = COR_PIOR_CASO[2]
    px[p + 3] = OPACIDADE_PIOR_CASO
  }

  ctx.putImageData(imagem, 0, 0)
  return canvas.toDataURL('image/png')
}
