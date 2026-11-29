// Quanto a medida "dentro do dobro" distingue o motor de uma previsão sem
// modelo (revisão de 29/11/2026). Nos pares curtos de teste, compara o motor
// adotado com uma constante: prever sempre o mesmo avanço, igual ao piso de
// medida (dados/trabalho/piso_de_medida.json) ou a 500 m.
//
// Conta também os eventos distintos por trás dos pares e dá o intervalo de 95%
// do "dentro do dobro" por reamostragem dos eventos (os pares de um mesmo
// evento não são independentes).
//
// Uso: node scripts/calibracao/linha_de_base_constante.mjs
// Saída: dados/trabalho/linha_de_base_constante.json e tabela no terminal.

import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { montarEquipe } from './equipe.mjs'

const AQUI = dirname(fileURLToPath(import.meta.url))
const TRABALHO = join(AQUI, '..', '..', 'dados', 'trabalho')
const ler = (f) => JSON.parse(readFileSync(f, 'utf8'))
const calibracao = ler(join(AQUI, '..', '..', 'src', 'motor', 'calibracao.json'))
const PISO = ler(join(TRABALHO, 'piso_de_medida.json')).teste2.mata1a2h.cresceram.mediana
const CELULA = 111
const REAMOSTRAGENS = 4000

const evento = (r) => r.id.split('_')[0]
const noDobro = (x) => x >= 0.5 && x <= 2
const doMotor = (r) => Math.max(r.avancoSim, CELULA / 2) / r.avancoObs
const fracao = (lista, razao) => lista.filter((r) => noDobro(razao(r))).length / lista.length

/** Intervalo de 95% por reamostragem dos eventos, com semente fixa. */
function intervaloPorEvento(lista, razao) {
  const grupos = new Map()
  for (const r of lista) grupos.set(evento(r), [...(grupos.get(evento(r)) ?? []), r])
  const chaves = [...grupos.keys()]
  let semente = 12345
  const sorteio = () => (semente = (semente * 1664525 + 1013904223) >>> 0) / 2 ** 32
  const valores = []
  for (let b = 0; b < REAMOSTRAGENS; b++) {
    const amostra = []
    for (let i = 0; i < chaves.length; i++) amostra.push(...grupos.get(chaves[Math.floor(sorteio() * chaves.length)]))
    valores.push(fracao(amostra, razao))
  }
  valores.sort((a, b) => a - b)
  return [valores[Math.floor(0.025 * REAMOSTRAGENS)], valores[Math.floor(0.975 * REAMOSTRAGENS)]]
}

const equipe = await montarEquipe({ de: calibracao.validacao.desde, maxHoras: calibracao.validacao.maxHoras })
const resultados = await equipe.avaliar({ ajustes: calibracao.ajustes, umidadeSerrapilheira: calibracao.umidadeSerrapilheira })
await equipe.encerrar()

const recortes = {
  'todos os pares que cresceram': resultados.filter((r) => r.avancoObs >= CELULA),
  'acima do piso de medida': resultados.filter((r) => r.avancoObs >= PISO),
}
const pct = (x) => `${(100 * x).toFixed(1)}%`
const saida = { piso: PISO, pares: resultados.length, eventos: new Set(resultados.map(evento)).size, recortes: {} }
console.log(`piso de medida: ${Math.round(PISO)} m; ${saida.pares} pares curtos de teste, de ${saida.eventos} eventos`)
for (const [nome, lista] of Object.entries(recortes)) {
  const constante = (metros) => fracao(lista, (r) => metros / r.avancoObs)
  const r = {
    pares: lista.length,
    eventos: new Set(lista.map(evento)).size,
    motor: fracao(lista, doMotor),
    motorIntervalo95: intervaloPorEvento(lista, doMotor),
    constanteNoPiso: constante(PISO),
    constante500m: constante(500),
  }
  saida.recortes[nome] = r
  console.log(`\n${nome}: ${r.pares} pares de ${r.eventos} eventos`)
  console.log(`  motor adotado:            ${pct(r.motor)} (95% por evento: ${pct(r.motorIntervalo95[0])} a ${pct(r.motorIntervalo95[1])})`)
  console.log(`  constante de ${Math.round(PISO)} m:       ${pct(r.constanteNoPiso)}`)
  console.log(`  constante de 500 m:       ${pct(r.constante500m)}`)
}
writeFileSync(join(TRABALHO, 'linha_de_base_constante.json'), JSON.stringify(saida, null, 1))
