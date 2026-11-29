// Discriminação e direção do motor, duas medidas que uma previsão constante
// não ganha (revisão de 29/11/2026). Nos pares curtos de teste, com os ajustes
// adotados:
//   A. correlação de postos de Spearman entre avanço simulado e observado
//      (postos médios nos empates), em quatro recortes, com intervalo de 95%
//      por reamostragem dos eventos (os pares de um evento não são independentes);
//   B. os pares em três terços pelo avanço simulado, com a mediana do simulado
//      e do observado em cada terço;
//   C. direção: fração de pares com erroDirecao <= 45 e <= 90 graus (entre os
//      que cresceram e têm erroDirecao), ao lado do esperado ao acaso.
//
// erroDirecao (lib.mjs, linha 374-382): diferença angular, de 0 a 180 graus,
// entre a direção do centroide observado e a do centroide simulado, ambas
// medidas a partir do centroide da frente inicial; é null quando não há célula
// observada nova ou simulada nova. Se a direção fosse ao acaso (uniforme de
// 0 a 180) o esperado seria 25% até 45 graus e 50% até 90 graus.
//
// Uso: node scripts/calibracao/discriminacao.mjs
// Saída: dados/trabalho/discriminacao.json e tabelas no terminal.

import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { montarEquipe } from './equipe.mjs'
import { CLASSE } from '../../src/motor/parametros.js'

const AQUI = dirname(fileURLToPath(import.meta.url))
const TRABALHO = join(AQUI, '..', '..', 'dados', 'trabalho')
const ler = (f) => JSON.parse(readFileSync(f, 'utf8'))
const calibracao = ler(join(AQUI, '..', '..', 'src', 'motor', 'calibracao.json'))
const PISO = ler(join(TRABALHO, 'piso_de_medida.json')).teste2.mata1a2h.cresceram.mediana
const CELULA = 111
const REAMOSTRAGENS = 4000
const MIN_CLASSE = 30

const evento = (r) => r.id.split('_')[0]
const pct = (x) => `${(100 * x).toFixed(1)}%`
const num = (x, d = 3) => (Number.isFinite(x) ? x.toFixed(d) : 'n/d')
const mediana = (v) => {
  const o = [...v].sort((a, b) => a - b)
  const m = o.length >> 1
  return o.length % 2 ? o[m] : (o[m - 1] + o[m]) / 2
}

/** Postos de 1 a n, médios nos empates. */
function postos(v) {
  const idx = v.map((x, i) => i).sort((a, b) => v[a] - v[b])
  const p = new Array(v.length)
  for (let i = 0; i < idx.length; ) {
    let j = i
    while (j + 1 < idx.length && v[idx[j + 1]] === v[idx[i]]) j++
    const medio = (i + j) / 2 + 1
    for (let k = i; k <= j; k++) p[idx[k]] = medio
    i = j + 1
  }
  return p
}

function pearson(x, y) {
  const n = x.length
  const mx = x.reduce((a, b) => a + b, 0) / n
  const my = y.reduce((a, b) => a + b, 0) / n
  let sxy = 0, sxx = 0, syy = 0
  for (let i = 0; i < n; i++) {
    sxy += (x[i] - mx) * (y[i] - my)
    sxx += (x[i] - mx) ** 2
    syy += (y[i] - my) ** 2
  }
  return sxx && syy ? sxy / Math.sqrt(sxx * syy) : NaN
}

const spearman = (lista) => pearson(postos(lista.map((r) => r.avancoSim)), postos(lista.map((r) => r.avancoObs)))

/** Intervalo de 95% por reamostragem dos eventos, com semente fixa. */
function intervaloPorEvento(lista, estatistica) {
  const grupos = new Map()
  for (const r of lista) grupos.set(evento(r), [...(grupos.get(evento(r)) ?? []), r])
  const chaves = [...grupos.keys()]
  let semente = 12345
  const sorteio = () => (semente = (semente * 1664525 + 1013904223) >>> 0) / 2 ** 32
  const valores = []
  for (let b = 0; b < REAMOSTRAGENS; b++) {
    const amostra = []
    for (let i = 0; i < chaves.length; i++) amostra.push(...grupos.get(chaves[Math.floor(sorteio() * chaves.length)]))
    const v = estatistica(amostra)
    if (Number.isFinite(v)) valores.push(v)
  }
  valores.sort((a, b) => a - b)
  return [valores[Math.floor(0.025 * valores.length)], valores[Math.floor(0.975 * valores.length)]]
}

const equipe = await montarEquipe({ de: calibracao.validacao.desde, maxHoras: calibracao.validacao.maxHoras })
const resultados = await equipe.avaliar({ ajustes: calibracao.ajustes, umidadeSerrapilheira: calibracao.umidadeSerrapilheira })
await equipe.encerrar()

