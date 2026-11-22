// Isola o efeito da recuperação do capim depois da queima: roda os mesmos
// multiplicadores (os de src/motor/calibracao.json, ou os de --de-calibracao)
// com e sem o fator, em várias combinações de carga inicial e meses, no
// treino e no teste. Assim a diferença vem só do fator, e não de o otimizador
// ter parado noutro ponto.
//
// Uso:  node scripts/calibracao/sensibilidade_queima.mjs [--de-calibracao nome]

import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { montarEquipe, resumir } from './equipe.mjs'

const AQUI = dirname(fileURLToPath(import.meta.url))
const TRABALHO = join(AQUI, '..', '..', 'dados', 'trabalho')
const args = Object.fromEntries(
  process.argv.slice(2).reduce((pares, valor, i, lista) => {
    if (valor.startsWith('--')) pares.push([valor.slice(2), lista[i + 1]])
    return pares
  }, []),
)
const TREINO_ATE = '2025-07-01'
const CELULA = 111

const base = args['de-calibracao']
  ? (() => {
      const { relatorio } = JSON.parse(readFileSync(join(TRABALHO, `calibracao_${args['de-calibracao']}.json`), 'utf8'))
      const m = relatorio.multiplicadores
      return { velocidade: { 1: m.lavrado, 2: m.floresta, 3: m.pasto, 4: m.campoUmido, 5: m.derrubada }, vento: m.vento, elipse: m.elipse }
    })()
  : JSON.parse(readFileSync(join(AQUI, '..', '..', 'src', 'motor', 'calibracao.json'), 'utf8')).ajustes
delete base.queima

const erro = (resultados) => {
  const v = resultados.filter((r) => r.avancoObs >= CELULA)
  return v.reduce((s, r) => s + Math.min(3, Math.abs(Math.log(Math.max(r.avancoSim, CELULA / 2) / r.avancoObs))), 0) / v.length
}

const combinacoes = [
  ['sem o fator', null],
  ['carga 50%, 24 meses', { cargaInicial: 0.5, mesesParaRecuperar: 24 }],
  ['carga 20%, 24 meses', { cargaInicial: 0.2, mesesParaRecuperar: 24 }],
  ['carga 20%, 12 meses', { cargaInicial: 0.2, mesesParaRecuperar: 12 }],
  ['carga 0%, 12 meses', { cargaInicial: 0, mesesParaRecuperar: 12 }],
  ['carga 50%, 48 meses', { cargaInicial: 0.5, mesesParaRecuperar: 48 }],
]
const saida = {}
for (const [periodo, opcoes] of [
  ['treino', { ate: TREINO_ATE, maxHoras: 3 }],
  ['teste', { de: TREINO_ATE, maxHoras: 3 }],
]) {
  const equipe = await montarEquipe(opcoes)
  saida[periodo] = {}
  for (const [nome, queima] of combinacoes) {
    const resultados = await equipe.avaliar({
      ajustes: { ...base, ...(queima ? { queima } : {}) },
      umidadeSerrapilheira: 15,
      umidadeCapim: 'mcarthur',
    })
    const capim = resultados.filter((r) => [1, 3, 4].includes(r.classe))
    saida[periodo][nome] = {
      erro: erro(resultados),
      dentroDoDobro: resumir(resultados).dentroDoDobro,
      erroCapim: erro(capim),
      dentroDoDobroCapim: resumir(capim).dentroDoDobro,
    }
    const s = saida[periodo][nome]
    console.log(
      `${periodo} ${nome.padEnd(22)} erro ${s.erro.toFixed(4)} dobro ${(s.dentroDoDobro * 100).toFixed(1)}%` +
        `  capim: erro ${s.erroCapim.toFixed(4)} dobro ${(s.dentroDoDobroCapim * 100).toFixed(1)}%`,
    )
  }
  await equipe.encerrar()
}
writeFileSync(join(TRABALHO, 'sensibilidade_queima.json'), JSON.stringify({ base, saida }, null, 1))
