// Faixas de tempo da projeção: da mais próxima (mais escura) à mais distante.
export const FAIXAS = [
  { horas: 3, cor: [179, 0, 27] },
  { horas: 6, cor: [232, 89, 12] },
  { horas: 12, cor: [255, 194, 51] },
]

const OPACIDADE = 150 // de 0 a 255

/**
 * Pinta a grade de hora de chegada num canvas, uma cor por faixa de tempo,
 * e devolve a imagem como URL de dados.
 */
export function pintarMancha(chegada, nx, ny) {
  const canvas = document.createElement('canvas')
  canvas.width = nx
  canvas.height = ny
  const ctx = canvas.getContext('2d')
  const imagem = ctx.createImageData(nx, ny)
  const px = imagem.data

  for (let i = 0; i < chegada.length; i++) {
    const minutos = chegada[i]
    if (minutos === Infinity) continue
    const faixa = FAIXAS.find((f) => minutos <= f.horas * 60)
    if (!faixa) continue
    const p = i * 4
    px[p] = faixa.cor[0]
    px[p + 1] = faixa.cor[1]
    px[p + 2] = faixa.cor[2]
    px[p + 3] = OPACIDADE
  }

  ctx.putImageData(imagem, 0, 0)
  return canvas.toDataURL('image/png')
}
