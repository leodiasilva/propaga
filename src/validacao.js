// Texto da validação do motor, mostrado na tela: quanto a simulação acerta
// em passagens reais de satélite que a calibração não viu.

const pct = (x) => `${Math.round(x * 100)}%`

function mesAno(data) {
  const [ano, mes] = data.split('-')
  return `${mes}/${ano}`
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
    `(sem calibração: ${pct(v.dentroDoDobroSemAjuste)}).`
  )
}
