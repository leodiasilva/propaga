// Testes 5 e 6 do piso de medida (pedidos pela coordenação do projeto em 22/11):
//  5. Colapso das faixas: no cenário provável, a razão entre o avanço
//     projetado no fim do intervalo (cerca de 12 h) e o de 3 h, mediana nos
//     pares de teste de 10 h ou mais, com três ajustes: B sem meia-vida,
//     B + meia-vida de 4 h e a variante I (meia-vida de 1,2 h).
//  6. Fogo que segue ativo: o "dentro do dobro" e a razão dos pares longos
//     (6 a 12 h) só onde o GOES viu fogo em pelo menos metade das horas, com
//     os mesmos três ajustes.
//
// Uso: node scripts/calibracao/piso_extra.mjs
// Saída: dados/trabalho/piso_extra.json e tabelas no terminal.

import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { umidadeDoCapim } from '../../src/clima.js'
import { CLASSE } from '../../src/motor/parametros.js'
import { simular } from '../../src/motor/propagacao.js'
import { montarEquipe, resumir } from './equipe.mjs'
import { atividadeDoCaso } from './goes_atividade.mjs'
import { carregarCombustivel, climaDoCaso, lerCasos, prepararCaso } from './lib.mjs'

const AQUI = dirname(fileURLToPath(import.meta.url))
const TRABALHO = join(AQUI, '..', '..', 'dados', 'trabalho')
const ler = (f) => JSON.parse(readFileSync(f, 'utf8'))
const atual = ler(join(AQUI, '..', '..', 'src', 'motor', 'calibracao.json'))
const DESDE = atual.validacao.desde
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
const q = (v, p) => (v.length ? [...v].sort((a, b) => a - b)[Math.min(v.length - 1, Math.floor(p * v.length))] : null)
const saida = { teste5: {}, teste6: {} }

// ---- 5. colapso das faixas ----
const casos = lerCasos()
const combustivel = carregarCombustivel()
const longosTeste = casos.filter((c) => c.inicio >= DESDE && c.horas >= 10)
// amostra fixa: um a cada k casos, até 400
const passo = Math.max(1, Math.floor(longosTeste.length / 400))
const amostra = longosTeste.filter((_, i) => i % passo === 0).slice(0, 400)
const razoes = Object.fromEntries(Object.keys(AJUSTES).map((k) => [k, []]))
for (const caso of amostra) {
  const clima = climaDoCaso(caso)
  const preparo = clima && prepararCaso(caso, combustivel)
  if (!preparo) continue
  const { n, celula, classes, elevacao, frente, inicio, distancias } = preparo
  const climas = clima.map((c) => ({
    horaLocal: c.horaLocal,
    ventoKmh: c.ventoKmh,
    ventoDe: c.ventoDe,
    umidadeCapim: umidadeDoCapim(c.temperatura, c.umidadeRelativa),
    curaCapim: 95,
    umidadeSerrapilheira: 15,
  }))
  const fim = caso.horas * 60
  for (const [nome, ajustes] of Object.entries(AJUSTES)) {
    const { chegada } = simular(
      { nx: n, ny: n, celula, classes, ...(elevacao ? { elevacao } : {}) },
      climas,
      frente.map((i) => ({ col: i % n, lin: Math.floor(i / n) })),
      { tempoMaximo: fim, ajustes },
    )
    let em3 = 0
    let noFim = 0
    for (let i = 0; i < chegada.length; i++) {
      if (chegada[i] === Infinity || inicio.has(i)) continue
      if (chegada[i] <= 180 && distancias[i] > em3) em3 = distancias[i]
      if (chegada[i] <= fim && distancias[i] > noFim) noFim = distancias[i]
    }
    if (em3 > 0) razoes[nome].push(noFim / em3)
  }
}
console.log(`5. Avanço projetado no fim (10 a 12 h) ÷ em 3 h, cenário provável, ${amostra.length} pares de teste`)
for (const [nome, v] of Object.entries(razoes)) {
  saida.teste5[nome] = { pares: v.length, mediana: q(v, 0.5), q1: q(v, 0.25), q3: q(v, 0.75) }
  console.log(`  ${nome.padEnd(22)} mediana ${q(v, 0.5)?.toFixed(2)} [${q(v, 0.25)?.toFixed(2)}; ${q(v, 0.75)?.toFixed(2)}] (${v.length} pares)`)
}

// ---- 6. fogo que segue ativo ----
const goes = ler(join(TRABALHO, 'goes_casos.json'))
const porId = new Map(casos.map((c) => [c.id, c]))
const ativos = new Set(
  Object.entries(goes)
    .filter(([id, g]) => porId.has(id) && porId.get(id).horas >= 6 && atividadeDoCaso(porId.get(id), g).fracaoAtiva >= 0.5)
    .map(([id]) => id),
)
const equipe = await montarEquipe({ maxHoras: 12 })
console.log(`\n6. Pares longos com fogo ativo no GOES em pelo menos metade das horas (${ativos.size} na amostra do GOES)`)
for (const [nome, ajustes] of Object.entries(AJUSTES)) {
  const r = (await equipe.avaliar({ ajustes, umidadeSerrapilheira: 15 })).filter((x) => ativos.has(x.id))
  const todos = resumir(r)
  const teste = resumir(r.filter((x) => x.inicio >= DESDE))
  saida.teste6[nome] = { todos, teste }
  console.log(
    `  ${nome.padEnd(22)} todos: ${(100 * todos.dentroDoDobro).toFixed(1)}% dentro do dobro, razão ${todos.razaoMediana?.toFixed(2)} (${todos.comCrescimento}) | só teste: ${teste.comCrescimento ? (100 * teste.dentroDoDobro).toFixed(1) : '-'}%, razão ${teste.razaoMediana?.toFixed(2) ?? '-'} (${teste.comCrescimento})`,
  )
}
await equipe.encerrar()
writeFileSync(join(TRABALHO, 'piso_extra.json'), JSON.stringify(saida, null, 1))
