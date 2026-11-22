// O fogo típico enfraquece com as horas? Testa uma meia-vida da taxa de
// propagação (ajustes.decaimento) sobre os ajustes em uso, nos pares curtos
// (até 3 h) e nos longos (6 a 12 h), no treino e no teste.
//
// Uso: node scripts/calibracao/decaimento.mjs [--meias-vidas 2,3,4,6,8,12,24]
// Saída: dados/trabalho/decaimento.json e tabela no terminal.

import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { montarEquipe, resumir } from './equipe.mjs'

const AQUI = dirname(fileURLToPath(import.meta.url))
const TRABALHO = join(AQUI, '..', '..', 'dados', 'trabalho')
const calibracao = JSON.parse(readFileSync(join(AQUI, '..', '..', 'src', 'motor', 'calibracao.json'), 'utf8'))
const args = process.argv.slice(2)
const i = args.indexOf('--meias-vidas')
const MEIAS_VIDAS = (i >= 0 ? args[i + 1] : '2,3,4,6,8,12,24').split(',').map(Number)
const CELULA = 111

const erro = (rs) => {
  const v = rs.filter((r) => r.avancoObs >= CELULA)
  return v.reduce((s, r) => s + Math.min(3, Math.abs(Math.log(Math.max(r.avancoSim, CELULA / 2) / r.avancoObs))), 0) / v.length
}
const medir = (rs) => {
  const curtos = rs.filter((r) => r.horas <= 3)
  const longos = rs.filter((r) => r.horas >= 6)
  return {
    curtos: { erro: erro(curtos), ...resumir(curtos) },
    longos: { erro: erro(longos), ...resumir(longos) },
  }
}

const saida = {}
for (const [periodo, filtro] of [
  ['treino', { ate: calibracao.validacao.desde }],
  ['teste', { de: calibracao.validacao.desde }],
]) {
  const equipe = await montarEquipe({ ...filtro, maxHoras: 12 })
  saida[periodo] = {}
  for (const meiaVida of [null, ...MEIAS_VIDAS]) {
    const ajustes = meiaVida ? { ...calibracao.ajustes, decaimento: { meiaVidaHoras: meiaVida } } : calibracao.ajustes
    const m = medir(await equipe.avaliar({ ajustes, umidadeSerrapilheira: 15 }))
    saida[periodo][meiaVida ?? 'sem'] = m
    console.log(
      `${periodo} | meia-vida ${String(meiaVida ?? 'sem').padStart(4)} h | curtos: erro ${m.curtos.erro.toFixed(3)}, dobro ${(100 * m.curtos.dentroDoDobro).toFixed(1)}%, razão ${m.curtos.razaoMediana.toFixed(2)} | longos: erro ${m.longos.erro.toFixed(3)}, dobro ${(100 * m.longos.dentroDoDobro).toFixed(1)}%, razão ${m.longos.razaoMediana.toFixed(2)}`,
    )
  }
  await equipe.encerrar()
}
writeFileSync(join(TRABALHO, 'decaimento.json'), JSON.stringify(saida, null, 1))
