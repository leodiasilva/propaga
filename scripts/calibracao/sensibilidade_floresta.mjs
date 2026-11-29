// Sensibilidade da velocidade da floresta (29/11/2026). Experimento SEM adoção:
// nada em src/motor/calibracao.json muda. O motor multiplica a velocidade de cada
// classe por um ajuste calibrado; a floresta (classe 2) está em 12,1825, o teto do
// otimizador. Aqui se mede o que muda se ela usar a velocidade da literatura.
//
// Candidatos (todos com umidadeSerrapilheira 15 e os demais ajustes iguais aos adotados):
// - adotado: floresta ×12,1825;
// - literatura: floresta ×1;
// - floresta ×3.
//
// Pares de teste (a partir de validacao.desde, até 12 h). Medidas como em
// escolha_final.mjs: pares com avanço observado >= 111 m, razão = max(simulado, 55,5)/observado;
// dentro do dobro, razão mediana e parcela perigosa (razão < 0,5). Recortes: curtos (até 3 h)
// todos, acima do piso de medida, só floresta, só as outras classes; longos (6 h ou mais)
// todos, só floresta, só as outras classes. Cobertura do pior caso (VARIACOES) nos curtos:
// fração com simulado >= observado.
//
// Uso: node scripts/calibracao/sensibilidade_floresta.mjs
// Saída: dados/trabalho/sensibilidade_floresta.json e tabelas no terminal.

import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { VARIACOES } from '../../src/cenarios.js'
import { CLASSE } from '../../src/motor/parametros.js'
import { montarEquipe } from './equipe.mjs'

const AQUI = dirname(fileURLToPath(import.meta.url))
const TRABALHO = join(AQUI, '..', '..', 'dados', 'trabalho')
const ler = (f) => JSON.parse(readFileSync(f, 'utf8'))
const calibracao = ler(join(AQUI, '..', '..', 'src', 'motor', 'calibracao.json'))
const CELULA = 111
const PISO = ler(join(TRABALHO, 'piso_de_medida.json')).teste2.mata1a2h.cresceram.mediana
const FLORESTA = String(CLASSE.FLORESTA)

const CANDIDATOS = {
  'adotado (floresta x12,1825)': calibracao.ajustes.velocidade[FLORESTA],
  'literatura (floresta x1)': 1,
  'floresta x3': 3,
}
const comFloresta = (fator) => ({
  ...calibracao.ajustes,
  velocidade: { ...calibracao.ajustes.velocidade, [FLORESTA]: fator },
})

const mediana = (v) => (v.length ? [...v].sort((a, b) => a - b)[Math.floor(v.length / 2)] : null)
function medir(lista) {
  const v = lista.filter((r) => r.avancoObs >= CELULA)
  const razoes = v.map((r) => Math.max(r.avancoSim, CELULA / 2) / r.avancoObs)
  return {
    pares: v.length,
    dentroDoDobro: v.length ? razoes.filter((x) => x >= 0.5 && x <= 2).length / v.length : null,
    razaoMediana: mediana(razoes),
    perigoso: v.length ? razoes.filter((x) => x < 0.5).length / v.length : null,
  }
}
const cobertura = (lista) => {
  const v = lista.filter((r) => r.avancoObs >= CELULA)
  return { pares: v.length, cobertura: v.length ? v.filter((r) => r.avancoSim >= r.avancoObs).length / v.length : null }
}

const pct = (x) => (x == null ? '-' : `${(100 * x).toFixed(1)}%`)
const linha = (nome, m) =>
  `  ${nome.padEnd(34)} ${String(m.pares).padStart(5)} | ${pct(m.dentroDoDobro).padStart(6)} | ${(m.razaoMediana?.toFixed(2) ?? '-').padStart(6)} | ${pct(m.perigoso).padStart(6)}`

const equipe = await montarEquipe({ de: calibracao.validacao.desde, maxHoras: 12 })
const saida = {
  nota: 'sensibilidade sem adoção (29/11/2026); nada em calibracao.json muda',
  piso: PISO,
  candidatos: {},
}
console.log(`sensibilidade da floresta (sem adoção); piso de medida: ${Math.round(PISO)} m`)
console.log(`${''.padEnd(36)} pares | dobro  | razão  | perig.`)

for (const [nome, fator] of Object.entries(CANDIDATOS)) {
  const ajustes = comFloresta(fator)
  const provavel = await equipe.avaliar({ ajustes, umidadeSerrapilheira: 15 })
  const pior = await equipe.avaliar({ ajustes, umidadeSerrapilheira: 15, variacoes: VARIACOES })
  const curtos = (r) => r.horas <= 3
  const longos = (r) => r.horas >= 6
  const floresta = (r) => r.classe === CLASSE.FLORESTA
  const outras = (r) => r.classe !== CLASSE.FLORESTA
  const c = {
    fatorFloresta: fator,
    curtosTodos: medir(provavel.filter(curtos)),
    curtosAcimaDoPiso: medir(provavel.filter((r) => curtos(r) && r.avancoObs >= PISO)),
    curtosFloresta: medir(provavel.filter((r) => curtos(r) && floresta(r))),
    curtosOutras: medir(provavel.filter((r) => curtos(r) && outras(r))),
    longosTodos: medir(provavel.filter(longos)),
    longosFloresta: medir(provavel.filter((r) => longos(r) && floresta(r))),
    longosOutras: medir(provavel.filter((r) => longos(r) && outras(r))),
    piorCasoCurtos: {
      total: cobertura(pior.filter(curtos)),
      floresta: cobertura(pior.filter((r) => curtos(r) && floresta(r))),
    },
  }
  saida.candidatos[nome] = c
  console.log(`\n${nome}`)
  console.log(linha('curtos, todos', c.curtosTodos))
  console.log(linha('curtos, acima do piso', c.curtosAcimaDoPiso))
  console.log(linha('curtos, só floresta', c.curtosFloresta))
  console.log(linha('curtos, outras classes', c.curtosOutras))
  console.log(linha('longos, todos', c.longosTodos))
  console.log(linha('longos, só floresta', c.longosFloresta))
  console.log(linha('longos, outras classes', c.longosOutras))
  const p = c.piorCasoCurtos
  console.log(`  pior caso cobre (curtos): total ${pct(p.total.cobertura)} (${p.total.pares} pares), floresta ${pct(p.floresta.cobertura)} (${p.floresta.pares} pares)`)
}
await equipe.encerrar()
writeFileSync(join(TRABALHO, 'sensibilidade_floresta.json'), JSON.stringify(saida, null, 1))
