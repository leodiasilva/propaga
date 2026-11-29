// Textos fixos da tela que dependem de uma data ou de um ajuste: ficam aqui, num
// lugar só, para não serem repetidos à mão em vários arquivos.

const numero = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 })

/**
 * Aviso de El Niño. É texto fixo, com a fonte e a data do boletim, para
 * ninguém ler como dado ao vivo. Não diz que a floresta primária não queima.
 */
const EL_NINO =
  'neste período há El Niño forte a muito forte (boletim da NOAA de 12/11/2026): em anos assim a floresta fechada também queima ' +
  'e o fogo pode não apagar à noite. Olhe também os cenários adversos: o fogo pode chegar antes da hora do cenário de referência, e até antes da hora mais cedo mostrada.'

export const textoElNino = () => `N${EL_NINO.slice(1)}`

/** O mesmo aviso em uma linha, com a fonte e a data; o texto inteiro fica no detalhe da aba Confiança. */
export const textoElNinoCurto = () => 'El Niño forte (NOAA, 12/11/2026): a floresta fechada também queima. Olhe também os cenários adversos.'

/** O mesmo aviso, logo depois de uma frase que diz que a mata segura o fogo: abre com "Mas". */
export const textoElNinoComContraponto = () => `Mas ${EL_NINO}`

/** A frase da aba Confiança sobre o enfraquecimento do fogo, lida dos ajustes do motor (sem meia-vida, não escreve nada). */
export function textoMeiaVida(horas) {
  if (!(horas > 0)) return ''
  return (
    'A projeção de referência descreve o fogo típico, que inclui noite e combate: ' +
    `a velocidade cai à metade a cada ${numero.format(horas)} h. Os cenários adversos não têm esse enfraquecimento.`
  )
}

const quantosDias = (dias) => (dias >= 30 ? '30 dias ou mais' : `${dias} ${dias === 1 ? 'dia' : 'dias'}`)

/**
 * A nota da mata na aba Projeção. Mata úmida não é "a mata não queima": é o que o
 * cenário de referência supõe, e em El Niño forte o aviso vem logo depois, com "Mas".
 * @param {{dias: number, seca: boolean}} p `seca`: a mata está seca o bastante para queimar
 */
export const htmlNotaDaMata = (p) => juntar(partesDaNotaDaMata(p))

/**
 * A mesma nota em duas partes: o que fica à vista e o que vai para "Entenda esta projeção".
 * Com a mata tratada como úmida, o contraponto do El Niño fica à vista, porque o de referência
 * parado é a direção do erro perigoso; com a mata seca, o aviso geral desce para o detalhe.
 * @returns {{essencial: string, detalhe: string}}
 */
export function partesDaNotaDaMata({ dias, seca, fonte = null }) {
  // de onde veio o número: o INPE nos focos perto do ponto, ou a chuva do Open-Meteo
  const deOnde = fonte ? ` (${fonte})` : ''
  if (seca) {
    return {
      essencial: `<p>Mata: ${quantosDias(dias)} sem chuva aqui${deOnde}, seca o bastante para queimar.</p>`,
      detalhe: `<p class="nota">${textoElNino()}</p>`,
    }
  }
  return {
    essencial:
      `<p>Mata: ${quantosDias(dias)} sem chuva aqui${deOnde}. O cenário de referência a trata como úmida o bastante para segurar o fogo.</p>` +
      `<p class="nota">${textoElNinoComContraponto()}</p>`,
    detalhe: '',
  }
}

/** Sem dado de chuva a ficha não sabe: não afirma que a mata está úmida e manda olhar os cenários adversos. */
export const htmlNotaSemChuva = () => juntar(partesDaNotaSemChuva())

/** @returns {{essencial: string, detalhe: string}} */
export const partesDaNotaSemChuva = () => ({
  essencial:
    '<p class="alerta">Sem acesso à chuva recente: não dá para saber se a mata está seca. O cenário de referência a trata como úmida, ' +
    'e isso pode subestimar o fogo em ano de El Niño forte. Olhe os cenários adversos.</p>',
  detalhe: `<p class="nota">${textoElNino()}</p>`,
})

const juntar = ({ essencial, detalhe }) => essencial + detalhe

/** "Choveu há 2 dias aqui": o fato medido, lido dos dias sem chuva; `null` é sem dado de chuva. */
export function textoDaChuva(dias) {
  if (dias == null) return 'Sem dado de chuva recente'
  if (dias >= 30) return 'Não chove há 30 dias ou mais aqui'
  if (dias < 1) return 'Choveu nas últimas 24 h aqui'
  return `Choveu há ${dias} ${dias === 1 ? 'dia' : 'dias'} aqui`
}

/**
 * A mata úmida mantém o fogo parado no cenário de referência. É o que o cenário supõe,
 * e não que a mata não queima: a frase diz o fato medido e a incerteza.
 */
export const textoMataSegura = (dias) =>
  dias == null
    ? `${textoDaChuva(null)}: o cenário de referência mantém o fogo parado aqui.`
    : `${textoDaChuva(dias)}; com a mata ainda úmida, o cenário de referência mantém o fogo parado aqui.`

/** A incerteza que acompanha o de referência parado: a mata pode estar mais seca do que a chuva indica. */
export const textoSeAMataEstiverSeca = (dias) =>
  dias == null
    ? 'Se a mata estiver seca, o fogo entra nela.'
    : 'Se a mata estiver mais seca do que a chuva recente indica, o fogo entra nela.'

/** O lembrete, o mesmo do aviso de El Niño que a tela já mostra mais abaixo. Descreve; não manda planejar. */
export const orientacaoElNino = () => 'Em ano de El Niño forte, olhe também os cenários adversos: o fogo pode chegar antes da hora do cenário de referência (aviso abaixo).'
