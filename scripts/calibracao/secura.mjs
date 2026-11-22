// O fogo observado anda mais depressa depois de mais dias sem chuva?
//
// Avalia os pares curtos com os ajustes em uso e agrupa por classe da frente
// e por faixa de dias sem chuva do INPE (scripts/calibracao/dias_sem_chuva.py).
// Saída: dados/trabalho/secura.json e uma tabela no terminal.

import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { CLASSE } from '../../src/motor/parametros.js'
import { montarEquipe } from './equipe.mjs'

const AQUI = dirname(fileURLToPath(import.meta.url))
const TRABALHO = join(AQUI, '..', '..', 'dados', 'trabalho')
const calibracao = JSON.parse(readFileSync(join(AQUI, '..', '..', 'src', 'motor', 'calibracao.json'), 'utf8'))
const dias = JSON.parse(readFileSync(join(TRABALHO, 'dias_sem_chuva_casos.json'), 'utf8'))
const CELULA = 111
const FAIXAS = [
  [0, 0],
  [1, 3],
  [4, 7],
  [8, 15],
  [16, 30],
  [31, 999],
]

const mediana = (v) => {
  const s = [...v].sort((a, b) => a - b)
  return s.length ? s[Math.floor(s.length / 2)] : null
}
const nomes = Object.fromEntries(Object.entries(CLASSE).map(([n, c]) => [c, n]))

const equipe = await montarEquipe({ maxHoras: calibracao.validacao.maxHoras })
const resultados = await equipe.avaliar({ ajustes: calibracao.ajustes, umidadeSerrapilheira: calibracao.umidadeSerrapilheira })
await equipe.encerrar()

const saida = {}
for (const classe of [CLASSE.LAVRADO, CLASSE.PASTO, CLASSE.FLORESTA, CLASSE.CAMPO_UMIDO]) {
  saida[nomes[classe]] = FAIXAS.map(([de, ate]) => {
    const lista = resultados.filter((r) => r.classe === classe && dias[r.id] >= de && dias[r.id] <= ate)
    const cresceu = lista.filter((r) => r.avancoObs >= CELULA)
    return {
      dias: `${de}-${ate}`,
      casos: lista.length,
      cresceu: lista.length ? cresceu.length / lista.length : null,
      velocidadeObs: mediana(cresceu.map((r) => r.avancoObs / (r.horas * 60))),
      razao: mediana(cresceu.map((r) => Math.max(r.avancoSim, CELULA / 2) / r.avancoObs)),
    }
  })
}
writeFileSync(join(TRABALHO, 'secura.json'), JSON.stringify(saida, null, 1))
// classe da frente de cada caso, para comparar com os dias sem chuva de fundo (secura_fundo.py)
writeFileSync(
  join(TRABALHO, 'secura_casos.json'),
  JSON.stringify(resultados.map((r) => ({ id: r.id, classe: nomes[r.classe], cresceu: r.avancoObs >= CELULA }))),
)
for (const [classe, linhas] of Object.entries(saida)) {
  console.log(classe)
  for (const l of linhas)
    console.log(
      `  ${l.dias.padEnd(7)} casos ${String(l.casos).padStart(5)}  cresceu ${l.cresceu?.toFixed(2)}  vel.obs ${l.velocidadeObs?.toFixed(2)} m/min  razão ${l.razao?.toFixed(2)}`,
    )
}
