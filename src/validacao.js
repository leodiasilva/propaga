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
