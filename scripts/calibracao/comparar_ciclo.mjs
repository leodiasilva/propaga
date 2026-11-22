// Compara, nos casos de teste, o motor em uso (variante B, pares curtos) com
// as variantes calibradas nos pares de até 12 h, com e sem o ciclo diário de
// atividade. Mede os pares curtos (até 3 h) e os longos (6 a 12 h) separados.
//
// Uso: node scripts/calibracao/comparar_ciclo.mjs [--variantes G_ciclo12,G0_semciclo12]
// Saída: dados/trabalho/comparar_ciclo.json e tabela no terminal.

import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { CLASSE } from '../../src/motor/parametros.js'
import { montarEquipe, resumir } from './equipe.mjs'

const AQUI = dirname(fileURLToPath(import.meta.url))
const TRABALHO = join(AQUI, '..', '..', 'dados', 'trabalho')
const calibracao = JSON.parse(readFileSync(join(AQUI, '..', '..', 'src', 'motor', 'calibracao.json'), 'utf8'))
const args = Object.fromEntries(
  process.argv.slice(2).reduce((pares, valor, i, lista) => {
    if (valor.startsWith('--')) pares.push([valor.slice(2), lista[i + 1]])
    return pares
  }, []),
)
const CELULA = 111

/** Parâmetros do motor a partir dos multiplicadores efetivos de um relatório. */
function parametrosDoRelatorio(r) {
  const m = r.multiplicadores
  return {
    ajustes: {
      velocidade: {
        [CLASSE.LAVRADO]: m.lavrado,
        [CLASSE.PASTO]: m.pasto,
        [CLASSE.FLORESTA]: m.floresta,
        [CLASSE.CAMPO_UMIDO]: m.campoUmido,
        [CLASSE.DERRUBADA]: m.derrubada,
      },
      vento: m.vento,
      elipse: m.elipse,
      ...(r.configuracao.CICLO ? { ciclo: { piso: Math.min(1, 0.1 * m.pisoNoturno), expoente: m.expoenteCiclo } } : {}),
      ...(r.configuracao.DECAIMENTO ? { decaimento: { meiaVidaHoras: 4 * m.meiaVida } } : {}),
      ...(r.configuracao.LINHAS
        ? {
            linhas: Object.fromEntries(
              ['atritoVicinal', 'atritoPrimaria', 'atritoPavimentada', 'atritoIgarape', 'atritoRioMedio', 'atritoRioGrande'].map((nome, i) => [i + 1, m[nome]]),
            ),
          }
        : {}),
    },
    umidadeSerrapilheira: 15,
  }
}

const erro = (rs) => {
  const v = rs.filter((r) => r.avancoObs >= CELULA)
  return v.reduce((s, r) => s + Math.min(3, Math.abs(Math.log(Math.max(r.avancoSim, CELULA / 2) / r.avancoObs))), 0) / v.length
}

const variantes = { 'em uso': { ajustes: calibracao.ajustes, umidadeSerrapilheira: 15 } }
for (const nome of (args.variantes ?? 'G_ciclo12,G0_semciclo12').split(',')) {
  const arquivo = join(TRABALHO, `calibracao_${nome}.json`)
  if (existsSync(arquivo)) variantes[nome] = parametrosDoRelatorio(JSON.parse(readFileSync(arquivo, 'utf8')).relatorio)
}

const equipe = await montarEquipe({ de: calibracao.validacao.desde, maxHoras: 12 })
const saida = {}
for (const [nome, parametros] of Object.entries(variantes)) {
  const todos = await equipe.avaliar(parametros)
  const curtos = todos.filter((r) => r.horas <= 3)
  const longos = todos.filter((r) => r.horas >= 6)
  saida[nome] = {
    parametros,
    curtos: { ...resumir(curtos), erro: erro(curtos) },
    longos: { ...resumir(longos), erro: erro(longos) },
  }
  const c = saida[nome].curtos
  const l = saida[nome].longos
  console.log(
    `${nome.padEnd(16)} | curtos: erro ${c.erro.toFixed(3)}, dobro ${(100 * c.dentroDoDobro).toFixed(1)}%, razão ${c.razaoMediana.toFixed(2)} (${c.comCrescimento}) | ` +
      `longos: erro ${l.erro.toFixed(3)}, dobro ${(100 * l.dentroDoDobro).toFixed(1)}%, razão ${l.razaoMediana.toFixed(2)} (${l.comCrescimento})`,
  )
}
await equipe.encerrar()
writeFileSync(join(TRABALHO, 'comparar_ciclo.json'), JSON.stringify(saida, null, 1))
