// Acompanhamento ao vivo: a cada hora, guarda a projeção de todos os eventos
// de fogo ativos do Censipam e as detecções de fogo do momento (atividade do
// GOES nos eventos, alertas de novo evento e focos do INPE de todos os
// satélites). Depois, scripts/acompanhamento/conferir.mjs mede quantas
// detecções novas caíram dentro da faixa projetada. É uma validação para a
// frente: a projeção é gravada antes de o fogo acontecer.
//
// Usa o mesmo motor, os mesmos cenários e os mesmos ajustes da demo.
//
// A cada 3 rodadas (--sentinel2-a-cada N; 0 desliga), dispara também
// scripts/censipam/capturar_sentinel2.py --dias 14, que guarda as imagens
// Sentinel-2 do Painel do Fogo antes de a passagem seguinte apagá-las. A captura
// roda como processo à parte: a rodada não espera por ela, uma falha do
// Censipam não derruba o registrador e não começa outra captura enquanto a
// anterior não termina. Saída em dados/brutos/sentinel2_painel/ (uma linha por
// rodada em rodadas.ndjson e a saída do script em captura.log).
//
// Uso: node scripts/acompanhamento/registrar.mjs [--uma-vez] [--intervalo-min 60] [--sentinel2-a-cada 3]
// Saída: dados/acompanhamento/<instante>/ (fora do git)

