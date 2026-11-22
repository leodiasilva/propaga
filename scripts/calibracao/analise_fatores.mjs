// Antes de calibrar um fator novo, confere se ele explica o erro do motor:
// roda os ajustes em uso (src/motor/calibracao.json) nos pares de até 3 h e
// mostra a razão simulado/observado por faixa do fator.
//
//   queima: meses desde a última queima no capim à frente do fogo (mediana
//           das células de capim de 1 a 6 células fora do perímetro inicial,
//           só com queimas de meses anteriores ao do caso; MapBiomas Fogo)
//   cura:   cura do capim pelo NDVI do MODIS no local e na data do caso
//           (scripts/calibracao/cura_ndvi.mjs)
//
// Uso:  node scripts/calibracao/analise_fatores.mjs [--nome fatores]
// Saída: dados/trabalho/analise_<nome>.json

import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { CLASSE } from '../../src/motor/parametros.js'
import { montarEquipe } from './equipe.mjs'

const AQUI = dirname(fileURLToPath(import.meta.url))
const TRABALHO = join(AQUI, '..', '..', 'dados', 'trabalho')
const args = Object.fromEntries(
  process.argv.slice(2).reduce((pares, valor, i, lista) => {
    if (valor.startsWith('--')) pares.push([valor.slice(2), lista[i + 1]])
    return pares
  }, []),
)
const NOME = args.nome ?? 'fatores'
const TREINO_ATE = '2025-07-01'
const CELULA = 111

const calibracao = JSON.parse(readFileSync(join(AQUI, '..', '..', 'src', 'motor', 'calibracao.json'), 'utf8'))
const parametros = { ajustes: calibracao.ajustes, umidadeSerrapilheira: 15, umidadeCapim: 'mcarthur' }

const equipe = await montarEquipe({ maxHoras: 3 })
console.log(`${equipe.total} casos preparados`)
const resultados = (await equipe.avaliar(parametros)).filter((r) => r.avancoObs >= CELULA)
await equipe.encerrar()

const mediana = (v) => (v.length ? [...v].sort((a, b) => a - b)[Math.floor(v.length / 2)] : null)
function resumo(lista) {
  const razoes = lista.map((r) => Math.max(r.avancoSim, CELULA / 2) / r.avancoObs)
  const logs = razoes.map((x) => Math.log(x))
  return {
    casos: lista.length,
    razaoMediana: mediana(razoes),
    // média do log da razão: > 0, o motor anda mais que o observado
    logMedio: logs.length ? logs.reduce((s, x) => s + x, 0) / logs.length : null,
    erro: logs.length ? logs.reduce((s, x) => s + Math.min(3, Math.abs(x)), 0) / logs.length : null,
    dentroDoDobro: razoes.length ? razoes.filter((x) => x >= 0.5 && x <= 2).length / razoes.length : null,
  }
}

const FAIXAS_QUEIMA = [
  ['1 a 6 meses', (m) => m != null && m <= 6],
  ['7 a 12 meses', (m) => m != null && m > 6 && m <= 12],
  ['13 a 24 meses', (m) => m != null && m > 12 && m <= 24],
  ['25 a 48 meses', (m) => m != null && m > 24 && m <= 48],
  ['mais de 48 meses', (m) => m != null && m > 48],
  ['sem queima vista desde 2020', (m) => m == null],
]
const FAIXAS_CURA = [
  ['abaixo de 60%', (c) => c != null && c < 60],
  ['60 a 75%', (c) => c != null && c >= 60 && c < 75],
  ['75 a 90%', (c) => c != null && c >= 75 && c < 90],
  ['90% ou mais', (c) => c != null && c >= 90],
  ['sem dado', (c) => c == null],
]

const relatorio = { data: new Date().toISOString(), ajustes: calibracao.ajustes, queima: {}, fracaoQueimada12: {}, cura: {}, curaClima: {} }
const grupos = {
  lavrado: (r) => r.classe === CLASSE.LAVRADO,
  pasto: (r) => r.classe === CLASSE.PASTO,
  'campo úmido': (r) => r.classe === CLASSE.CAMPO_UMIDO,
}
for (const periodo of ['treino', 'teste', 'todos']) {
  const doPeriodo = resultados.filter((r) => periodo === 'todos' || (periodo === 'treino') === r.inicio < TREINO_ATE)
  for (const [grupo, filtro] of Object.entries(grupos)) {
    const lista = doPeriodo.filter(filtro)
    const chave = `${periodo} / ${grupo}`
    relatorio.queima[chave] = Object.fromEntries(
      FAIXAS_QUEIMA.map(([nome, f]) => [nome, resumo(lista.filter((r) => r.queima && f(r.queima.mediana)))]),
    )
    relatorio.fracaoQueimada12[chave] = Object.fromEntries(
      [
        ['nada', (x) => x === 0],
        ['até 25%', (x) => x > 0 && x <= 0.25],
        ['25 a 50%', (x) => x > 0.25 && x <= 0.5],
        ['mais da metade', (x) => x > 0.5],
      ].map(([nome, f]) => [nome, resumo(lista.filter((r) => r.queima && f(r.queima.fracao12)))]),
    )
    relatorio.cura[chave] = Object.fromEntries(FAIXAS_CURA.map(([nome, f]) => [nome, resumo(lista.filter((r) => f(r.cura?.dia ?? null)))]))
    relatorio.curaClima[chave] = Object.fromEntries(FAIXAS_CURA.map(([nome, f]) => [nome, resumo(lista.filter((r) => f(r.cura?.clima ?? null)))]))
  }
}
writeFileSync(join(TRABALHO, `analise_${NOME}.json`), JSON.stringify(relatorio, null, 1))

const fmt = (x, d = 2) => (x == null ? '-' : x.toFixed(d))
for (const tabela of ['queima', 'fracaoQueimada12', 'cura', 'curaClima']) {
  console.log(`\n== ${tabela}`)
  for (const [chave, faixas] of Object.entries(relatorio[tabela])) {
    if (!chave.startsWith('todos') && !chave.endsWith('lavrado') && !chave.endsWith('pasto')) continue
    console.log(chave)
    for (const [nome, r] of Object.entries(faixas)) {
      console.log(`  ${nome.padEnd(28)} n=${String(r.casos).padStart(4)}  razão=${fmt(r.razaoMediana)}  log=${fmt(r.logMedio)}  erro=${fmt(r.erro)}  dobro=${fmt(r.dentroDoDobro)}`)
    }
  }
}
