// Textos da ficha do fogo: o destaque (o primeiro no caminho), as faixas da
// projeção e a lista do que o fogo alcança. Funções puras que devolvem HTML,
// testadas no Vitest; a tela só as coloca no lugar.

import { arredondarPessoas, carbonoDoLavrado } from '../impacto.js'
import { FAIXAS } from '../mancha.js'
import { CLASSE } from '../motor/parametros.js'
import { orientacaoElNino, textoDaChuva, textoSeAMataEstiverSeca } from './avisos.js'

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

/** O primeiro item que o cenário de referência alcança (a lista já vem em ordem de chegada). */
export const primeiroNoCaminho = (itens) => itens.find((item) => !item.soNoPiorCaso && item.minutos > 0) ?? null

/**
 * Hora mais cedo (em minutos) em que o fogo pode chegar ao item: a menor entre
 * o cenário de referência (`minutos`) e os cenários adversos (`minutosLivre`).
 * Um item que só os cenários adversos alcançam tem a hora dele em `minutos`.
 */
export const maisCedo = (item) => Math.min(item.soNoPiorCaso ? Infinity : item.minutos, item.minutosLivre ?? item.minutos)

/**
 * A chegada ao item como janela: a hora mais cedo primeiro, dos cenários adversos (fogo
 * mais rápido e mata mais seca) e do cenário de referência. A janela é dita como
 * possibilidade ("pode chegar entre…"), nunca como hora marcada. Com `curto`, os nomes
 * saem abreviados (a lista traz a legenda uma vez no topo).
 */
export function textoDaChegada(item, inicio, { curto = false } = {}) {
  const tipico = item.soNoPiorCaso ? null : item.minutos
  const livre = item.minutosLivre ?? item.minutos
  if (tipico !== null && !(tipico > 0)) return 'já na área do fogo'
  if (tipico === null) {
    return curto
      ? `pode chegar a partir de ${duracao(livre)} (adversos); não chega na referência em 12 h`
      : `pode chegar a partir de ${duracao(livre)}, só nos cenários adversos; no cenário de referência, o fogo não chega em 12 h`
  }
  if (duracao(livre) === duracao(tipico)) return `em ${duracao(tipico)}, às ${horaDoRelogio(inicio, tipico)}`
  return curto
    ? `pode chegar entre ${duracao(livre)} (adversos) e ${duracao(tipico)} (referência)`
    : `pode chegar entre ${duracao(livre)} (nos cenários adversos) e ${duracao(tipico)} (no cenário de referência)`
}

/**
 * Junta o que o cenário de referência e os cenários adversos alcançam numa lista só,
 * ordenada pela chegada mais cedo: o que só os cenários adversos alcançam entra na ordem
 * pela hora dele (`soNoPiorCaso`), e o que os dois alcançam leva as duas horas.
 * @param {{tipo: string, nome: string, minutos: number}[]} provavel
 * @param {{tipo: string, nome: string, minutos: number}[]} livre
 */
export function fundirCenarios(provavel, livre) {
  const chave = (item) => `${item.tipo}|${item.nome}`
  const doProvavel = new Map(provavel.map((item) => [chave(item), item]))
  const visto = new Set()
  const itens = livre.map((item) => {
    visto.add(chave(item))
    const p = doProvavel.get(chave(item))
    return p ? { ...p, minutosLivre: item.minutos } : { ...item, minutosLivre: item.minutos, soNoPiorCaso: true }
  })
  // os cenários adversos contêm o de referência; por segurança, o que faltar nele entra com a hora do de referência
  for (const item of provavel) if (!visto.has(chave(item))) itens.push({ ...item, minutosLivre: item.minutos })
  return itens.sort((a, b) => maisCedo(a) - maisCedo(b) || a.minutos - b.minutos)
}

/** O que já está na área do fogo no começo, no cenário de referência. */
const jaNaArea = (itens) => itens.find((item) => !item.soNoPiorCaso && !(item.minutos > 0)) ?? null

/**
 * Destaque do topo da ficha, nesta ordem: o que já está na área do fogo; o
 * primeiro que o cenário de referência alcança e quando; se o de referência não alcança
 * nada, o primeiro dos cenários adversos, dito como tal; sem nada mapeado, a área que
 * o fogo toma em 12 h.
 */
