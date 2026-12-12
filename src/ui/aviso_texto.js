// O aviso do fogo aberto, em texto corrido, para copiar e mandar por mensagem.
// Quem recebe pode nunca ter visto o Propaga: o texto começa por onde está o
// fogo, o que ele pode alcançar e quando; depois diz quanto ele pode crescer.
// Frases curtas, termos explicados na primeira vez e a incerteza em cada parte
// (docs/produto/linguagem-simples.md). Função pura, testada.

import { pontoCardeal } from '../clima.js'
import { arredondarPessoas } from '../impacto.js'
import { FAIXAS } from '../mancha.js'
import { FUSO, duracao, horaDoRelogio, maisCedo } from './ficha.js'

const inteiro = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 })
const MAXIMO_NO_CAMINHO = 5
const MINUTOS_DE_PROJECAO = 180
export const AVISO_DE_SEGURANCA =
  'Não use para posicionar equipe nem rota de fuga: o vento pode virar, e o fogo pode passar dos cenários adversos. Direção, área e horários de chegada não foram validados para uso operacional: leia como alcance possível.'

/** Os dois termos do projeto, explicados uma vez em cada aviso, onde aparecem primeiro. */
const REFERENCIA = 'a previsão do tempo como está'
const ADVERSOS = 'vento diferente do previsto, ar mais seco ou fogo mais rápido'
export const O_QUE_SAO_OS_CENARIOS = `O cenário de referência usa ${REFERENCIA}. Os cenários adversos supõem ${ADVERSOS}.`

const partesDaData = (ms, opcoes) =>
  new Intl.DateTimeFormat('pt-BR', { timeZone: FUSO, hourCycle: 'h23', ...opcoes })
    .formatToParts(new Date(ms))
    .reduce((partes, { type, value }) => ({ ...partes, [type]: value }), {})

