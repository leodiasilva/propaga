// Diagnóstico da medida agregada da reconstituição: por que a razão "área nova
// simulada ÷ observada" (mediana 0,32× e 0,51×) vai no sentido oposto da
// validação longa da calibração (simulado ÷ observado de 2,87 e 6,65, em
// avanço da cabeça)?
//
// Na mesma amostra sorteada (semente fixa), mede por intervalo entre passagens:
//   1. a parcela das células novas observadas que (a) não é combustível na grade,
//      (b) não encosta no perímetro anterior (folga de 2 células: ignição nova
//      ou salto) e (c) fica fora de um setor de 45 graus para cada lado da
//      direção do vento, a partir do centro do já queimado;
//   1b. (hipótese do ruído de posição do VIIRS, ~500 m ou 4 a 5 células) a parcela das
//      células novas a até 5 células do perímetro anterior, separada em "a favor do
//      vento" (dentro do setor) e "resto", e a razão da reconstituição contando só o que
//      está além de 5 células do perímetro anterior, no observado e no simulado;
//   2. as mesmas razões em três medidas, nos mesmos segmentos: a reconstituição
//      (área nova dentro do domínio), a corrida SEM domínio medida em área
//      (como a calibração mede a área) e em avanço da cabeça (como a calibração
//      mede o avanço), com o fogo típico e o livre.
//
// Só leitura da calibração (`scripts/calibracao/lib.mjs`). Guarda no disco as
// passagens e o clima de cada evento (`dados/trabalho/diagnostico_cache/`).
//
// Uso:  node scripts/reconstituicao/diagnostico_agregada.mjs [eventos = 300] [semente = 20261122] [segmentos por evento = 4]
// Saída: dados/trabalho/diagnostico_agregada.json

import { execSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { sortear, quantil } from '../../src/reconstituicao/agregada.js'
import { buscarClimaPassado, buscarMataNaData, climasAPartirDe } from '../../src/reconstituicao/clima_passado.js'
import { ventoMedioDe } from '../../src/clima.js'
import { corridaPorPassagem } from '../../src/reconstituicao/corrida.js'
import { dominioDoEvento } from '../../src/reconstituicao/dominio.js'
import { escolherJanela } from '../../src/reconstituicao/janela.js'
import { agruparObservacoes } from '../../src/reconstituicao/observacoes.js'
import { observacaoDeCadaCelula } from '../../src/reconstituicao/observado.js'
import { buscarPassagens } from '../../src/reconstituicao/passagens.js'
import { CURA_DO_CAPIM, semDecaimento } from '../../src/reconstituicao/reconstituir.js'
import { CLASSE } from '../../src/motor/parametros.js'
import { centroDasGeometrias } from '../../src/rasterizar.js'
import { avaliar, carregarCombustivel, mapaDeDistancias, prepararCaso } from '../calibracao/lib.mjs'
import { lerAjustes, recortarJanela } from './lib.mjs'

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const CATALOGO = join(RAIZ, 'public', 'dados', 'reconstituicao', 'catalogo.json')
const CACHE = join(RAIZ, 'dados', 'trabalho', 'diagnostico_cache')
const SAIDA = join(RAIZ, 'dados', 'trabalho', 'diagnostico_agregada.json')
const HORA = 3600000

const quantos = Number(process.argv[2] ?? 300)
const semente = Number(process.argv[3] ?? 20261122)
const maxSegmentos = Number(process.argv[4] ?? 4)

const original = globalThis.fetch
globalThis.fetch = (url, opcoes) => original(url, { signal: AbortSignal.timeout(60000), ...opcoes })

mkdirSync(CACHE, { recursive: true })
const combustivel = carregarCombustivel()
const semLinhas = { ...combustivel, linhas: undefined }
// os ajustes de uma versão do calibracao.json (AJUSTES_COMMIT=8d3bc16, por exemplo), para os
// números não se misturarem com uma recalibração em andamento; sem isso, vale o arquivo atual
const AJUSTES_COMMIT = process.env.AJUSTES_COMMIT ?? 'atual'
const ajustesTipico =
  AJUSTES_COMMIT === 'atual'
    ? lerAjustes()
    : JSON.parse(execSync(`git show ${AJUSTES_COMMIT}:src/motor/calibracao.json`, { cwd: RAIZ, encoding: 'utf8' })).ajustes
const ajustesLivre = semDecaimento(ajustesTipico)
const catalogo = JSON.parse(readFileSync(CATALOGO, 'utf8'))
const ids = sortear(catalogo.eventos.map((e) => e[0]), quantos, semente)

/** Passagens, clima e mata do evento, do disco ou da rede (e guarda). */
async function contexto(id) {
  const arquivo = join(CACHE, `${id}.json`)
  let c = existsSync(arquivo) ? JSON.parse(readFileSync(arquivo, 'utf8')) : { passagens: await buscarPassagens(id) }
  const observacoes = agruparObservacoes(c.passagens)
  if (observacoes.length < 3) throw new Error('menos de 3 observações')
  const { janela, motivo } = escolherJanela(observacoes, combustivel.meta)
  if (!janela) throw new Error(motivo)
  if (!c.climas) {
    const { lat, lon } = janela.centro
    const mata = await buscarMataNaData({ lat, lon, data: observacoes[0].tempo })
    const climas = await buscarClimaPassado(
      { lat, lon, inicio: observacoes[0].tempo, fim: observacoes.at(-1).tempo + 24 * HORA },
      { curaCapim: CURA_DO_CAPIM, umidadeSerrapilheira: mata.umidade },
    )
    c = { ...c, mata, climas }
    writeFileSync(arquivo, JSON.stringify(c))
  }
  const { classes, elevacao } = recortarJanela(combustivel, janela)
  return { observacoes, janela, classes, elevacao: elevacao ?? undefined, climas: c.climas, mata: c.mata }
}

const faixaDe = (horas) => (horas < 3 ? '1 a 3 h' : horas < 6 ? '3 a 6 h' : horas <= 12 ? '6 a 12 h' : 'mais de 12 h')
const FAIXAS = ['1 a 3 h', '3 a 6 h', '6 a 12 h', 'mais de 12 h']
const ANEL = 5 // células: a incerteza de posição do perímetro derivado do VIIRS
const novoAcumulo = () => ({ celulas: 0, semCombustivel: 0, naoEncosta: 0, foraDoSetor: 0, algum: 0, nenhum: 0, segmentos: 0, noAnelVento: 0, noAnelResto: 0 })
const acumulo = Object.fromEntries(FAIXAS.map((f) => [f, novoAcumulo()]))
const razoes = Object.fromEntries(FAIXAS.map((f) => [f, { dominioTipico: [], dominioLivre: [], alemTipico: [], alemLivre: [], areaTipico: [], areaLivre: [], avancoTipico: [], avancoLivre: [] }]))
const excluidos = {}

/** Item 1: o que são as células novas de cada intervalo. */
function parcelas(ctx, obsDe) {
  const { observacoes, janela, classes, climas } = ctx
  const n = janela.n
  for (let k = 1; k < observacoes.length; k++) {
    const horas = (observacoes[k].tempo - observacoes[k - 1].tempo) / HORA
    if (horas < 1) continue
    const novas = []
    const anteriores = []
    for (let i = 0; i < obsDe.length; i++) {
      if (obsDe[i] === k) novas.push(i)
      else if (obsDe[i] !== -1 && obsDe[i] < k) anteriores.push(i)
    }
    if (novas.length === 0 || anteriores.length === 0) continue
    const distancias = mapaDeDistancias(anteriores, n)
    let cx = 0
    let cy = 0
    for (const i of anteriores) {
      cx += i % n
      cy += Math.floor(i / n)
    }
    cx /= anteriores.length
    cy /= anteriores.length
    const trecho = climasAPartirDe(climas, observacoes[k - 1].tempo).slice(0, Math.ceil(horas) + 1)
    const paraOndeVai = (ventoMedioDe(trecho) + 180) % 360
    const a = acumulo[faixaDe(horas)]
    a.segmentos++
    for (const i of novas) {
      const semCombustivel = classes[i] === CLASSE.NAO_QUEIMA
      const naoEncosta = distancias[i] > 2
      const rumo = ((Math.atan2((i % n) - cx, -(Math.floor(i / n) - cy)) * 180) / Math.PI + 360) % 360
      const diferenca = Math.abs(((rumo - paraOndeVai + 540) % 360) - 180)
      const foraDoSetor = diferenca > 45
      a.celulas++
      if (semCombustivel) a.semCombustivel++
      if (naoEncosta) a.naoEncosta++
      if (foraDoSetor) a.foraDoSetor++
      if (distancias[i] <= ANEL) {
        if (foraDoSetor) a.noAnelResto++
        else a.noAnelVento++
      }
      if (semCombustivel || naoEncosta || foraDoSetor) a.algum++
      else a.nenhum++
    }
  }
}

/** Item 2: a mesma razão em três medidas, em alguns segmentos do evento. */
function medidas(ctx) {
  const { observacoes, janela, classes, elevacao, climas, mata } = ctx
  const candidatos = []
  for (let k = 1; k < observacoes.length; k++) {
    const horas = (observacoes[k].tempo - observacoes[k - 1].tempo) / HORA
    if (horas >= 1 && horas <= 12 && observacoes[k].geometria && observacoes[k - 1].geometria) candidatos.push(k)
  }
  const passo = Math.max(1, Math.floor(candidatos.length / maxSegmentos))
  const escolhidos = candidatos.filter((_, i) => i % passo === 0).slice(0, maxSegmentos)
  for (const k of escolhidos) {
    const de = observacoes[k - 1].tempo
    const ate = observacoes[k].tempo
    const horas = (ate - de) / HORA
    const faixa = faixaDe(horas)
    // a reconstituição (dentro do domínio): só este segmento, com as duas observações anteriores
    const recorte = observacoes.slice(Math.max(0, k - 2), k + 1)
    const dominio = dominioDoEvento({ observacoes: recorte, janela })
    // perímetro anterior deste segmento e distância de cada célula a ele
    const obsDeRecorte = observacaoDeCadaCelula(recorte, janela, dominio)
    const previas = []
    for (let i = 0; i < obsDeRecorte.length; i++) if (obsDeRecorte[i] !== -1 && obsDeRecorte[i] < recorte.length - 1) previas.push(i)
    const distancia = previas.length ? mapaDeDistancias(previas, janela.n) : null
    for (const [nome, ajustes] of [['Tipico', ajustesTipico], ['Livre', ajustesLivre]]) {
      const [s] = corridaPorPassagem({ observacoes: recorte, janela, classes, elevacao, climas, dominio, ajustes }).slice(-1)
      if (!s || s.novas.length === 0) continue
      const limite = (s.ate - s.de) / 60000
      let simuladas = 0
      for (let i = 0; i < s.chegada.length; i++) if (s.chegada[i] > 0 && s.chegada[i] <= limite) simuladas++
      razoes[faixa][`dominio${nome}`].push(simuladas / s.novas.length)
      if (distancia) {
        // só o que está além da faixa de ruído de posição, no observado e no simulado
        const observadas = s.novas.filter((i) => distancia[i] > ANEL).length
        let alem = 0
        for (let i = 0; i < s.chegada.length; i++) if (s.chegada[i] > 0 && s.chegada[i] <= limite && distancia[i] > ANEL) alem++
        if (observadas > 0) razoes[faixa][`alem${nome}`].push(alem / observadas)
      }
    }
    // sem domínio, como a calibração mede
    const caso = {
      id: 'diagnostico',
      inicio: new Date(de).toISOString(),
      fim: new Date(ate).toISOString(),
      horas,
      centro: centroDasGeometrias([observacoes[k - 1].geometria]),
      geometriaInicio: observacoes[k - 1].geometria,
      geometriaFim: observacoes[k].geometria,
      antes: k >= 2 ? observacoes[k - 2].geometria : null,
    }
    const preparo = prepararCaso(caso, semLinhas)
    if (!preparo) continue
    const clima = climasAPartirDe(climas, de).slice(0, Math.ceil(horas) + 1)
    for (const [nome, ajustes] of [['Tipico', ajustesTipico], ['Livre', ajustesLivre]]) {
      const r = avaliar(preparo, clima, caso, { ajustes, umidadeSerrapilheira: mata.umidade })
      if (r.areaObsHa > 0) razoes[faixa][`area${nome}`].push(r.areaSimHa / r.areaObsHa)
      if (r.avancoObs > 0) razoes[faixa][`avanco${nome}`].push(r.avancoSim / r.avancoObs)
    }
  }
}

let feitos = 0
for (const id of ids) {
  try {
    const ctx = await contexto(id)
    const dominio = dominioDoEvento({ observacoes: ctx.observacoes, janela: ctx.janela })
    const obsDe = observacaoDeCadaCelula(ctx.observacoes, ctx.janela, dominio)
    parcelas(ctx, obsDe)
    medidas(ctx)
  } catch (erro) {
    const motivo = erro.message.replace(/\(\d+ células.*\)/, '').slice(0, 80)
    excluidos[motivo] = (excluidos[motivo] ?? 0) + 1
  }
  if (++feitos % 20 === 0) console.log(`${feitos}/${ids.length}`)
}

const pct = (x, n) => (n ? Math.round((100 * x) / n) : null)
const resumo = { semente, ajustesCommit: AJUSTES_COMMIT, meiaVidaHoras: ajustesTipico.decaimento?.meiaVidaHoras ?? null, eventos: ids.length, excluidos, parcelas: {}, razoes: {} }
for (const f of FAIXAS) {
  const a = acumulo[f]
  resumo.parcelas[f] = {
    segmentos: a.segmentos,
    celulasNovas: a.celulas,
    semCombustivelPct: pct(a.semCombustivel, a.celulas),
    naoEncostaPct: pct(a.naoEncosta, a.celulas),
    foraDoSetorPct: pct(a.foraDoSetor, a.celulas),
    noAnelPct: pct(a.noAnelVento + a.noAnelResto, a.celulas),
    noAnelAFavorDoVentoPct: pct(a.noAnelVento, a.celulas),
    noAnelRestoPct: pct(a.noAnelResto, a.celulas),
    algumPct: pct(a.algum, a.celulas),
    nenhumPct: pct(a.nenhum, a.celulas),
  }
  resumo.razoes[f] = Object.fromEntries(
    Object.entries(razoes[f]).map(([chave, v]) => [
      chave,
      { n: v.length, mediana: quantil(v, 0.5), p25: quantil(v, 0.25), p75: quantil(v, 0.75), acimaDe1Pct: pct(v.filter((x) => x > 1).length, v.length) },
    ]),
  )
}
writeFileSync(SAIDA, JSON.stringify(resumo, null, 1))

const num = (x) => (x == null ? '-' : x.toFixed(2))
console.log('\nItem 1: de onde vêm as células novas observadas (% das células novas)')
console.log('faixa'.padEnd(14), 'segm'.padStart(6), 'células'.padStart(9), 'sem comb.'.padStart(10), 'não encosta'.padStart(12), 'fora do setor'.padStart(14), 'alguma'.padStart(8), 'nenhuma'.padStart(9))
for (const f of FAIXAS) {
  const p = resumo.parcelas[f]
  console.log(f.padEnd(14), String(p.segmentos).padStart(6), String(p.celulasNovas).padStart(9), `${p.semCombustivelPct}%`.padStart(10), `${p.naoEncostaPct}%`.padStart(12), `${p.foraDoSetorPct}%`.padStart(14), `${p.algumPct}%`.padStart(8), `${p.nenhumPct}%`.padStart(9))
}
console.log('\nItem 1b: células novas a até 5 células do perímetro anterior (% das células novas)')
for (const f of FAIXAS) {
  const p = resumo.parcelas[f]
  console.log(f.padEnd(14), `no anel ${p.noAnelPct}%`.padEnd(14), `a favor do vento ${p.noAnelAFavorDoVentoPct}%`.padEnd(24), `resto ${p.noAnelRestoPct}%`)
}
console.log('\nItem 2: razão simulado ÷ observado, mediana (n) e % acima de 1, nos mesmos segmentos')
for (const f of FAIXAS) {
  console.log(`\n${f}`)
  for (const chave of ['dominioTipico', 'dominioLivre', 'alemTipico', 'alemLivre', 'areaTipico', 'areaLivre', 'avancoTipico', 'avancoLivre']) {
    const r = resumo.razoes[f][chave]
    console.log(`  ${chave.padEnd(14)} ${num(r.mediana)}  (n=${r.n}, ${r.acimaDe1Pct}% acima de 1)`)
  }
}
console.log(`\nExcluídos: ${JSON.stringify(excluidos)}\nGravado em ${SAIDA}`)
