// Validação das projeções de 6 e 12 h com o GOES-East.
//
// Os pares longos de passagens do Censipam (6 a 12 h) não medem velocidade:
// entre uma passagem e outra o fogo pode ter apagado, parado à noite ou sido
// combatido. O GOES vê a região a cada 10 min (2 km); com uma imagem por hora,
// separa os casos em que o fogo continuou ativo até a segunda passagem.
//
// Mede o acerto do motor com os ajustes em uso (src/motor/calibracao.json),
// sem mudar nada, em cada grupo, e nos casos que pararam antes do fim
// simulando só o tempo em que o GOES ainda via fogo.
//
// Entrada: dados/trabalho/goes_casos.json (scripts/goes/series_goes.py).
// Saída: dados/trabalho/validacao_longos.json e resumo no terminal.
//
// Uso: node scripts/calibracao/validar_longos.mjs [--processos 4]

import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { createInterface } from 'node:readline'
import { createReadStream } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { Worker } from 'node:worker_threads'
import { VARIACOES } from '../../src/cenarios.js'
import { CLASSE } from '../../src/motor/parametros.js'
import { resumir } from './equipe.mjs'
import { GRUPOS, atividadeDoCaso } from './goes_atividade.mjs'
import { carregarCombustivel } from './lib.mjs'

const AQUI = dirname(fileURLToPath(import.meta.url))
const TRABALHO = join(AQUI, '..', '..', 'dados', 'trabalho')
const calibracao = JSON.parse(readFileSync(join(AQUI, '..', '..', 'src', 'motor', 'calibracao.json'), 'utf8'))
const goes = JSON.parse(readFileSync(join(TRABALHO, 'goes_casos.json'), 'utf8'))
const args = Object.fromEntries(
  process.argv.slice(2).reduce((pares, v, i, l) => (v.startsWith('--') && pares.push([v.slice(2), l[i + 1]]), pares), []),
)
const PROCESSOS = Number(args.processos ?? 4)
const CELULA = 111
const relogio = Date.now()
const segundos = () => ((Date.now() - relogio) / 1000).toFixed(0)

// 1. classifica os casos e monta as linhas a simular
const atividade = {}
const linhas = []
const leitor = createInterface({ input: createReadStream(join(TRABALHO, 'casos.ndjson')), crlfDelay: Infinity })
for await (const linha of leitor) {
  if (!linha) continue
  const id = linha.slice(7, linha.indexOf('"', 7))
  if (!(id in goes)) continue
  const caso = JSON.parse(linha)
  if (caso.horas < 6) continue
  const a = atividadeDoCaso(caso, goes[id])
  atividade[id] = a
  linhas.push(linha)
  // o mesmo caso, simulado só pelo tempo em que o GOES via fogo
  if (a.grupo === GRUPOS.PAROU && a.horasAtivas < caso.horas) {
    linhas.push(JSON.stringify({ ...caso, id: `${id}#ativo`, horas: a.horasAtivas }))
  }
}
console.log(`${Object.keys(atividade).length} casos longos com série do GOES (${segundos()} s)`)

// 2. prepara os casos nos processos de trabalho da calibração, sem reimplementar nada
const { meta, grade, altitude, derrubada } = carregarCombustivel()
const compartilhar = (arr, Tipo) => {
  if (!arr) return null
  const sab = new SharedArrayBuffer(arr.byteLength)
  new Tipo(sab).set(arr)
  return sab
}
const dados = {
  meta,
  grade: compartilhar(grade, Uint8Array),
  altitude: compartilhar(altitude, Float32Array),
  derrubada: compartilhar(derrubada, Uint16Array),
}
const trabalhadores = Array.from({ length: PROCESSOS }, () => new Worker(join(AQUI, 'trabalhador.mjs'), { workerData: dados }))
const resposta = (t, tipo) =>
  new Promise((ok, falha) => {
    const ouvir = (m) => m.tipo === tipo && (t.off('message', ouvir), ok(m))
    t.on('message', ouvir)
    t.once('error', falha)
  })
await Promise.all(
  trabalhadores.map((t, i) => {
    const espera = resposta(t, 'preparado')
    t.postMessage({ tipo: 'casos', linhas: linhas.filter((_, j) => j % PROCESSOS === i) })
    return espera
  }),
)
console.log(`casos preparados (${segundos()} s)`)
let pedido = 0
async function avaliar(parametros) {
  const meu = ++pedido
  const partes = await Promise.all(
    trabalhadores.map((t) => {
      const espera = resposta(t, 'resultado')
      t.postMessage({ tipo: 'avaliar', pedido: meu, parametros })
      return espera
    }),
  )
  return partes.flatMap((p) => p.resultados)
}

// mesmos parâmetros do número da tela (62% nos pares de até 3 h)
const parametros = { ajustes: calibracao.ajustes, umidadeSerrapilheira: calibracao.umidadeSerrapilheira }
const provavel = await avaliar(parametros)
console.log(`provável avaliado (${segundos()} s)`)
const pior = await avaliar({ ...parametros, variacoes: VARIACOES })
console.log(`pior caso avaliado (${segundos()} s)`)
await Promise.all(trabalhadores.map((t) => t.terminate()))

// 3. resume
const nomes = Object.fromEntries(Object.entries(CLASSE).map(([n, c]) => [c, n]))
const piorPorId = new Map(pior.map((r) => [r.id, r]))
const mediana = (v) => (v.length ? [...v].sort((a, b) => a - b)[Math.floor(v.length / 2)] : null)

