// O aviso do fogo aberto, em texto corrido, para copiar e mandar por mensagem:
// onde está, quanto avança, o que alcança primeiro e a hora mais cedo. É o
// caminho mais curto entre a tela e quem precisa ser avisado. Função pura, testada.

import { pontoCardeal } from '../clima.js'
import { arredondarPessoas } from '../impacto.js'
import { FAIXAS } from '../mancha.js'
import { FUSO, maisCedo, textoDaChegada } from './ficha.js'

const inteiro = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 })
const MAXIMO_NO_CAMINHO = 5
export const AVISO_DE_SEGURANCA =
  'Não use para posicionar equipe nem rota de fuga: o vento pode virar, e o fogo pode passar dos cenários adversos. Direção, área e horários de chegada não foram validados para uso operacional: leia como alcance possível.'

/** "26/11/2026, às 21h30", no fuso de Boa Vista. */
function diaEHora(ms) {
  const p = new Intl.DateTimeFormat('pt-BR', { timeZone: FUSO, day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    .formatToParts(new Date(ms))
    .reduce((partes, { type, value }) => ({ ...partes, [type]: value }), {})
  return `${p.day}/${p.month}/${p.year}, às ${p.hour}h${p.minute}`
}

/**
 * @param {object} p
 * @param {string} p.titulo o lugar do fogo (ou "E se pegar fogo aqui?")
 * @param {string} [p.detalhe] a linha de baixo do título
 * @param {string} [p.alerta] o alerta da ficha (frente antiga ou ausente), que vai junto na mensagem
 * @param {number} p.inicio instante da projeção, em ms
 * @param {number[]|null} p.areas hectares novos em 3, 6 e 12 h no cenário de referência; null se ele não avança
 * @param {number} p.piorCasoHa hectares novos em 12 h nos cenários adversos
 * @param {object[]} p.itens o que está no caminho, como na aba "No caminho"
 * @param {{provavel: number[], piorCaso: number}|null} [p.pessoas]
 * @param {{ventoKmh: number, ventoDe: number, temperatura?: number, umidadeRelativa?: number}|null} [p.clima] o tempo de agora
 */
export function textoDoAviso({ titulo, detalhe = '', alerta = '', inicio, areas, piorCasoHa, itens, pessoas = null, clima = null }) {
  const linhas = ['PROPAGA · simulação de fogo (experimental: apoio à decisão, não previsão exata)', titulo]
  if (detalhe) linhas.push(detalhe)
  if (alerta) linhas.push(`ATENÇÃO: ${alerta}`)
  linhas.push(`Projeção feita em ${diaEHora(inicio)} (hora de Boa Vista).`, '')

  const avanco = []
  if (areas) {
    const [h3, h6, h12] = FAIXAS.map(({ horas }) => horas)
    avanco.push(`Avanço no cenário de referência: +${inteiro.format(areas[0])} ha em ${h3} h.`)
    avanco.push(`Alcance possível: +${inteiro.format(areas[1])} ha em ${h6} h e +${inteiro.format(areas[2])} ha em ${h12} h.`)
  } else {
    avanco.push('No cenário de referência o fogo não avança a partir daqui.')
  }
  if (piorCasoHa >= 1) avanco.push(`Cenários adversos em 12 h: +${inteiro.format(piorCasoHa)} ha.`)
  linhas.push(avanco.join(' '), '')

  if (itens.length === 0) {
    linhas.push('Nada mapeado no caminho em 12 h. Isso não quer dizer que a área esteja segura.')
  } else {
    linhas.push('No caminho, pela hora mais cedo:')
    const ordenados = [...itens].sort((a, b) => maisCedo(a) - maisCedo(b))
    ordenados.slice(0, MAXIMO_NO_CAMINHO).forEach((item, i) => {
      linhas.push(`${i + 1}. ${item.nome} (${item.tipo}): ${textoDaChegada(item, inicio)}`)
    })
    const resto = ordenados.length - MAXIMO_NO_CAMINHO
    if (resto > 0) linhas.push(`e mais ${resto}.`)
  }
  linhas.push('')

  if (pessoas) {
    const provavel = arredondarPessoas(pessoas.provavel.at(-1))
    const pior = arredondarPessoas(pessoas.piorCaso)
    if (provavel >= 1 || pior >= 1) {
      linhas.push(`Moradores recenseados na área em 12 h (Censo 2022): ${inteiro.format(provavel)} no cenário de referência${pior > provavel ? `; até ${inteiro.format(pior)} nos cenários adversos` : ''}.`)
    }
  }
  if (clima && Number.isFinite(clima.ventoKmh)) {
    const partes = [`Vento de ${inteiro.format(clima.ventoKmh)} km/h do ${pontoCardeal(clima.ventoDe)}`]
    if (Number.isFinite(clima.temperatura)) partes.push(`${inteiro.format(clima.temperatura)} °C`)
    if (Number.isFinite(clima.umidadeRelativa)) partes.push(`umidade do ar de ${inteiro.format(clima.umidadeRelativa)}%`)
    linhas.push(`${partes.join(', ')}.`)
  }
  linhas.push('', AVISO_DE_SEGURANCA)
  return linhas.join('\n')
}
