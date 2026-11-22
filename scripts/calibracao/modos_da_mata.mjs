// Compara os modos da condição da mata na tela, nos casos de teste com o dado
// de dias sem chuva do INPE: sempre úmida (o padrão antigo), automática pelos
// dias sem chuva (o padrão novo) e sempre seca.
//
// Saída: dados/trabalho/modos_da_mata.json e tabela no terminal.

import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { MATA_PELA_CHUVA } from '../../src/clima.js'
import { CLASSE } from '../../src/motor/parametros.js'
import { montarEquipe, resumir } from './equipe.mjs'

const AQUI = dirname(fileURLToPath(import.meta.url))
const TRABALHO = join(AQUI, '..', '..', 'dados', 'trabalho')
const calibracao = JSON.parse(readFileSync(join(AQUI, '..', '..', 'src', 'motor', 'calibracao.json'), 'utf8'))
const dias = JSON.parse(readFileSync(join(TRABALHO, 'dias_sem_chuva_casos.json'), 'utf8'))
const { desde, maxHoras } = calibracao.validacao
const CELULA = 111

const MODOS = {
  'sempre úmida': 30,
  'automática pelos dias sem chuva': { porDiasSemChuva: MATA_PELA_CHUVA, semDado: MATA_PELA_CHUVA.umida },
  'sempre seca (12%)': 12,
}

const erro = (rs) => {
  const v = rs.filter((r) => r.avancoObs >= CELULA)
  return v.reduce((s, r) => s + Math.min(3, Math.abs(Math.log(Math.max(r.avancoSim, CELULA / 2) / r.avancoObs))), 0) / v.length
}

const saida = {}
for (const [periodo, filtro] of [
  ['treino', { ate: desde }],
  ['teste', { de: desde }],
]) {
  const equipe = await montarEquipe({ ...filtro, maxHoras })
  saida[periodo] = {}
  for (const [nome, umidadeSerrapilheira] of Object.entries(MODOS)) {
    const todos = (await equipe.avaliar({ ajustes: calibracao.ajustes, umidadeSerrapilheira })).filter((r) => r.id in dias)
    const mata = todos.filter((r) => r.classe === CLASSE.FLORESTA)
    saida[periodo][nome] = {
      erro: erro(todos),
      geral: resumir(todos),
      floresta: { ...resumir(mata), erro: erro(mata) },
    }
    const f = saida[periodo][nome]
    console.log(
      `${periodo} | ${nome.padEnd(32)} | erro ${f.erro.toFixed(3)} | dentro do dobro ${f.geral.dentroDoDobro.toFixed(3)} | ` +
        `mata: erro ${f.floresta.erro.toFixed(3)}, dobro ${f.floresta.dentroDoDobro.toFixed(3)}, avanço falso ${f.floresta.avancoFalsoMediano?.toFixed(0)} m (${f.floresta.semCrescimento} sem crescimento)`,
    )
  }
  await equipe.encerrar()
}
writeFileSync(join(TRABALHO, 'modos_da_mata.json'), JSON.stringify(saida, null, 1))