export function htmlDestaque({ itens, inicio, areaHa12, piorCasoHa, semPropagacao, soNoCenarioProvavel = false, seAMataEstiverSeca = '' }) {
  if (semPropagacao) {
    // origem em mata que o de referência mantém parada: o título fala dos cenários adversos, que é o que importa se a mata estiver seca
    if (soNoCenarioProvavel && piorCasoHa >= 1) {
      return `<p class="destaque-rotulo">Nos cenários adversos, +${inteiro.format(piorCasoHa)} ha em 12 h</p><p class="destaque-nome">${escapar(semPropagacao)}</p>
        <p class="destaque-pior">${escapar(seAMataEstiverSeca)} ${escapar(orientacaoElNino())}</p>`
    }
    return `<p class="destaque-rotulo">${soNoCenarioProvavel ? 'No cenário de referência o fogo não avança aqui' : 'O modelo não projeta avanço aqui'}</p><p class="destaque-nome">${escapar(semPropagacao)}</p>${
      piorCasoHa >= 1
        ? `<p class="destaque-pior">Nos cenários adversos, que supõem a mata mais seca do que a estimada, até ${inteiro.format(piorCasoHa)} ha em 12 h.</p>`
        : ''
    }`
  }
  const nome = (item) => `<p class="destaque-nome">${escapar(item.nome)}</p><p class="destaque-tipo">${escapar(item.tipo)}</p>`
  const ja = jaNaArea(itens)
  if (ja) return `<p class="destaque-rotulo">Já na área do fogo</p>${nome(ja)}`
  // o primeiro pela chegada mais cedo, com a janela entre os cenários adversos e o de referência
  const primeiro = itens.reduce((a, b) => (a && maisCedo(a) <= maisCedo(b) ? a : b), null)
  if (primeiro) {
    const cedo = maisCedo(primeiro)
    const janela = textoDaChegada(primeiro, inicio)
    return `<p class="destaque-rotulo">Primeiro no caminho</p>${nome(primeiro)}
    <p class="destaque-numero"><span class="numero">${duracao(cedo)}</span>
      <span class="relogio">às ${horaDoRelogio(inicio, cedo)}</span></p>
    ${janela.startsWith('em ') ? '' : `<p class="destaque-janela">${escapar(janela)}</p>`}`
  }
  return `<p class="destaque-rotulo">Nada mapeado no caminho em 12 h</p>
      <p class="destaque-numero"><span class="numero">+${inteiro.format(areaHa12)}</span> ha em 12 h</p>`
}

/** A parte dos cenários adversos que é mata (0 a 1), para dizer de onde vem o número grande. */
export const FRACAO_DE_MATA_QUE_PESA = 0.5

/**
 * O de referência ficou preso perto da origem: abaixo de 5% dos cenários adversos em 12 h.
 * Nesse caso a velocidade da cabeça na origem e a área do de referência contam
 * histórias diferentes, e a ficha precisa dizer por quê.
 */
// limiar de 5% dos cenários adversos: decisão da orquestração em 23/11
export const fogoPresoNaOrigem = (areaHa12, piorCasoHa) => piorCasoHa >= 1 && areaHa12 < 0.05 * piorCasoHa

/**
 * A frase da velocidade da cabeça. Ela é a da classe de combustível da origem;
 * se o de referência fica parado ali, a frase diz o fato medido (a chuva), a incerteza
 * (a mata pode estar mais seca) e a orientação, sem dizer que a mata não queima
 * nem tranquilizar: em ano de El Niño, o de referência parado é a direção do erro perigoso.
 * @param {object} p
 * @param {string} p.classe
 * @param {string} p.taxa m/min, já formatada
 * @param {boolean} p.preso
 * @param {number} [p.mataPct] de 0 a 1: a parte dos cenários adversos que é mata
 * @param {number} [p.piorCasoHa]
 * @param {number|null} [p.diasSemChuva] `null`: sem dado de chuva
 */