const todos = resultados.filter((r) => r.avancoObs >= CELULA)
const acima = resultados.filter((r) => r.avancoObs >= PISO)
const nEventos = (l) => new Set(l.map(evento)).size
const nomesClasse = { [CLASSE.LAVRADO]: 'lavrado', [CLASSE.FLORESTA]: 'floresta', [CLASSE.PASTO]: 'pasto' }

console.log(`piso de medida: ${Math.round(PISO)} m; ${resultados.length} pares curtos de teste`)
console.log(`pares com avancoObs >= ${CELULA}: ${todos.length} (esperado 871); acima do piso: ${acima.length} (esperado 469)`)

// ---- A. Spearman
const recortesA = { 'todos (>= 111 m)': todos, 'acima do piso': acima }
for (const [cod, nome] of Object.entries(nomesClasse)) {
  const l = todos.filter((r) => r.classe === Number(cod))
  if (l.length >= MIN_CLASSE) recortesA[`todos, classe ${nome}`] = l
  else console.log(`(classe ${nome} ignorada: ${l.length} pares < ${MIN_CLASSE})`)
}
const saida = { piso: PISO, celula: CELULA, pares: resultados.length, spearman: {}, tercos: {}, direcao: {} }
console.log('\nA. Correlação de postos de Spearman (avanço simulado x observado)')
console.log('recorte'.padEnd(26) + 'pares'.padStart(7) + 'eventos'.padStart(9) + 'rho'.padStart(8) + '   IC95% por evento')
for (const [nome, l] of Object.entries(recortesA)) {
  const rho = spearman(l)
  const ic = intervaloPorEvento(l, spearman)
  saida.spearman[nome] = { pares: l.length, eventos: nEventos(l), rho, ic95: ic }
  console.log(nome.padEnd(26) + String(l.length).padStart(7) + String(nEventos(l)).padStart(9) + num(rho).padStart(8) + `   ${num(ic[0])} a ${num(ic[1])}`)
}

// ---- B. Terços pelo avanço simulado
console.log('\nB. Terços pelo avanço simulado (medianas em metros)')
for (const [nome, l] of Object.entries({ 'todos (>= 111 m)': todos, 'acima do piso': acima })) {
  const o = [...l].sort((a, b) => a.avancoSim - b.avancoSim)
  const n = o.length
  const cortes = [0, Math.round(n / 3), Math.round((2 * n) / 3), n]
  saida.tercos[nome] = []
  console.log(`${nome}: ${n} pares`)
  console.log('  terço'.padEnd(10) + 'pares'.padStart(7) + 'mediana simulado'.padStart(20) + 'mediana observado'.padStart(21))
  for (let t = 0; t < 3; t++) {
    const parte = o.slice(cortes[t], cortes[t + 1])
    const linha = { terco: t + 1, pares: parte.length, medianaSim: mediana(parte.map((r) => r.avancoSim)), medianaObs: mediana(parte.map((r) => r.avancoObs)) }
    saida.tercos[nome].push(linha)
    console.log(`  ${['menor', 'médio', 'maior'][t]}`.padEnd(10) + String(linha.pares).padStart(7) + Math.round(linha.medianaSim).toString().padStart(20) + Math.round(linha.medianaObs).toString().padStart(21))
  }
}

// ---- C. Direção
const comDir = (l) => l.filter((r) => r.erroDirecao != null)
const recortesC = {
  'todos (>= 111 m)': comDir(todos),
  'acima do piso': comDir(acima),
  'só lavrado acima do piso': comDir(acima.filter((r) => r.classe === CLASSE.LAVRADO)),
}
console.log('\nC. Direção (erroDirecao em graus, 0 a 180; ao acaso: 25% <= 45 e 50% <= 90)')
console.log('recorte'.padEnd(28) + 'pares'.padStart(7) + 'eventos'.padStart(9) + '   <= 45 graus (IC95%)'.padEnd(30) + '<= 90 graus (IC95%)')
for (const [nome, l] of Object.entries(recortesC)) {
  const f45 = (x) => x.filter((r) => r.erroDirecao <= 45).length / x.length
  const f90 = (x) => x.filter((r) => r.erroDirecao <= 90).length / x.length
  const i45 = intervaloPorEvento(l, f45)
  const i90 = intervaloPorEvento(l, f90)
  saida.direcao[nome] = { pares: l.length, eventos: nEventos(l), ate45: f45(l), ate45Ic95: i45, ate90: f90(l), ate90Ic95: i90, acaso45: 0.25, acaso90: 0.5 }
  console.log(
    nome.padEnd(28) + String(l.length).padStart(7) + String(nEventos(l)).padStart(9) +
      `   ${pct(f45(l))} (${pct(i45[0])} a ${pct(i45[1])})`.padEnd(30) +
      `${pct(f90(l))} (${pct(i90[0])} a ${pct(i90[1])})`,
  )
}
console.log('ao acaso'.padEnd(28) + ''.padStart(16) + '   25.0%'.padEnd(30) + '50.0%')

writeFileSync(join(TRABALHO, 'discriminacao.json'), JSON.stringify(saida, null, 1))
