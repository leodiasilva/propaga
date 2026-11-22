// Textos da ficha do fogo: o destaque (o primeiro no caminho), as faixas da
// projeção e a lista do que o fogo alcança. Funções puras que devolvem HTML,
// testadas no Vitest; a tela só as coloca no lugar.

import { arredondarPessoas, carbonoDoLavrado } from '../impacto.js'
import { FAIXAS } from '../mancha.js'

export const FUSO = 'America/Boa_Vista'
const inteiro = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 })

/** Os nomes vêm de cadastros públicos; escapados antes de entrar no HTML. */
export const escapar = (texto) =>
  String(texto ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])

/** "agora", "40 min", "3 h" ou "3 h 40", arredondado a 10 minutos. */
export function duracao(minutos) {
  if (!(minutos > 0)) return 'agora'
  const m = Math.max(10, Math.round(minutos / 10) * 10)
  if (m < 60) return `${m} min`
  const h = Math.floor(m / 60)
  const resto = m % 60
  return resto ? `${h} h ${resto}` : `${h} h`
}

/** Hora do relógio de Boa Vista, "17h40", `minutos` depois de `inicio` (ms). */
export function horaDoRelogio(inicio, minutos = 0) {
  const partes = new Intl.DateTimeFormat('pt-BR', { timeZone: FUSO, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    .formatToParts(new Date(inicio + minutos * 60000))
    .reduce((p, { type, value }) => ({ ...p, [type]: value }), {})
  return `${partes.hour}h${partes.minute}`
}

/** O primeiro item que o cenário provável alcança (a lista já vem em ordem de chegada). */
export const primeiroNoCaminho = (itens) => itens.find((item) => !item.soNoPiorCaso && item.minutos > 0) ?? null

/** O que já está na área do fogo no começo, no cenário provável. */
const jaNaArea = (itens) => itens.find((item) => !item.soNoPiorCaso && !(item.minutos > 0)) ?? null

/**
 * Destaque do topo da ficha, nesta ordem: o que já está na área do fogo; o
 * primeiro que o cenário provável alcança e quando; se o provável não alcança
 * nada, o primeiro do pior caso, dito como tal; sem nada mapeado, a área que
 * o fogo toma em 12 h.
 */
export function htmlDestaque({ itens, inicio, areaHa12, piorCasoHa, semPropagacao }) {
  if (semPropagacao) {
    return `<p class="destaque-rotulo">O fogo não se espalha aqui</p><p class="destaque-nome">${escapar(semPropagacao)}</p>${
      piorCasoHa >= 1
        ? `<p class="destaque-pior">No pior caso, que supõe a mata mais seca do que a estimada, até ${inteiro.format(piorCasoHa)} ha em 12 h.</p>`
        : ''
    }`
  }
  const nome = (item) => `<p class="destaque-nome">${escapar(item.nome)}</p><p class="destaque-tipo">${escapar(item.tipo)}</p>`
  const ja = jaNaArea(itens)
  if (ja) return `<p class="destaque-rotulo">Já na área do fogo</p>${nome(ja)}`
  const primeiro = primeiroNoCaminho(itens)
  if (primeiro) {
    return `<p class="destaque-rotulo">Primeiro no caminho</p>${nome(primeiro)}
    <p class="destaque-numero"><span class="numero">${duracao(primeiro.minutos)}</span>
      <span class="relogio">às ${horaDoRelogio(inicio, primeiro.minutos)}</span></p>`
  }
  const noPior = itens.find((item) => item.soNoPiorCaso)
  if (noPior) {
    return `<p class="destaque-rotulo">Só no pior caso</p>${nome(noPior)}
    <p class="destaque-numero"><span class="numero">${duracao(noPior.minutos)}</span>
      <span class="relogio">no pior caso</span></p>`
  }
  return `<p class="destaque-rotulo">Nada mapeado no caminho em 12 h</p>
      <p class="destaque-numero"><span class="numero">+${inteiro.format(areaHa12)}</span> ha em 12 h</p>`
}

/** Área nova em 3, 6 e 12 h, e o pior caso. `areas` em hectares, na ordem de FAIXAS. */
export function htmlFaixas(areas, piorCasoHa, { soPiorCaso = false } = {}) {
  const linhas = (soPiorCaso ? [] : FAIXAS).map(
    ({ horas, cor }, i) => `<li><span class="amostra" style="background: rgb(${cor.join(',')})"></span>
      <span class="faixa-quando">em ${horas} h</span><span class="numero">+${inteiro.format(areas[i])}</span><span class="unidade">ha</span></li>`,
  ).join('')
  const pior =
    piorCasoHa >= 1
      ? `<li class="pior"><span class="amostra listrada"></span><span class="faixa-quando">pior caso, 12 h</span><span class="numero">+${inteiro.format(piorCasoHa)}</span><span class="unidade">ha</span></li>`
      : ''
  return `<ul class="faixas">${linhas}${pior}</ul>`
}

/** "Cerca de N pessoas…", pela Grade Estatística do Censo 2022. */
export function htmlPopulacao(pessoas) {
  if (!pessoas) return ''
  const porFaixa = FAIXAS.map(({ horas }, i) => ({ horas, n: arredondarPessoas(pessoas.provavel[i]) }))
  const em12 = porFaixa.at(-1).n
  const amais = arredondarPessoas(pessoas.piorCaso - pessoas.provavel.at(-1))
  if (em12 < 1 && amais < 1) return '<p class="nota">Nenhuma pessoa recenseada na área (Censo 2022).</p>'
  const faixas = porFaixa.map(({ horas, n }) => `${inteiro.format(n)} em ${horas} h`).join(', ')
  const pior = amais >= 1 ? ` No pior caso, cerca de ${inteiro.format(amais)} a mais.` : ''
  return `<p class="pessoas"><span class="numero">${inteiro.format(em12)}</span> pessoas na área em 12 h
    <span class="nota">(${faixas}).${pior} Censo 2022, IBGE.</span></p>`
}

/**
 * Lista do que o fogo alcança, em ordem de chegada. Cada item leva a hora de
 * chegada em `data-minutos`, para acender durante a reprodução.
 */
export function htmlCaminho({ itens, vegetacao, pessoas }, inicio) {
  const lista = itens.length
    ? `<ol class="caminho">${itens
        .map((item) => {
          const area = item.areaHa ? `, ${inteiro.format(item.areaHa)} ha atingidos` : ''
          const chegada = item.soNoPiorCaso
            ? `só no pior caso, em ${duracao(item.minutos)}`
            : item.minutos > 0
              ? `em ${duracao(item.minutos)}, às ${horaDoRelogio(inicio, item.minutos)}`
              : 'já na área do fogo'
          return `<li data-minutos="${item.soNoPiorCaso ? '' : item.minutos}"${item.soNoPiorCaso ? ' class="so-pior"' : ''}>
            <span class="item-nome">${escapar(item.nome)}</span>
            <span class="item-tipo">${escapar(item.tipo)}${area}</span>
            <span class="item-quando">${chegada}</span></li>`
        })
        .join('')}</ol>`
    : '<p class="vazio">Nenhuma localidade, escola, unidade de saúde, terra indígena, unidade de conservação, rodovia ou linha de transmissão mapeada na área em 12 h.</p>'
  const partes = []
  if (vegetacao.lavradoHa >= 1) {
    const c = carbonoDoLavrado(vegetacao.lavradoHa)
    partes.push(
      `${inteiro.format(vegetacao.lavradoHa)} ha de lavrado, que liberariam de ${inteiro.format(c.minimo)} a ${inteiro.format(c.maximo)} t de carbono`,
    )
  }
  if (vegetacao.florestaHa >= 1) partes.push(`${inteiro.format(vegetacao.florestaHa)} ha de floresta`)
  const vegetal = partes.length ? `<p class="nota">Vegetação em risco em 12 h: ${partes.join('; ')}.</p>` : ''
  return `${htmlPopulacao(pessoas)}${lista}${vegetal}`
}
