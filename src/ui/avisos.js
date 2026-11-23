// Textos fixos da tela que dependem de uma data ou de um ajuste: ficam aqui, num
// lugar só, para não serem repetidos à mão em vários arquivos.

const numero = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 })

/**
 * Aviso de El Niño. É texto fixo, com a fonte e a data do boletim, para
 * ninguém ler como dado ao vivo. Não diz que a floresta primária não queima.
 */
const EL_NINO =
  'neste período há El Niño forte a muito forte (boletim da NOAA de 12/11/2026): em anos assim a floresta fechada também queima ' +
  'e o fogo pode não apagar à noite. Olhe o pior caso e planeje pela hora mais cedo.'

export const textoElNino = () => `N${EL_NINO.slice(1)}`

/** O mesmo aviso, logo depois de uma frase que diz que a mata segura o fogo: abre com "Mas". */
export const textoElNinoComContraponto = () => `Mas ${EL_NINO}`

/** A frase da aba Confiança sobre o enfraquecimento do fogo, lida dos ajustes do motor (sem meia-vida, não escreve nada). */
export function textoMeiaVida(horas) {
  if (!(horas > 0)) return ''
  return (
    'A projeção provável descreve o fogo típico, que inclui noite e combate: ' +
    `a velocidade cai à metade a cada ${numero.format(horas)} h. O pior caso não tem esse enfraquecimento.`
  )
}

const quantosDias = (dias) => (dias >= 30 ? '30 dias ou mais' : `${dias} ${dias === 1 ? 'dia' : 'dias'}`)

/**
 * A nota da mata na aba Projeção. Mata úmida não é "a mata não queima": é o que o
 * cenário provável supõe, e em El Niño forte o aviso vem logo depois, com "Mas".
 * @param {{dias: number, seca: boolean}} p `seca`: a mata está seca o bastante para queimar
 */
export function htmlNotaDaMata({ dias, seca }) {
  if (seca) return `<p>Mata: ${quantosDias(dias)} sem chuva aqui, seca o bastante para queimar.</p><p class="nota">${textoElNino()}</p>`
  return (
    `<p>Mata: ${quantosDias(dias)} sem chuva aqui. O cenário provável a trata como úmida o bastante para segurar o fogo.</p>` +
    `<p class="nota">${textoElNinoComContraponto()}</p>`
  )
}

/** Sem dado de chuva a ficha não sabe: não afirma que a mata está úmida e manda olhar o pior caso. */
export const htmlNotaSemChuva = () =>
  '<p class="alerta">Sem acesso à chuva recente: não dá para saber se a mata está seca. O cenário provável a trata como úmida, ' +
  'e isso pode subestimar o fogo em ano de El Niño forte. Olhe o pior caso.</p>' +
  `<p class="nota">${textoElNino()}</p>`

/** O motivo, na ficha, de o cenário provável não propagar o fogo a partir de uma origem em mata. */
export const textoMataSegura = (semChuva) =>
  semChuva
    ? 'Sem dado de chuva, não sabemos se a mata está seca. O cenário provável a trata como úmida e o fogo não anda.'
    : 'A mata está úmida o bastante para segurar o fogo no cenário provável.'
