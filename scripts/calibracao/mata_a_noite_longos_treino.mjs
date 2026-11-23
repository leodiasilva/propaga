// Experimento da mata à noite (docs/pesquisa/experimento-mata-a-noite.md): efeito
// do candidato nos pares longos do treino, sem tocar no teste. Mostrou que o
// ganho exigido pela regra (item e) era inalcançável, e o teste não foi consultado.
//
// Uso: node scripts/calibracao/mata_a_noite_longos_treino.mjs
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { CLASSE } from '../../src/motor/parametros.js'
import { montarEquipe } from './equipe.mjs'

const R = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const ler = (f) => JSON.parse(readFileSync(join(R, 'dados', 'trabalho', f), 'utf8'))
const m = ler('calibracao_B_fixos.json').relatorio.multiplicadores
const PISO = ler('piso_de_medida.json').teste2.mata1a2h.cresceram.mediana
const vel = { [CLASSE.LAVRADO]: m.lavrado, [CLASSE.PASTO]: m.pasto, [CLASSE.FLORESTA]: m.floresta, [CLASSE.CAMPO_UMIDO]: m.campoUmido, [CLASSE.DERRUBADA]: m.derrubada }
const B = { ajustes: { velocidade: vel, vento: 1, elipse: 1 }, umidadeSerrapilheira: 15 }
const C = { ...B, mataANoite: { constanteHoras: 10 } }
const equipe = await montarEquipe({ ate: '2025-07-01', maxHoras: 12 })
const rB = await equipe.avaliar(B)
const rC = await equipe.avaliar(C)
await equipe.encerrar()
const med = (v) => [...v].sort((a, b) => a - b)[Math.floor(v.length / 2)]
const medir = (rs, f) => {
  const v = rs.filter((r) => r.horas >= 6 && r.avancoObs >= 111 && f(r))
  const x = v.map((r) => Math.max(r.avancoSim, 55.5) / r.avancoObs)
  return `${v.length} pares: dobro ${(100 * x.filter((a) => a >= 0.5 && a <= 2).length / v.length).toFixed(1)}%, razão ${med(x).toFixed(2)}, perigoso ${(100 * x.filter((a) => a < 0.5).length / v.length).toFixed(1)}%`
}
const anoNormal = (r) => !(r.inicio >= '2023-12' && r.inicio < '2024-05')
const mata = (r) => r.classe === CLASSE.FLORESTA
const horas = rC.filter((r) => r.horas >= 6).map((r) => r.horasDeMataParada ?? 0)
console.log('horas de mata parada por caso longo (treino): mediana', med(horas), '| casos com alguma:', (100 * horas.filter((h) => h > 0).length / horas.length).toFixed(1) + '%')
for (const [nome, f] of [['todos os longos', () => true], ['longos acima do piso', (r) => r.avancoObs >= PISO], ['longos de mata', mata], ['longos fora do El Niño 23-24', anoNormal]]) {
  console.log(`${nome}\n  B         ${medir(rB, f)}\n  candidato ${medir(rC, f)}`)
}