export function textoDaCabeca({ classe, taxa, preso, mataPct = 0, piorCasoHa = 0, diasSemChuva = null }) {
  // "cabeça do fogo" é termo de combate a incêndio: vai explicado na primeira vez
  const CABECA_EXPLICADA = 'a cabeça do fogo (a parte que avança mais rápido)'
  if (!preso) return `O fogo começa em ${classe}. A cabeça do fogo, que é a parte que avança mais rápido, chega a ${taxa} metros por minuto.`
  const piorCaso = `+${inteiro.format(piorCasoHa)} ha em 12 h`
  if (mataPct < FRACAO_DE_MATA_QUE_PESA) {
    return `O fogo começa em ${classe}, onde ${CABECA_EXPLICADA} chega a ${taxa} metros por minuto. No cenário de referência o fogo quase não avança a partir daqui. Pode haver, na direção do vento, algo que não queima no mapa de vegetação (água ou solo exposto, por exemplo), e para os lados e para trás o fogo anda muito devagar. Nos cenários adversos, ${piorCaso}.`
  }
  const fato =
    diasSemChuva == null
      ? 'Sem dado de chuva recente, o cenário de referência mantém'
      : `${textoDaChuva(diasSemChuva)}; com a mata ainda úmida, o cenário de referência mantém`
  return (
    `${fato} o fogo em ${classe}, onde ${CABECA_EXPLICADA} chega a ${taxa} metros por minuto. ` +
    `${textoSeAMataEstiverSeca(diasSemChuva)} Nos cenários adversos, ${piorCaso}, ${inteiro.format(Math.round(100 * mataPct))}% em mata. ` +
    orientacaoElNino()
  )
}

/**
 * O limite medido da classe onde o fogo começa. Só a derrubada recente tem um:
 * nos pares de teste, o simulado ficou em cerca de 4 vezes o observado, em 8
 * casos (conferido em src/reproducao.test.js). `''` nas demais.
 */
export const avisoDaClasse = (classe) =>
  classe === CLASSE.DERRUBADA
    ? 'Começa em derrubada recente: nos testes até 3 h, o modelo exagerou nessa vegetação (na mediana, cerca de 4 vezes o observado), em só 8 casos. Leia o alcance com reserva.'
    : ''

/**
 * Depois de 3 h a validação mostra a projeção exagerando: as faixas seguintes e
 * as chegadas além disso saem marcadas como alcance possível, não previsão.
 * `razaoLonga` é a mediana de simulado ÷ observado nos pares longos do teste.
 */
const HORAS_DE_PREVISAO = 3
const exagera = (razaoLonga) => razaoLonga >= 1.5
const umaCasa = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })

/**
 * As notas que explicam os números das faixas: o exagero medido depois de 3 h e de onde vêm os cenários adversos.
 * A marca "alcance possível" fica sempre na linha da faixa; a explicação pode ir para o detalhe.
 */
export function htmlNotasDasFaixas(piorCasoHa, { soPiorCaso = false, mataPct = 0, razaoLonga = 0 } = {}) {
  const alcance =
    !soPiorCaso && exagera(razaoLonga)
      ? `<p class="nota">Depois de 3 h a projeção tende a exagerar: nos testes, ${umaCasa.format(razaoLonga)} vezes o observado, na mediana.</p>`
      : ''
  const deOndeVem =
    piorCasoHa >= 1 && mataPct >= FRACAO_DE_MATA_QUE_PESA
      ? `<p class="nota">Nos cenários adversos, ${inteiro.format(Math.round(100 * mataPct))}% dessa área é mata queimando: eles supõem a mata mais seca do que a estimada.</p>`
      : ''
  return alcance + deOndeVem
}

/**
 * Área nova em 3, 6 e 12 h, e os cenários adversos. `areas` em hectares, na ordem de FAIXAS.
 * Com `notas: false`, só a tabela (as notas saem por `htmlNotasDasFaixas`).
 */
