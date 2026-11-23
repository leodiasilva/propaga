// O avanço observado dos pares é, em boa parte, um piso de medida?
//
// Hipótese (docs/pesquisa/teses-e-artigos.md): o perímetro do Censipam vem
// de focos do VIIRS (pixel de 375 a 800 m), e a incerteza de posição é da
// ordem de 500 m. Se for assim, parte do "avanço" observado é ruído, e não
// depende do intervalo entre as passagens. Quatro testes, critérios fixados
// pela coordenação do projeto antes de medir:
//  1. avanço observado por faixa de intervalo e classe (assinatura de piso:
//     mediana de 6 a 12 h menor que 1,5 vez a de 1 a 2 h);
//  2. nulos do ruído: (a) mata de 1 a 2 h (teto físico de 60 a 120 m);
//     (b) pares em que o GOES não viu fogo em nenhuma hora; (c) pares de
//     menos de 30 min (não há: os pares começam em 1 h);
//  3. no mesmo evento, avanço de cerca de 24 h ÷ avanço de cerca de 12 h
//     (meia-vida curta prevê perto de 1; horas de queima por dia, perto de 2);
//  4. fração dos pares curtos abaixo de 1 e de 2 pisos, e o "dentro do dobro"
//     do teste só com os pares acima de 2 pisos, com os ajustes atuais.
//
// Uso: node scripts/calibracao/piso_de_medida.mjs
// Saída: dados/trabalho/piso_de_medida.json e tabelas no terminal.

import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { CLASSE } from '../../src/motor/parametros.js'
import { montarEquipe, resumir } from './equipe.mjs'
import { atividadeDoCaso, GRUPOS } from './goes_atividade.mjs'
import { carregarCombustivel, lerCasos, prepararCaso } from './lib.mjs'

const AQUI = dirname(fileURLToPath(import.meta.url))
const TRABALHO = join(AQUI, '..', '..', 'dados', 'trabalho')
const calibracao = JSON.parse(readFileSync(join(AQUI, '..', '..', 'src', 'motor', 'calibracao.json'), 'utf8'))
const CELULA = 111
const DESDE = calibracao.validacao.desde

const q = (v, p) => {
  if (!v.length) return null
  const s = [...v].sort((a, b) => a - b)
  return s[Math.min(s.length - 1, Math.floor(p * s.length))]
}
const m = (x) => (x == null ? '-' : `${Math.round(x)}`)
const nomes = Object.fromEntries(Object.entries(CLASSE).map(([n, c]) => [c, n]))
const saida = {}

// ---- avaliação de todos os pares com os ajustes atuais ----
const casos = new Map(lerCasos().map((c) => [c.id, c]))
const equipe = await montarEquipe({ maxHoras: 12 })
const resultados = await equipe.avaliar({ ajustes: calibracao.ajustes, umidadeSerrapilheira: 15 })
await equipe.encerrar()
console.log(`${resultados.length} pares avaliados`)

// ---- 1. avanço observado por faixa de intervalo e classe ----
const FAIXAS = [
  ['1 a 2 h', 1, 2],
  ['2 a 3 h', 2, 3],
  ['3 a 6 h', 3, 6],
  ['6 a 12 h', 6, 12.01],
]
const CLASSES = [['todas', null], ['lavrado', CLASSE.LAVRADO], ['pasto', CLASSE.PASTO], ['floresta', CLASSE.FLORESTA], ['campo úmido', CLASSE.CAMPO_UMIDO]]
saida.teste1 = {}
console.log('\n1. Avanço observado (m) nos pares que cresceram: mediana [q1; q3], % que cresceu')
for (const [nomeClasse, classe] of CLASSES) {
  const linha = {}
  for (const [nomeFaixa, a, b] of FAIXAS) {
    const todos = resultados.filter((r) => r.horas >= a && r.horas < b && (classe == null || r.classe === classe))
    const cresceu = todos.filter((r) => r.avancoObs >= CELULA).map((r) => r.avancoObs)
    linha[nomeFaixa] = { pares: todos.length, cresceu: todos.length ? cresceu.length / todos.length : null, q1: q(cresceu, 0.25), mediana: q(cresceu, 0.5), q3: q(cresceu, 0.75) }
  }
  const razao = linha['6 a 12 h'].mediana / linha['1 a 2 h'].mediana
  linha.razao6a12sobre1a2 = razao
  saida.teste1[nomeClasse] = linha
  console.log(
    `  ${nomeClasse.padEnd(12)} ` +
      FAIXAS.map(([f]) => `${f}: ${m(linha[f].mediana)} [${m(linha[f].q1)}; ${m(linha[f].q3)}] ${Math.round(100 * (linha[f].cresceu ?? 0))}% (${linha[f].pares})`).join(' | ') +
      ` | razão 6-12/1-2: ${razao.toFixed(2)} ${razao < 1.5 ? '→ assinatura de piso' : ''}`,
  )
}