import { spawn } from 'node:child_process'
import { mkdirSync, openSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { ajustesDaVariacao, aplicarVariacao, envelope, VARIACOES } from '../../src/cenarios.js'
import { buscarPainel, frentesDoEvento, STATUS } from '../../src/censipam.js'
import { buscarChuvaRecente, buscarPrevisao, climasDaPrevisao, MATA_PELA_CHUVA, mataPelaChuva, ventoMedioDe } from '../../src/clima.js'
import { janelaEmTornoDe } from '../../src/grade.js'
import { CLASSE } from '../../src/motor/parametros.js'
import { simular } from '../../src/motor/propagacao.js'
import { celulasDasGeometrias, centroDasGeometrias } from '../../src/rasterizar.js'
import { CAIXA_RORAIMA } from '../../src/regiao.js'
import { carregarCombustivel } from '../calibracao/lib.mjs'

const AQUI = dirname(fileURLToPath(import.meta.url))
const RAIZ = join(AQUI, '..', '..')
const SAIDA = join(RAIZ, 'dados', 'acompanhamento')
const calibracao = JSON.parse(readFileSync(join(RAIZ, 'src', 'motor', 'calibracao.json'), 'utf8'))
const args = process.argv.slice(2)
const UMA_VEZ = args.includes('--uma-vez')
const INTERVALO_MIN = Number(args[args.indexOf('--intervalo-min') + 1]) || 60
const A_CADA = args.includes('--sentinel2-a-cada') ? Number(args[args.indexOf('--sentinel2-a-cada') + 1]) : 3
const SENTINEL2 = join(RAIZ, 'dados', 'brutos', 'sentinel2_painel')
const HORIZONTE = 720
const CENSIPAM = 'https://panorama.sipam.gov.br/geoserver/painel_do_fogo/ows'
const TERRABRASILIS = 'https://terrabrasilis.dpi.inpe.br/queimadas/geoserver/ows'

const espera = (ms) => new Promise((ok) => setTimeout(ok, ms))
const combustivel = carregarCombustivel()

/** Recorta a janela da grade de combustível e de altitude. */
function recortar(janela) {
  const { meta, grade, altitude } = combustivel
  const { n, col0, lin0 } = janela
  const classes = new Uint8Array(n * n)
  const elevacao = altitude ? new Float32Array(n * n).fill(Number.NaN) : null
  for (let lin = 0; lin < n; lin++) {
    const l = lin0 + lin
    if (l < 0 || l >= meta.linhas) continue
    for (let col = 0; col < n; col++) {
      const c = col0 + col
      if (c < 0 || c >= meta.colunas) continue
      classes[lin * n + col] = grade[l * meta.colunas + c]
      if (elevacao) elevacao[lin * n + col] = altitude[l * meta.colunas + c]
    }
  }
  return { classes, elevacao }
}

/** Só as células alcançadas até o horizonte: índice e minutos. */
function esparso(chegada) {
  const indices = []
  const minutos = []
  for (let i = 0; i < chegada.length; i++) {
    if (chegada[i] <= HORIZONTE) {
      indices.push(i)
      minutos.push(chegada[i])
    }
  }
  return { indices: Uint32Array.from(indices), minutos: Float32Array.from(minutos) }
}

/**
 * Projeta a partir de um evento (pela frente das últimas 24 h, com a área do
 * evento como já queimada) ou de um alerta de possível novo evento do GOES
 * (pelo próprio polígono do alerta).
 */
async function projetar(origem, painel, pasta) {
  const p = origem.properties
  let geometrias
  let jaQueimada = null
  let id
  if (origem.tipo === 'alerta') {
    geometrias = [origem.geometry]
    const c = centroDasGeometrias(geometrias)
    id = `alerta_${p.dt_minima.replace(/\D/g, '').slice(0, 12)}_${c.lon.toFixed(3)}_${c.lat.toFixed(3)}`
  } else {
    const { frentes, recentes } = frentesDoEvento(painel.frentes, p.id_evento)
    if (!recentes || !frentes.length) return null
    geometrias = frentes.map((f) => f.geometry)
    jaQueimada = origem.geometry
    id = p.id_evento
  }
  const ponto = centroDasGeometrias(geometrias)
  let umidadeSerrapilheira = MATA_PELA_CHUVA.umida
  let diasSemChuva = null
  try {
    const mata = mataPelaChuva(await buscarChuvaRecente(ponto))
    umidadeSerrapilheira = mata.umidade
    diasSemChuva = mata.dias
  } catch {
    // sem a chuva recente, a mata conta como úmida, como na demo
  }
  const climas = climasDaPrevisao(await buscarPrevisao(ponto), { curaCapim: 95, umidadeSerrapilheira })
  const janela = janelaEmTornoDe(ponto, { ventoDe: ventoMedioDe(climas) }, combustivel.meta)
  const { classes, elevacao } = recortar(janela)
  const ignicao = celulasDasGeometrias(geometrias, janela)
  // a área que o evento já atingiu não queima de novo
  if (jaQueimada) {
    const naFrente = new Set(ignicao.map(({ col, lin }) => lin * janela.n + col))
    for (const { col, lin } of celulasDasGeometrias([jaQueimada], janela)) {
      const i = lin * janela.n + col
      if (!naFrente.has(i)) classes[i] = CLASSE.NAO_QUEIMA
    }
  }
  if (!ignicao.length) return null
  const grade = { nx: janela.n, ny: janela.n, celula: janela.celula, classes, ...(elevacao ? { elevacao } : {}) }
  const ajustes = calibracao.ajustes
  const chegadas = VARIACOES.map(
    (v) =>
      simular(grade, aplicarVariacao(climas, v), ignicao, { tempoMaximo: HORIZONTE, ajustes: ajustesDaVariacao(ajustes, v) })
        .chegada,
  )
  const provavel = esparso(chegadas[0])
  const pior = esparso(envelope(chegadas))
  const nome = `evento_${id}`
  writeFileSync(join(pasta, `${nome}.provavel.bin`), Buffer.concat([Buffer.from(provavel.indices.buffer), Buffer.from(provavel.minutos.buffer)]))
  writeFileSync(join(pasta, `${nome}.pior.bin`), Buffer.concat([Buffer.from(pior.indices.buffer), Buffer.from(pior.minutos.buffer)]))
  return {
    id,
    tipo: origem.tipo,
    ponto,
    janela: { oeste: janela.oeste, norte: janela.norte, celulaGraus: janela.celulaGraus, n: janela.n, celula: janela.celula },
    celulasProvavel: provavel.indices.length,
    celulasPior: pior.indices.length,
    ultimaDeteccao: p.dt_maxima,
    diasSemChuva,
    // o que já queimava no instante da projeção: o evento, ou o próprio alerta
    geometria: jaQueimada ?? origem.geometry,
    ...(origem.tipo === 'alerta' ? { chanceDeVirarEvento: p.acuracia, recorrencia: p.n_recorrencia } : {}),
  }
}

async function baixarJson(url) {
  const r = await fetch(url)
  if (!r.ok) throw new Error(`${r.status} em ${url}`)
  return r.json()
}

/** Detecções de fogo do momento: atividade do GOES, alertas e focos do INPE (48 h). */
async function guardarDeteccoes(pasta) {
  const wfs = (base, camada, extra = '') =>
    `${base}?service=WFS&version=2.0.0&request=GetFeature&outputFormat=application/json&srsName=EPSG:4326&typeNames=${camada}${extra}`
  const fontes = {
    goes_atividade: wfs(CENSIPAM, 'painel_do_fogo:mv_alertas_goes_atividade_eventos'),
    goes_novos: wfs(CENSIPAM, 'painel_do_fogo:mv_alertas_goes_novos_eventos'),
    focos_inpe: wfs(TERRABRASILIS, 'dados_abertos:focos_48h_br_todosats', '&CQL_FILTER=id_1=14'),
  }
  const resumo = {}
  for (const [nome, url] of Object.entries(fontes)) {
    try {
      const geo = await baixarJson(url)
      writeFileSync(join(pasta, `${nome}.geojson`), JSON.stringify(geo))
      resumo[nome] = geo.features.length
    } catch (erro) {
      resumo[nome] = `falhou: ${erro.message}`
    }
  }
  return resumo
}

async function rodada() {
  const instante = new Date()
  const pasta = join(SAIDA, instante.toISOString().slice(0, 16).replace(/[:]/g, ''))
  mkdirSync(pasta, { recursive: true })
  const deteccoes = await guardarDeteccoes(pasta)
  let painel
  try {
    painel = await buscarPainel(CAIXA_RORAIMA)
  } catch (erro) {
    writeFileSync(join(pasta, 'rodada.json'), JSON.stringify({ instante, erro: erro.message, deteccoes }, null, 1))
    console.log(`${instante.toISOString()}: sem o painel do Censipam (${erro.message})`)
    return
  }
  const ativos = painel.eventos.features.filter((f) => f.properties.id_status_evento === STATUS.ATIVO)
  // eventos ativos e alertas de possível novo evento do GOES (o fogo mais novo)
  const origens = [
    ...ativos.map((f) => ({ ...f, tipo: 'evento' })),
    ...painel.alertas.features.map((f) => ({ ...f, tipo: 'alerta' })),
  ]
  const projecoes = []
  for (const origem of origens) {
    try {
      const projecao = await projetar(origem, painel, pasta)
      if (projecao) projecoes.push(projecao)
    } catch (erro) {
      console.log(`${origem.tipo} ${origem.properties.id_evento ?? origem.properties.dt_minima}: ${erro.message}`)
    }
    await espera(300) // sem pressa com o Open-Meteo
  }
  writeFileSync(
    join(pasta, 'rodada.json'),
    JSON.stringify({ instante, versaoDosAjustes: calibracao.data, ativos: ativos.length, alertas: painel.alertas.features.length, deteccoes, projecoes }, null, 1),
  )
  const deAlertas = projecoes.filter((p) => p.tipo === 'alerta').length
  console.log(
    `${instante.toISOString()}: ${projecoes.length - deAlertas} projeções de ${ativos.length} eventos ativos e ${deAlertas} de ${painel.alertas.features.length} alertas; detecções ${JSON.stringify(deteccoes)}`,
  )
}

let captura = null // processo da captura do Sentinel-2 em andamento

/** Dispara a captura do Sentinel-2 sem esperar por ela; uma por vez. */
function capturarSentinel2() {
  const agora = new Date().toISOString()
  if (captura) {
    console.log(`${agora}: sentinel2: a captura anterior ainda roda, esta fica para a próxima vez`)
    return
  }
  try {
    mkdirSync(SENTINEL2, { recursive: true })
    const log = openSync(join(SENTINEL2, 'captura.log'), 'a')
    writeFileSync(log, `\n${agora}: início\n`)
    const inicio = Date.now()
    captura = spawn('python', [join(RAIZ, 'scripts', 'censipam', 'capturar_sentinel2.py'), '--dias', '14'], {
      cwd: RAIZ,
      env: { ...process.env, PYTHONIOENCODING: 'utf-8' }, // acentos certos no captura.log
      stdio: ['ignore', log, log],
      windowsHide: true,
    })
    captura.on('error', (erro) => {
      console.log(`${new Date().toISOString()}: sentinel2: não iniciou (${erro.message})`)
      captura = null
    })
    captura.on('exit', (codigo) => {
      const segundos = Math.round((Date.now() - inicio) / 1000)
      console.log(`${new Date().toISOString()}: sentinel2: ${codigo === 0 ? 'ok' : `saiu com código ${codigo}`} em ${segundos} s`)
      captura = null
    })
  } catch (erro) {
    console.log(`${agora}: sentinel2: não iniciou (${erro.message})`)
    captura = null
  }
}

let rodadas = 0
async function rodadaCompleta() {
  try {
    await rodada()
  } catch (erro) {
    console.log(`rodada falhou: ${erro.message}`)
  }
  if (A_CADA > 0 && rodadas % A_CADA === 0) capturarSentinel2()
  rodadas += 1
}

await rodadaCompleta()
if (!UMA_VEZ) {
  for (;;) {
    await espera(INTERVALO_MIN * 60000)
    await rodadaCompleta()
  }
}
