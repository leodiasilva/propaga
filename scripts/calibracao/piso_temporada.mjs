// O motor erra diferente conforme a temporada? Recorte pedido pelo autor, que
// lembrou que este é um ano de El Niño forte: a literatura de anos normais
// pode não valer, e os nossos dados de El Niño são a temporada 2023-24.
//
// Temporada de agosto a julho (a seca de Roraima vai de outubro a abril):
// 2023-24 (El Niño; os casos começam em 06/2023), 2024-25, 2025-26 e
// 2026-27 (de 08/2026 até agora). As duas primeiras são de treino, as duas
// últimas de teste.
//
// Para cada temporada e cada ajuste (B sem meia-vida, B + meia-vida de 4 h,
// variante I): "dentro do dobro" e razão dos pares curtos (até 3 h) e longos
// (6 a 12 h), e o avanço observado na mata nos pares de 1 a 2 h.
//
// Uso: node scripts/calibracao/piso_temporada.mjs
// Saída: dados/trabalho/piso_temporada.json e tabelas no terminal.

import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { CLASSE } from '../../src/motor/parametros.js'
import { montarEquipe, resumir } from './equipe.mjs'

const AQUI = dirname(fileURLToPath(import.meta.url))
const TRABALHO = join(AQUI, '..', '..', 'dados', 'trabalho')
const ler = (f) => JSON.parse(readFileSync(f, 'utf8'))
const atual = ler(join(AQUI, '..', '..', 'src', 'motor', 'calibracao.json'))
const B = ler(join(TRABALHO, 'calibracao_B_fixos.json')).relatorio.multiplicadores
const velocidadeB = {
  [CLASSE.LAVRADO]: B.lavrado,
  [CLASSE.PASTO]: B.pasto,
  [CLASSE.FLORESTA]: B.floresta,
  [CLASSE.CAMPO_UMIDO]: B.campoUmido,
  [CLASSE.DERRUBADA]: B.derrubada,
}
const AJUSTES = {
  'B, sem meia-vida': { velocidade: velocidadeB, vento: 1, elipse: 1 },
  'B + meia-vida de 4 h': { velocidade: velocidadeB, vento: 1, elipse: 1, decaimento: { meiaVidaHoras: 4 } },
  'variante I (1,2 h)': atual.ajustes,
}
const TEMPORADAS = [
  ['2023-24 (El Niño)', '2023-01', '2024-08'],
  ['2024-25', '2024-08', '2025-08'],
  ['2025-26', '2025-08', '2026-08'],
  ['2026-27 (até agora)', '2026-08', '2027-08'],
]
const CELULA = 111
const q = (v, p) => (v.length ? [...v].sort((a, b) => a - b)[Math.min(v.length - 1, Math.floor(p * v.length))] : null)
const pct = (x) => (x == null ? '-' : `${(100 * x).toFixed(1)}%`)

const equipe = await montarEquipe({ maxHoras: 12 })
const saida = {}
for (const [nome, ajustes] of Object.entries(AJUSTES)) {
  const r = await equipe.avaliar({ ajustes, umidadeSerrapilheira: 15 })
  saida[nome] = {}
  console.log(`\n${nome}`)
  for (const [temporada, de, ate] of TEMPORADAS) {
    const t = r.filter((x) => x.inicio >= de && x.inicio < ate)
    const curtos = resumir(t.filter((x) => x.horas <= 3))
    const longos = resumir(t.filter((x) => x.horas >= 6))
    const mata = t.filter((x) => x.classe === CLASSE.FLORESTA && x.horas >= 1 && x.horas < 2 && x.avancoObs >= CELULA).map((x) => x.avancoObs)
    saida[nome][temporada] = { curtos, longos, mata1a2h: { n: mata.length, mediana: q(mata, 0.5), p90: q(mata, 0.9) } }
    console.log(
      `  ${temporada.padEnd(20)} curtos: ${pct(curtos.dentroDoDobro)} razão ${curtos.razaoMediana?.toFixed(2) ?? '-'} (${curtos.comCrescimento}) | longos: ${pct(longos.dentroDoDobro)} razão ${longos.razaoMediana?.toFixed(2) ?? '-'} (${longos.comCrescimento}) | mata 1-2 h observado: mediana ${mata.length ? Math.round(q(mata, 0.5)) : '-'} m, p90 ${mata.length ? Math.round(q(mata, 0.9)) : '-'} m (${mata.length})`,
    )
  }
}
await equipe.encerrar()
writeFileSync(join(TRABALHO, 'piso_temporada.json'), JSON.stringify(saida, null, 1))
