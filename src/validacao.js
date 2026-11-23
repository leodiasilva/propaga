// Texto da validação do motor, mostrado na tela: quanto a simulação acerta
// em passagens reais de satélite que a calibração não viu.

import { VARIACOES } from './cenarios.js'

const pct = (x) => `${Math.round(x * 100)}%`

function mesAno(data) {
  const [ano, mes] = data.split('-')
  return `${mes}/${ano}`
}

/**
 * Nota dos cenários, com a cobertura do pior caso medida nos casos de teste.
 * @param {{validacao?: {piorCasoCobre?: number}}} calibracao
 */
export function textoDosCenarios(calibracao) {
  const n = VARIACOES.length
  const cobre = calibracao?.validacao?.piorCasoCobre
  return (
    `${n} cenários: o provável, vento e umidade dentro do erro da previsão e fogo duas vezes mais rápido que o típico, com a mata queimando pela borda.` +
    (cobre ? ` Nos testes, o pior caso alcançou o avanço real em ${pct(cobre)} dos casos.` : '')
  )
}

/**
 * @param {{validacao?: {desde: string, maxHoras: number, casos: number,
 *   dentroDoDobro: number, dentroDoDobroSemAjuste: number}}} calibracao
 * @returns {string|null} null quando o motor ainda não foi calibrado
 */
export function textoDaValidacao(calibracao) {
  const v = calibracao?.validacao
  if (!v || !v.casos) return null
  return (
    `Testado em ${v.casos.toLocaleString('pt-BR')} avanços reais de fogo vistos por satélite em Roraima ` +
    `desde ${mesAno(v.desde)}, que a calibração não viu (intervalos de até ${v.maxHoras} h). ` +
    `Em ${pct(v.dentroDoDobro)} deles, o avanço simulado ficou entre a metade e o dobro do observado ` +
    `(sem calibração: ${pct(v.dentroDoDobroSemAjuste)})` +
    (v.condicaoDaMata === 'seca' ? ', com a mata em condição de queimar.' : '.')
  )
}

/**
 * Acerto separado por horizonte: até 3 h e de 6 a 12 h. O produto projeta
 * 12 h; a tela diz o limite medido, não só o número das primeiras horas.
 * @param {{validacao?: {casos: number, maxHoras: number, dentroDoDobro: number,
 *   longos?: {horas: string, casos: number, dentroDoDobro: number, razaoMediana: number}}}} calibracao
 * @returns {string|null}
 */
export function textoDosHorizontes(calibracao) {
  const v = calibracao?.validacao
  if (!v?.casos || !v.longos?.casos) return null
  const l = v.longos
  const exagero =
    l.razaoMediana >= 1.5
      ? ` Nesse horizonte a projeção tende a exagerar: o avanço simulado é, na mediana, ${l.razaoMediana.toFixed(1).replace('.', ',')} vezes o observado, porque o fogo real enfraquece, para à noite ou é combatido.`
      : ''
  return (
    `Até ${v.maxHoras} h: ${pct(v.dentroDoDobro)} dos avanços simulados ficaram entre a metade e o dobro do real (${v.casos.toLocaleString('pt-BR')} casos). ` +
    `De ${l.horas} h: ${pct(l.dentroDoDobro)} (${l.casos.toLocaleString('pt-BR')} casos).${exagero}`
  )
}

const numero = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 })
const quantos = (n, singular, plural) => `${numero.format(n)} ${n === 1 ? singular : plural}`
const ok = (x) => typeof x === 'number' && Number.isFinite(x)

/**
 * O que a validação recente diz, em linguagem de quem combate o fogo: o acerto
 * acima do ruído de medida do satélite, o erro que manda a equipe chegar tarde
 * e o resultado da temporada atual. Tudo lido do `calibracao.json`; o que não
 * estiver lá não aparece.
 * @returns {{titulo: string, texto: string}[]}
 */
export function blocosDaValidacaoRecente(calibracao) {
  const v = calibracao?.validacao ?? {}
  const blocos = []

  const piso = v.pisoDeMedida
  const acima = v.acimaDoPiso
  if (ok(piso?.metros) && ok(acima?.casos) && ok(acima?.dentroDoDobro)) {
    const curtos = ok(piso.fracaoCurtosAbaixoDe2Pisos)
      ? `, e ${pct(piso.fracaoCurtosAbaixoDe2Pisos)} dos avanços curtos (de 1 a 2 h) ficam abaixo do dobro desse erro`
      : ''
    const ate = ok(piso.p90Metros) ? ` (em 90% dos casos, até ${numero.format(piso.p90Metros)} m)` : ''
    const razao = ok(acima.razaoMediana) ? `, com mediana de ${numero.format(acima.razaoMediana)} vez do real` : ''
    blocos.push({
      titulo: 'Acima do ruído do satélite.',
      texto:
        `O satélite mede a borda do fogo com erro da ordem de ${numero.format(piso.metros)} m${ate}: avanços menores que isso não dizem se o modelo acertou${curtos}. ` +
        `Olhando só os ${quantos(acima.casos, 'avanço', 'avanços')} acima desse ruído, o avanço simulado ficou entre a metade e o dobro do real em ${pct(acima.dentroDoDobro)} dos casos${razao}.`,
    })
  }

  if (ok(v.erroPerigoso)) {
    const acimaDoRuido = ok(acima?.erroPerigoso) ? ` Acima do ruído do satélite, a parcela é de ${pct(acima.erroPerigoso)}.` : ''
    blocos.push({
      titulo: 'O erro que manda a equipe tarde.',
      texto:
        `Em ${pct(v.erroPerigoso)} dos casos o avanço provável ficou abaixo da metade do avanço real: é o erro que faz a equipe chegar tarde.${acimaDoRuido} ` +
        'Por isso, planeje pela hora mais cedo (o pior caso), e não só pela hora provável.',
    })
  }

  const t = v.temporadaAtual
  if (ok(t?.curtosAcimaDoPiso?.casos)) {
    const c = t.curtosAcimaDoPiso
    const longos =
      ok(t.longosAtivos?.casos)
        ? ` Avanços longos com o fogo ativo: ${quantos(t.longosAtivos.casos, 'caso', 'casos')}${t.longosAtivos.nota ? `, ${t.longosAtivos.nota}` : ''}.`
        : ''
    blocos.push({
      titulo: 'Nesta temporada.',
      texto:
        `${t.periodo ? `De ${t.periodo}: ` : ''}em ${quantos(c.casos, 'avanço curto', 'avanços curtos')} acima do ruído do satélite, ` +
        `${pct(c.dentroDoDobro)} ficaram entre a metade e o dobro do real e ${pct(c.erroPerigoso)} abaixo da metade.${longos}`,
    })
  }

  const elNino = v.piorCasoElNino
  if (elNino && Object.keys(elNino).length > 0) {
    const partes = Object.entries(elNino).map(([periodo, x]) => `${pct(x)} dos casos de ${periodo}`)
    blocos.push({
      titulo: 'El Niño.',
      texto: `O pior caso alcançou o avanço real em ${partes.join(' e em ')}.`,
    })
  }
  return blocos
}
