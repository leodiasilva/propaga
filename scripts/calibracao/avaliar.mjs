// Mede o acerto do motor nos casos reais, com um conjunto de parâmetros.
//
// Uso:
//   node scripts/calibracao/avaliar.mjs [--de 2023-01-01] [--ate 2026-01-01]
//        [--fracao 0.1] [--parametros arquivo.json] [--saida nome]
//
// Sem --parametros, usa o motor como está na demo (coeficientes da literatura).

import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { CLASSE } from '../../src/motor/parametros.js'
import { montarEquipe, resumir } from './equipe.mjs'

const TRABALHO = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'dados', 'trabalho')

const args = Object.fromEntries(
  process.argv.slice(2).reduce((pares, valor, i, lista) => {
    if (valor.startsWith('--')) pares.push([valor.slice(2), lista[i + 1]])
    return pares
  }, []),
)

const parametros = args.parametros ? JSON.parse(readFileSync(args.parametros, 'utf8')) : {}
const inicio = Date.now()
const equipe = await montarEquipe({ de: args.de, ate: args.ate, fracao: Number(args.fracao ?? 1) })
console.log(
  `${equipe.escolhidos} casos escolhidos, ${equipe.total} preparados em ${equipe.processos} processos ` +
    `(${equipe.descartados.semClima} sem clima, ${equipe.descartados.semJanela} fora da janela); ` +
    `${((Date.now() - inicio) / 1000).toFixed(0)} s`,
)

const t0 = Date.now()
const resultados = await equipe.avaliar(parametros)
console.log(`avaliação em ${((Date.now() - t0) / 1000).toFixed(1)} s`)
await equipe.encerrar()

const nomes = Object.fromEntries(Object.entries(CLASSE).map(([nome, codigo]) => [codigo, nome]))
const relatorio = { parametros, geral: resumir(resultados), porClasse: {} }
for (const codigo of new Set(resultados.map((r) => r.classe))) {
  relatorio.porClasse[nomes[codigo]] = resumir(resultados.filter((r) => r.classe === codigo))
}
// o intervalo entre as passagens muda o que o satélite consegue ver
relatorio.porIntervalo = {
  'ate 3 h': resumir(resultados.filter((r) => r.horas <= 3)),
  '3 a 8 h': resumir(resultados.filter((r) => r.horas > 3 && r.horas <= 8)),
  'mais de 8 h': resumir(resultados.filter((r) => r.horas > 8)),
}
console.log(JSON.stringify(relatorio, null, 1))

if (args.saida) {
  writeFileSync(join(TRABALHO, `avaliacao_${args.saida}.json`), JSON.stringify({ relatorio, resultados }))
}
