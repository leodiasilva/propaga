// Gera os casos de prova de paridade entre o motor do navegador (JS) e a
// cópia em GPU (scripts/gpu/motor_gpu.py).
//
// Para uma amostra de casos reais, grava as entradas exatas do motor (grade,
// altitude, frente, tabelas de minutos por metro por hora, classe e direção) e
// a hora de chegada calculada pelo motor JS. O Python lê tudo, roda a versão
// em GPU e compara.
//
// Uso: node scripts/gpu/despejar_paridade.mjs [--curtos 40] [--longos 20]
// Saída: dados/trabalho/gpu_paridade/

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { umidadeDoCapim } from '../../src/clima.js'
import { simular, VIZINHOS } from '../../src/motor/propagacao.js'
import { comportamento, taxaNaDirecao } from '../../src/motor/taxa.js'
import { carregarCombustivel, climaDoCaso, lerCasos, prepararCaso } from '../calibracao/lib.mjs'

const AQUI = dirname(fileURLToPath(import.meta.url))
const SAIDA = join(AQUI, '..', '..', 'dados', 'trabalho', 'gpu_paridade')
const calibracao = JSON.parse(readFileSync(join(AQUI, '..', '..', 'src', 'motor', 'calibracao.json'), 'utf8'))

const args = Object.fromEntries(
  process.argv.slice(2).reduce((pares, valor, i, lista) => {
    if (valor.startsWith('--')) pares.push([valor.slice(2), lista[i + 1]])
    return pares
  }, []),
)
const N_CURTOS = Number(args.curtos ?? 40)
const N_LONGOS = Number(args.longos ?? 20)
const N_CLASSES = 256
const N_VIZ = VIZINHOS.length

/** As mesmas tabelas que simular() monta por dentro. */
function tabelas(climas, ajustes) {
  const nHoras = climas.length
  const minPorMetro = new Float64Array(nHoras * N_CLASSES * N_VIZ).fill(Infinity)
  const queima = new Uint8Array(nHoras * N_CLASSES)
  climas.forEach((c, hora) => {
    const azimuteCabeca = (((c.ventoDe ?? 0) + 180) * Math.PI) / 180
    for (let classe = 0; classe < N_CLASSES; classe++) {
      const fogo = comportamento(classe, c, ajustes)
      if (!(fogo.cabeca > 0)) continue
      queima[hora * N_CLASSES + classe] = 1
      for (let k = 0; k < N_VIZ; k++) {
        minPorMetro[(hora * N_CLASSES + classe) * N_VIZ + k] = 1 / taxaNaDirecao(fogo, VIZINHOS[k].azimute - azimuteCabeca)
      }
    }
  })
  return { minPorMetro, queima }
}

// amostra estável: a cada passo fixo da lista ordenada
const todos = lerCasos()
const amostra = (lista, n) => lista.filter((_, i) => i % Math.max(1, Math.floor(lista.length / n)) === 0).slice(0, n)
const escolhidos = [
  ...amostra(todos.filter((c) => c.horas <= 3), N_CURTOS),
  ...amostra(todos.filter((c) => c.horas >= 8), N_LONGOS),
]

mkdirSync(SAIDA, { recursive: true })
const combustivel = carregarCombustivel()
const ajustes = calibracao.ajustes
const indice = []
let milissegundosJs = 0
for (const caso of escolhidos) {
  const clima = climaDoCaso(caso)
  const preparo = clima && prepararCaso(caso, combustivel)
  if (!preparo) continue
  const climas = clima.map((c) => ({
    ventoKmh: c.ventoKmh,
    ventoDe: c.ventoDe,
    umidadeCapim: umidadeDoCapim(c.temperatura, c.umidadeRelativa),
    curaCapim: 95,
    umidadeSerrapilheira: 15,
  }))
  const { n, celula, classes, elevacao, frente } = preparo
  const tempoMaximo = caso.horas * 60
  const inicio = performance.now()
  const { chegada } = simular(
    { nx: n, ny: n, celula, classes, ...(elevacao ? { elevacao } : {}) },
    climas,
    frente.map((i) => ({ col: i % n, lin: Math.floor(i / n) })),
    { tempoMaximo, ajustes },
  )
  const ms = performance.now() - inicio
  milissegundosJs += ms
  const { minPorMetro, queima } = tabelas(climas, ajustes)
  const nome = caso.id.replace(/[^0-9A-Za-z_-]/g, '_')
  writeFileSync(join(SAIDA, `${nome}.classes.bin`), Buffer.from(classes.buffer, classes.byteOffset, classes.byteLength))
  if (elevacao) writeFileSync(join(SAIDA, `${nome}.elevacao.bin`), Buffer.from(Float32Array.from(elevacao).buffer))
  writeFileSync(join(SAIDA, `${nome}.frente.bin`), Buffer.from(Int32Array.from(frente).buffer))
  writeFileSync(join(SAIDA, `${nome}.chegada.bin`), Buffer.from(chegada.buffer))
  writeFileSync(join(SAIDA, `${nome}.minpormetro.bin`), Buffer.from(Float32Array.from(minPorMetro).buffer))
  writeFileSync(join(SAIDA, `${nome}.queima.bin`), Buffer.from(queima.buffer))
  indice.push({ nome, n, celula, nHoras: climas.length, tempoMaximo, elevacao: Boolean(elevacao), msJs: ms })
}
writeFileSync(
  join(SAIDA, 'indice.json'),
  JSON.stringify({ nClasses: N_CLASSES, vizinhos: VIZINHOS, casos: indice, milissegundosJs }, null, 1),
)
console.log(`${indice.length} casos gravados; motor JS: ${milissegundosJs.toFixed(0)} ms no total`)
