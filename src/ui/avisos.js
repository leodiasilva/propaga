// Textos fixos da tela que dependem de uma data ou de um ajuste: ficam aqui, num
// lugar só, para não serem repetidos à mão em vários arquivos.

const numero = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 })

/**
 * Aviso de El Niño. É texto fixo, com a fonte e a data do boletim, para
 * ninguém ler como dado ao vivo. Não diz que a floresta primária não queima.
 */
export const textoElNino = () =>
  'Neste período há El Niño forte a muito forte (boletim da NOAA de 12/11/2026): em anos assim a floresta fechada também queima ' +
  'e o fogo pode não apagar à noite. Olhe o pior caso e planeje pela hora mais cedo.'

/** A frase da aba Confiança sobre o enfraquecimento do fogo, lida dos ajustes do motor (sem meia-vida, não escreve nada). */
export function textoMeiaVida(horas) {
  if (!(horas > 0)) return ''
  return (
    'A projeção provável descreve o fogo típico, que inclui noite e combate: ' +
    `a velocidade cai à metade a cada ${numero.format(horas)} h. O pior caso não tem esse enfraquecimento.`
  )
}
