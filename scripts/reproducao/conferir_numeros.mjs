// Refaz, a partir da tabela docs/reproducao/pares_de_teste.csv, os números
// publicados da validação de até 3 h. Não precisa dos dados brutos nem roda o
// motor: lê a tabela e conta. Revisão de 29/11/2026.
//
// Confere sozinho, nos dois recortes: o número de pares, a parcela dentro do
// dobro, a razão mediana e o erro perigoso. A constante, a correlação, a
// direção e o alcance dos cenários adversos são só impressos. Ficam fora da
// tabela, e portanto deste script: os 87% dos cenários adversos (496 pares), o
// horizonte de 6 a 12 h e o intervalo de 95%.
//
// Sai com código 1 se algum número publicado não bater com a tabela, dentro
// do arredondamento do calibracao.json (0,0001 nas frações e 0,001 na razão).
// A mesma conferência roda nos testes (src/reproducao.test.js).
//
// Uso: node scripts/reproducao/conferir_numeros.mjs

import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const calibracao = JSON.parse(readFileSync(join(RAIZ, 'src', 'motor', 'calibracao.json'), 'utf8'))
const [, ...linhas] = readFileSync(join(RAIZ, 'docs', 'reproducao', 'pares_de_teste.csv'), 'utf8').trim().split(/\r?\n/)
const pares = linhas.map((l) => {
  const [evento, inicio, horas, classe, obs, sim, pior, direcao] = l.split(',')
  return { evento, inicio, horas: +horas, classe: +classe, obs: +obs, sim: +sim, pior: +pior, direcao: direcao === '' ? null : +direcao }
})

const CELULA = 111
// o piso de medida publicado é arredondado (377 m); o valor medido é 377,09 m
const PISO = 377.0866602321738
const razao = (r) => Math.max(r.sim, CELULA / 2) / r.obs
const pct = (x) => `${(100 * x).toFixed(1)}%`
const mediana = (v) => [...v].sort((a, b) => a - b)[Math.floor(v.length / 2)]
const eventos = (l) => new Set(l.map((r) => r.evento)).size

function postos(v) {
  const ordem = v.map((x, i) => [x, i]).sort((a, b) => a[0] - b[0])
  const p = new Array(v.length)
  for (let i = 0; i < ordem.length; ) {
    let j = i
    while (j < ordem.length && ordem[j][0] === ordem[i][0]) j++
    for (let k = i; k < j; k++) p[ordem[k][1]] = (i + j - 1) / 2
    i = j
  }
  return p
}
function correlacao(a, b) {
  const ma = a.reduce((s, x) => s + x, 0) / a.length
  const mb = b.reduce((s, x) => s + x, 0) / b.length
  let sab = 0
  let sa = 0
  let sb = 0
  for (let i = 0; i < a.length; i++) {
    sab += (a[i] - ma) * (b[i] - mb)
    sa += (a[i] - ma) ** 2
    sb += (b[i] - mb) ** 2
  }
  return sab / Math.sqrt(sa * sb)
}

const publicado = calibracao.validacao
const divergencias = []
// a negação pega o NaN (valor ausente no calibracao.json ou lista vazia), que
// passaria calado numa comparação com ">"
const confere = (nome, obtido, esperado, casas) => {
  if (!(Math.abs(obtido - esperado) <= 10 ** -casas)) divergencias.push(`${nome}: obtido ${obtido}, publicado ${esperado}`)
}
console.log(`${pares.length} pares curtos de teste, de ${eventos(pares)} eventos`)
for (const [nome, lista, esperado] of [
  ['todos os que cresceram', pares.filter((r) => r.obs >= CELULA), { casos: publicado.casos, dentroDoDobro: publicado.dentroDoDobro, erroPerigoso: publicado.erroPerigoso, razaoMediana: publicado.razaoMediana }],
  ['acima do piso de medida', pares.filter((r) => r.obs >= PISO), publicado.acimaDoPiso],
]) {
  const razoes = lista.map(razao)
  const dobro = razoes.filter((x) => x >= 0.5 && x <= 2).length / lista.length
  const perigoso = razoes.filter((x) => x < 0.5).length / lista.length
  const constante = (m) => lista.filter((r) => m / r.obs >= 0.5 && m / r.obs <= 2).length / lista.length
  const comDirecao = lista.filter((r) => r.direcao != null)
  confere(`${nome}, pares`, lista.length, esperado.casos, 6)
  confere(`${nome}, dentro do dobro`, dobro, esperado.dentroDoDobro, 4)
  confere(`${nome}, razão mediana`, mediana(razoes), esperado.razaoMediana, 3)
  confere(`${nome}, erro perigoso`, perigoso, esperado.erroPerigoso, 4)
  console.log(`\n${nome}: ${lista.length} pares de ${eventos(lista)} eventos (publicado: ${esperado.casos})`)
  console.log(`  dentro do dobro:   ${pct(dobro)} (publicado: ${pct(esperado.dentroDoDobro)})`)
  console.log(`  razão mediana:     ${mediana(razoes).toFixed(3)} (publicado: ${esperado.razaoMediana})`)
  console.log(`  erro perigoso:     ${pct(perigoso)} (publicado: ${pct(esperado.erroPerigoso)})`)
  console.log(`  constante de 377 m: ${pct(constante(PISO))}; de 500 m: ${pct(constante(500))}`)
  console.log(`  correlação de postos (Spearman): ${correlacao(postos(lista.map((r) => r.sim)), postos(lista.map((r) => r.obs))).toFixed(3)}`)
  console.log(`  direção a até 45°: ${pct(comDirecao.filter((r) => r.direcao <= 45).length / comDirecao.length)} de ${comDirecao.length} (ao acaso: 25%)`)
  console.log(`  cenários adversos com a mata a 15% alcançam o observado (só impresso): ${pct(lista.filter((r) => r.pior >= r.obs).length / lista.length)}`)
}

if (divergencias.length) {
  console.error(`\nNÃO CONFERE:\n${divergencias.join('\n')}`)
  process.exit(1)
}
console.log('\nPares, dentro do dobro, razão mediana e erro perigoso conferem com o publicado.')