// ---- 2. nulos do ruído ----
const resumo = (v) => ({ n: v.length, mediana: q(v, 0.5), p90: q(v, 0.9) })
saida.teste2 = {}
const mata12 = resultados.filter((r) => r.classe === CLASSE.FLORESTA && r.horas >= 1 && r.horas < 2)
saida.teste2.mata1a2h = {
  cresceram: resumo(mata12.filter((r) => r.avancoObs >= CELULA).map((r) => r.avancoObs)),
  todos: resumo(mata12.map((r) => r.avancoObs)),
}
let goes = null
const arqGoes = join(TRABALHO, 'goes_casos.json')
if (existsSync(arqGoes)) goes = JSON.parse(readFileSync(arqGoes, 'utf8'))
const naoViu = []
if (goes) {
  for (const r of resultados) {
    const g = goes[r.id]
    const caso = casos.get(r.id)
    if (!g || !caso) continue
    if (atividadeDoCaso(caso, g).grupo === GRUPOS.NAO_VIU) naoViu.push(r)
  }
}
saida.teste2.goesNaoViu = {
  cresceram: resumo(naoViu.filter((r) => r.avancoObs >= CELULA).map((r) => r.avancoObs)),
  todos: resumo(naoViu.map((r) => r.avancoObs)),
}
saida.teste2.menosDe30min = 'não há pares: o menor intervalo entre passagens nos casos é de 1 h'
console.log('\n2. Nulos do ruído: avanço observado (m), mediana e percentil 90')
for (const [nome, g] of Object.entries(saida.teste2)) {
  if (typeof g === 'string') console.log(`  ${nome}: ${g}`)
  else console.log(`  ${nome}: os que cresceram n=${g.cresceram.n} mediana ${m(g.cresceram.mediana)} p90 ${m(g.cresceram.p90)} | todos n=${g.todos.n} mediana ${m(g.todos.mediana)} p90 ${m(g.todos.p90)}`)
}

// ---- 3. avanço de cerca de 24 h contra o de cerca de 12 h, no mesmo evento ----
const porEvento = new Map()
for (const c of casos.values()) {
  if (!porEvento.has(c.idEvento)) porEvento.set(c.idEvento, [])
  porEvento.get(c.idEvento).push(c)
}
const combustivel = carregarCombustivel()
const razoes = []
for (const lista of porEvento.values()) {
  lista.sort((a, b) => (a.inicio < b.inicio ? -1 : 1))
  for (let i = 0; i + 1 < lista.length; i++) {
    const a = lista[i]
    const b = lista[i + 1]
    if (a.fim !== b.inicio || a.horas < 10 || b.horas < 10) continue
    const p12 = prepararCaso(a, combustivel)
    const p24 = prepararCaso({ ...a, fim: b.fim, horas: a.horas + b.horas, geometriaFim: b.geometriaFim }, combustivel)
    if (!p12 || !p24 || p12.avancoObs < CELULA) continue
    razoes.push({ avanco12: p12.avancoObs, avanco24: p24.avancoObs, razao: p24.avancoObs / p12.avancoObs })
  }
}
saida.teste3 = {
  cadeias: razoes.length,
  razaoMediana: q(razoes.map((r) => r.razao), 0.5),
  q1: q(razoes.map((r) => r.razao), 0.25),
  q3: q(razoes.map((r) => r.razao), 0.75),
  avanco12Mediano: q(razoes.map((r) => r.avanco12), 0.5),
  avanco24Mediano: q(razoes.map((r) => r.avanco24), 0.5),
}
console.log(
  `\n3. Mesmo evento, ~24 h ÷ ~12 h: ${razoes.length} cadeias; razão mediana ${saida.teste3.razaoMediana?.toFixed(2)} [${saida.teste3.q1?.toFixed(2)}; ${saida.teste3.q3?.toFixed(2)}]; avanço mediano ${m(saida.teste3.avanco12Mediano)} m em ~12 h e ${m(saida.teste3.avanco24Mediano)} m em ~24 h`,
)

// ---- 4. sensibilidade ao piso ----
const pisos = { 'mata de 1 a 2 h': saida.teste2.mata1a2h.cresceram.mediana, 'GOES não viu': saida.teste2.goesNaoViu.cresceram.mediana }
saida.teste4 = {}
console.log('\n4. Pares curtos (até 3 h) que cresceram: fração abaixo de 1 e de 2 pisos; dentro do dobro no teste só acima de 2 pisos')
for (const [nomePiso, piso] of Object.entries(pisos)) {
  if (!piso) continue
  const linha = {}
  for (const [periodo, filtro] of [
    ['treino', (r) => r.inicio < DESDE],
    ['teste', (r) => r.inicio >= DESDE],
  ]) {
    const curtos = resultados.filter((r) => r.horas <= 3 && r.avancoObs >= CELULA && filtro(r))
    linha[periodo] = {
      pares: curtos.length,
      abaixo1: curtos.filter((r) => r.avancoObs < piso).length / curtos.length,
      abaixo2: curtos.filter((r) => r.avancoObs < 2 * piso).length / curtos.length,
    }
  }
  const testeAcima = resultados.filter((r) => r.horas <= 3 && r.inicio >= DESDE && r.avancoObs >= 2 * piso)
  const todosTeste = resultados.filter((r) => r.horas <= 3 && r.inicio >= DESDE)
  linha.dentroDoDobroTodos = resumir(todosTeste).dentroDoDobro
  linha.dentroDoDobroAcima2 = resumir(testeAcima).dentroDoDobro
  linha.razaoAcima2 = resumir(testeAcima).razaoMediana
  linha.paresAcima2 = resumir(testeAcima).comCrescimento
  saida.teste4[nomePiso] = { piso, ...linha }
  console.log(
    `  piso ${nomePiso} (${m(piso)} m): treino ${Math.round(100 * linha.treino.abaixo1)}% abaixo de 1 piso, ${Math.round(100 * linha.treino.abaixo2)}% abaixo de 2 | teste ${Math.round(100 * linha.teste.abaixo1)}% e ${Math.round(100 * linha.teste.abaixo2)}% | dentro do dobro no teste: todos ${(100 * linha.dentroDoDobroTodos).toFixed(1)}%, só acima de 2 pisos ${(100 * linha.dentroDoDobroAcima2).toFixed(1)}% (${linha.paresAcima2} pares, razão ${linha.razaoAcima2?.toFixed(2)})`,
  )
}
writeFileSync(join(TRABALHO, 'piso_de_medida.json'), JSON.stringify(saida, null, 1))