/** "26/11/2026, às 21h30", no fuso de Boa Vista. */
function diaEHora(ms) {
  const p = partesDaData(ms, { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
  return `${p.day}/${p.month}/${p.year}, às ${p.hour}h${p.minute}`
}

/** "27/11", no fuso de Boa Vista. */
function diaDoMes(ms) {
  const p = partesDaData(ms, { day: '2-digit', month: '2-digit' })
  return `${p.day}/${p.month}`
}

/** A hora do relógio da chegada; com o dia, quando ela cai em outro dia que o da simulação. */
function horaDaChegada(inicio, minutos) {
  const dia = diaDoMes(inicio + minutos * 60000)
  return `${horaDoRelogio(inicio, minutos)}${dia === diaDoMes(inicio) ? '' : ` de ${dia}`}`
}

/**
 * A chegada a um item, para quem lê fora do site: a hora do relógio de Boa
 * Vista (com o dia, se já for outro), e não o tempo contado desde a simulação.
 * Com janela, "pode chegar entre…": a hora mais cedo é a dos cenários adversos
 * e a mais tarde, a do cenário de referência.
 */
export function chegadaNoAviso(item, inicio) {
  const referencia = item.soNoPiorCaso ? null : item.minutos
  const adversos = item.minutosLivre ?? item.minutos
  if (referencia !== null && !(referencia > 0)) return 'já está na área do fogo'
  if (referencia === null) return `pode chegar a partir de ${horaDaChegada(inicio, adversos)}, só nos cenários adversos`
  if (duracao(adversos) === duracao(referencia)) return `pode chegar por volta de ${horaDaChegada(inicio, referencia)}`
  return `pode chegar entre ${horaDoRelogio(inicio, adversos)} e ${horaDaChegada(inicio, referencia)}`
}

/** O item sai com duas horas ("pode chegar entre…"): a dos cenários adversos e a do cenário de referência. */
const temJanela = (item) => !item.soNoPiorCaso && item.minutos > 0 && duracao(item.minutosLivre ?? item.minutos) !== duracao(item.minutos)
const maisTarde = (item) => Math.max(item.minutos ?? 0, item.minutosLivre ?? 0)

/**
 * @param {object} p
 * @param {string} p.titulo o lugar do fogo (ou "E se pegar fogo aqui?")
 * @param {string} [p.detalhe] a linha de baixo do título
 * @param {string} [p.alerta] o alerta da ficha (frente antiga ou ausente), que vai junto na mensagem
 * @param {number} p.inicio instante da simulação, em ms
 * @param {number[]|null} p.areas hectares novos em 3, 6 e 12 h no cenário de referência; null se ele não avança
 * @param {number} p.piorCasoHa hectares novos em 12 h nos cenários adversos
 * @param {object[]} p.itens o que está no caminho, como na aba "No caminho"
 * @param {{provavel: number[], piorCaso: number}|null} [p.pessoas]
 * @param {{ventoKmh: number, ventoDe: number, temperatura?: number, umidadeRelativa?: number}|null} [p.clima] o tempo de agora
 */
export function textoDoAviso({ titulo, detalhe = '', alerta = '', inicio, areas, piorCasoHa, itens, pessoas = null, clima = null }) {
  // a segunda linha é sempre o lugar do fogo: o serviço de envio monta o assunto do e-mail com ela
  const linhas = ['PROPAGA · simulação de fogo em Roraima. É experimental: ajuda a decidir, não é previsão exata.', titulo]
  if (detalhe) linhas.push(detalhe)
  if (alerta) linhas.push(`ATENÇÃO: ${alerta}`)
  linhas.push(`Simulação feita em ${diaEHora(inicio)} (hora de Boa Vista).`, '')

  // 1. o que o fogo pode alcançar, e quando
  let cenariosExplicados = false
  if (itens.length === 0) {
    linhas.push('Nada mapeado no caminho do fogo em 12 horas. Isso não quer dizer que a área esteja segura.')
  } else {
    linhas.push('O que o fogo pode alcançar primeiro:')
    const ordenados = [...itens].sort((a, b) => maisCedo(a) - maisCedo(b))
    const listados = ordenados.slice(0, MAXIMO_NO_CAMINHO)
    listados.forEach((item, i) => {
      linhas.push(`${i + 1}. ${item.nome} (${item.tipo}): ${chegadaNoAviso(item, inicio)}`)
    })
    const resto = ordenados.length - MAXIMO_NO_CAMINHO
    if (resto > 0) linhas.push(`e mais ${resto}.`)
    const notas = []
    if (listados.some(temJanela)) {
      notas.push(`A hora mais cedo é a dos cenários adversos (${ADVERSOS}). A mais tarde é a do cenário de referência (${REFERENCIA}).`)
      cenariosExplicados = true
    } else if (listados.some((item) => item.soNoPiorCaso)) {
      // sem janela na lista não há "hora mais tarde" para explicar: os dois termos vão ditos por extenso
      notas.push(O_QUE_SAO_OS_CENARIOS)
      cenariosExplicados = true
    }
    if (listados.some((item) => maisTarde(item) > 0)) notas.push('O fogo pode chegar antes.')
    if (listados.some((item) => maisTarde(item) > MINUTOS_DE_PROJECAO)) {
      notas.push(`Depois de ${horaDaChegada(inicio, MINUTOS_DE_PROJECAO)}, que são 3 horas de simulação, as chegadas são alcance possível, não projeção.`)
    }
    if (notas.length > 0) linhas.push(notas.join(' '))
  }
  linhas.push('')

  // 2. quanto o fogo pode crescer: só a faixa de 3 horas é projeção
  const hectare = '1 ha, ou hectare, é um quadrado de 100 m de lado'
  if (areas) {
    linhas.push(`Quanto o fogo pode crescer no cenário de referência (${hectare}):`)
    const [h3, h6, h12] = FAIXAS.map(({ horas }) => horas)
    linhas.push(`Em ${h3} horas, mais ${inteiro.format(areas[0])} ha (projeção).`)
    linhas.push(`Em ${h6} horas, mais ${inteiro.format(areas[1])} ha, e em ${h12} horas, mais ${inteiro.format(areas[2])} ha (alcance possível, não projeção).`)
  } else {
    // a frase leva o cenário junto: lida sozinha, não pode parecer que o fogo está parado
    linhas.push(`Quanto o fogo pode crescer${piorCasoHa >= 1 ? ` (${hectare})` : ''}:`)
    linhas.push('No cenário de referência, o fogo não avança a partir deste ponto.')
  }
  if (piorCasoHa >= 1) linhas.push(`Nos cenários adversos, mais ${inteiro.format(piorCasoHa)} ha em 12 horas.`)
  if (!cenariosExplicados) linhas.push(O_QUE_SAO_OS_CENARIOS)
  linhas.push('')

  // 3. quem mora na área e o tempo na hora da simulação
  const contexto = []
  if (pessoas) {
    const provavel = arredondarPessoas(pessoas.provavel.at(-1))
    const pior = arredondarPessoas(pessoas.piorCaso)
    if (provavel >= 1 || pior >= 1) {
      contexto.push(
        `Moradores na área que o fogo pode alcançar em 12 horas: ${inteiro.format(provavel)} no cenário de referência${pior > provavel ? `; até ${inteiro.format(pior)} nos cenários adversos` : ''}. São moradores contados no Censo 2022 (IBGE), não pessoas atingidas.`,
      )
    }
  }
  if (clima && Number.isFinite(clima.ventoKmh)) {
    const partes = [`vento de ${inteiro.format(clima.ventoKmh)} km/h vindo do ${pontoCardeal(clima.ventoDe)}`]
    if (Number.isFinite(clima.temperatura)) partes.push(`${inteiro.format(clima.temperatura)} °C`)
    if (Number.isFinite(clima.umidadeRelativa)) partes.push(`umidade do ar de ${inteiro.format(clima.umidadeRelativa)}%`)
    contexto.push(`Tempo na hora da simulação: ${partes.join(', ')}.`)
  }
  if (contexto.length > 0) linhas.push(...contexto, '')
  linhas.push(AVISO_DE_SEGURANCA)
  return linhas.join('\n')
}