function bloco(lista) {
  const r = resumir(lista)
  const cresceu = lista.filter((x) => x.avancoObs >= CELULA)
  const cobre = cresceu.filter((x) => (piorPorId.get(x.id)?.avancoSim ?? 0) >= x.avancoObs).length
  return {
    casos: r.casos,
    comCrescimento: r.comCrescimento,
    dentroDoDobro: r.dentroDoDobro,
    razaoMediana: r.razaoMediana,
    erroDirecaoMediano: r.erroDirecaoMediano,
    // velocidade observada: avanço máximo dividido pelo tempo simulado
    velocidadeObsMediana: mediana(cresceu.map((x) => x.avancoObs / (x.horas * 60))),
    velocidadeSimMediana: mediana(cresceu.map((x) => x.avancoSim / (x.horas * 60))),
    piorCasoCobre: cresceu.length ? cobre / cresceu.length : null,
  }
}
function comClasses(lista) {
  const saida = { geral: bloco(lista) }
  for (const c of [CLASSE.LAVRADO, CLASSE.PASTO, CLASSE.FLORESTA]) {
    saida[nomes[c]] = bloco(lista.filter((x) => x.classe === c))
  }
  return saida
}

const inteiros = provavel.filter((r) => !r.id.includes('#'))
const truncados = provavel.filter((r) => r.id.endsWith('#ativo'))
const grupoDe = (r) => atividade[r.id.split('#')[0]].grupo
const relatorio = {
  data: new Date().toISOString(),
  parametros: 'src/motor/calibracao.json (variante B, mata 15%), sem mudança',
  referenciaCurtos: { maxHoras: 3, dentroDoDobro: calibracao.validacao.dentroDoDobro, razaoMediana: calibracao.validacao.razaoMediana },
  contagem: Object.fromEntries(Object.values(GRUPOS).map((g) => [g, Object.values(atividade).filter((a) => a.grupo === g).length])),
  todosLongos: comClasses(inteiros),
  porGrupo: Object.fromEntries(Object.values(GRUPOS).map((g) => [g, comClasses(inteiros.filter((r) => grupoDe(r) === g))])),
  // ativo até o fim e com fogo em pelo menos metade das horas
  ativoContinuo: comClasses(
    inteiros.filter((r) => grupoDe(r) === GRUPOS.ATIVO && atividade[r.id].fracaoAtiva >= 0.5),
  ),
  paradosSoTempoAtivo: comClasses(truncados),
  // a validação de 6 e 12 h: ativos com o intervalo inteiro, parados com o tempo ativo
  validacaoLonga: comClasses([
    ...inteiros.filter((r) => grupoDe(r) === GRUPOS.ATIVO),
    ...truncados,
    ...inteiros.filter((r) => grupoDe(r) === GRUPOS.PAROU && !truncados.some((t) => t.id === `${r.id}#ativo`)),
  ]),
  porIntervalo: {},
  porPeriodo: {},
}
for (const [nome, de, ate] of [
  ['6 a 9 h', 6, 9],
  ['9 a 12,5 h', 9, 12.5],
]) {
  const lista = inteiros.filter((r) => r.horas >= de && r.horas < ate)
  relatorio.porIntervalo[nome] = {
    todos: bloco(lista),
    ativoAteOFim: bloco(lista.filter((r) => grupoDe(r) === GRUPOS.ATIVO)),
  }
}
const desde = calibracao.validacao.desde
for (const [nome, f] of [
  ['antes de ' + desde, (r) => r.inicio < desde],
  ['desde ' + desde, (r) => r.inicio >= desde],
]) {
  relatorio.porPeriodo[nome] = {
    todos: bloco(inteiros.filter(f)),
    ativoAteOFim: bloco(inteiros.filter((r) => f(r) && grupoDe(r) === GRUPOS.ATIVO)),
  }
}

writeFileSync(join(TRABALHO, 'validacao_longos.json'), JSON.stringify({ relatorio, atividade }, null, 1))
const linha = (nome, b) =>
  console.log(
    `${nome.padEnd(40)} | ${String(b.comCrescimento).padStart(5)} | dobro ${(100 * (b.dentroDoDobro ?? 0)).toFixed(0).padStart(3)}% | ` +
      `razão ${b.razaoMediana?.toFixed(2)} | v.obs ${b.velocidadeObsMediana?.toFixed(2)} m/min | pior cobre ${(100 * (b.piorCasoCobre ?? 0)).toFixed(0)}%`,
  )
console.log(relatorio.contagem)
linha('todos os longos', relatorio.todosLongos.geral)
for (const [g, b] of Object.entries(relatorio.porGrupo)) linha(g, b.geral)
linha('ativo contínuo (>= metade das horas)', relatorio.ativoContinuo.geral)
linha('parados, só o tempo ativo', relatorio.paradosSoTempoAtivo.geral)
linha('validação longa (ativos + parados ajustados)', relatorio.validacaoLonga.geral)
for (const c of ['LAVRADO', 'PASTO', 'FLORESTA']) {
  linha(`  todos, ${c}`, relatorio.todosLongos[c])
  linha(`  ativo até o fim, ${c}`, relatorio.porGrupo[GRUPOS.ATIVO][c])
}
for (const [n, b] of Object.entries(relatorio.porIntervalo)) {
  linha(`${n}: todos`, b.todos)
  linha(`${n}: ativo até o fim`, b.ativoAteOFim)
}
for (const [n, b] of Object.entries(relatorio.porPeriodo)) {
  linha(`${n}: todos`, b.todos)
  linha(`${n}: ativo até o fim`, b.ativoAteOFim)
}
console.log(`pronto em ${segundos()} s`)