export function htmlFaixas(areas, piorCasoHa, { soPiorCaso = false, mataPct = 0, razaoLonga = 0, notas = true } = {}) {
  const marcar = !soPiorCaso && exagera(razaoLonga)
  const marca = (horas) => (marcar && horas > HORAS_DE_PREVISAO ? ' <span class="alcance">alcance possível</span>' : '')
  const linhas = (soPiorCaso ? [] : FAIXAS).map(
    ({ horas, cor }, i) => `<li><span class="amostra" style="background: rgb(${cor.join(',')})"></span>
      <span class="faixa-quando">em ${horas} h${marca(horas)}</span><span class="numero">+${inteiro.format(areas[i])}</span><span class="unidade">ha</span></li>`,
  ).join('')
  const pior =
    piorCasoHa >= 1
      ? `<li class="pior"><span class="amostra listrada"></span><span class="faixa-quando">cenários adversos, 12 h</span><span class="numero">+${inteiro.format(piorCasoHa)}</span><span class="unidade">ha</span></li>`
      : ''
  return `<ul class="faixas">${linhas}${pior}</ul>${notas ? htmlNotasDasFaixas(piorCasoHa, { soPiorCaso, mataPct, razaoLonga }) : ''}`
}

/** "Cerca de N pessoas…", pela Grade Estatística do Censo 2022. */
export function htmlPopulacao(pessoas) {
  if (!pessoas) return ''
  const porFaixa = FAIXAS.map(({ horas }, i) => ({ horas, n: arredondarPessoas(pessoas.provavel[i]) }))
  const em12 = porFaixa.at(-1).n
  const livre = arredondarPessoas(pessoas.piorCaso)
  if (em12 < 1 && livre < 1) return '<p class="nota">Nenhuma pessoa recenseada na área (Censo 2022).</p>'
  // só os valores que mudam: sem "0 em 3 h, 0 em 6 h" nem números repetidos
  const mudancas = porFaixa.filter(({ n }, i) => n > 0 && (i === 0 || n !== porFaixa[i - 1].n))
  // só o total de 12 h já está no número grande: não repete
  const detalhe =
    mudancas.length === 0 || (mudancas.length === 1 && mudancas[0].horas === porFaixa.at(-1).horas)
      ? ''
      : `(${mudancas.map(({ horas, n }) => `${inteiro.format(n)} em ${horas} h`).join(', ')}). `
  const seLivre = livre > em12 ? `Nos cenários adversos, até ${inteiro.format(livre)}. ` : ''
  return `<p class="pessoas"><span class="numero">${inteiro.format(em12)}</span> pessoas na área que o fogo pode alcançar em 12 h, no cenário de referência.
    <span class="nota">${detalhe}${seLivre}Moradores recenseados (Censo 2022, IBGE), não pessoas atingidas.</span></p>`
}

/**
 * Lista do que o fogo alcança, em ordem de chegada. Cada item leva a hora de
 * chegada em `data-minutos`, para acender durante a reprodução.
 */
export function htmlCaminho({ itens, vegetacao, pessoas }, inicio, { razaoLonga = 0 } = {}) {
  const comJanela = itens.some((item) => item.soNoPiorCaso || (item.minutosLivre ?? item.minutos) !== item.minutos)
  const alemDaPrevisao = exagera(razaoLonga) && itens.some((item) => item.minutos > HORAS_DE_PREVISAO * 60)
  // uma nota só: o que a lista é (exposição a 500 m), a legenda da janela e o limite depois de 3 h
  const legenda = `<p class="nota">${[
    'Exposição possível, não dano: conta o fogo a até 500 m de localidade, escola ou unidade de saúde.',
    comJanela ? 'adversos: cenários adversos · referência: cenário de referência.' : '',
    alemDaPrevisao ? 'Chegadas depois de 3 h são alcance possível, não previsão.' : '',
  ]
    .filter(Boolean)
    .join(' ')}</p>`
  const lista = itens.length
    ? `${legenda}<ol class="caminho">${itens
        .map((item) => {
          const area = item.areaHa ? `, ${inteiro.format(item.areaHa)} ha atingidos` : ''
          const chegada = textoDaChegada(item, inicio, { curto: true })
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
      `${inteiro.format(vegetacao.lavradoHa)} ha de lavrado, que liberariam de ${inteiro.format(c.minimo)} a ${inteiro.format(c.maximo)} t de carbono (massa de carbono, não de CO₂)`,
    )
  }
  if (vegetacao.florestaHa >= 1) partes.push(`${inteiro.format(vegetacao.florestaHa)} ha de floresta`)
  const vegetal = partes.length ? `<p class="nota">Vegetação em risco em 12 h: ${partes.join('; ')}.</p>` : ''
  return `${htmlPopulacao(pessoas)}${lista}${vegetal}`
}
