// Núcleo da calibração: prepara um caso, roda o motor da demo e mede o acerto.
// Usa exatamente o código de src/, sem uma segunda implementação.

import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { ajustesDaVariacao, aplicarVariacao, envelope } from '../../src/cenarios.js'
import { umidadeDaMata, umidadeDoCapim, umidadeDoCapimPorDpv } from '../../src/clima.js'
import { CLASSE } from '../../src/motor/parametros.js'
import { simular } from '../../src/motor/propagacao.js'
import { celulasDasGeometrias } from '../../src/rasterizar.js'
import { arquivoDoClima, mesesDoIntervalo } from './baixar_clima.mjs'

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const TRABALHO = join(RAIZ, 'dados', 'trabalho')

const M_POR_GRAU = 110574
export const N_JANELA = 401 // células; cerca de 44 km de lado
const RAIO_BUFFER = 4 // células; o Censipam usa 400 m em torno de cada foco

export function carregarCombustivel() {
  const meta = JSON.parse(readFileSync(join(TRABALHO, 'combustivel.meta.json'), 'utf8'))
  const grade = new Uint8Array(readFileSync(join(TRABALHO, 'combustivel.bin')).buffer)
  const arquivoAltitude = join(TRABALHO, 'altitude.bin')
  const bruto = existsSync(arquivoAltitude) ? readFileSync(arquivoAltitude) : null
  const altitude = bruto ? new Float32Array(bruto.buffer, bruto.byteOffset, bruto.length / 4) : null
  const arquivoDerrubada = join(TRABALHO, 'derrubada.bin')
  const brutoD = existsSync(arquivoDerrubada) ? readFileSync(arquivoDerrubada) : null
  const derrubada = brutoD ? new Uint16Array(brutoD.buffer, brutoD.byteOffset, brutoD.length / 2) : null
  return { meta, grade, altitude, derrubada }
}

export function lerCasos() {
  return readFileSync(join(TRABALHO, 'casos.ndjson'), 'utf8')
    .split('\n')
    .filter(Boolean)
    .map((linha) => JSON.parse(linha))
}

const cacheDoClima = new Map()

function lerMesDoClima(lat, lon, mes) {
  const arquivo = arquivoDoClima(lat, lon, mes)
  if (!cacheDoClima.has(arquivo)) {
    cacheDoClima.set(arquivo, existsSync(arquivo) ? JSON.parse(readFileSync(arquivo, 'utf8')) : null)
  }
  return cacheDoClima.get(arquivo)
}

/** Clima hora a hora entre o início e o fim do caso; null se faltar dado. */
export function climaDoCaso(caso) {
  const horas = new Map()
  for (const mes of mesesDoIntervalo(caso.inicio, caso.fim)) {
    const h = lerMesDoClima(caso.centro.lat, caso.centro.lon, mes)
    if (!h) return null
    h.time.forEach((t, i) => horas.set(t, i + mes))
    horas.set(`__${mes}`, h)
  }
  const lista = []
  const fim = Date.parse(caso.fim)
  for (let t = Math.floor(Date.parse(caso.inicio) / 3600000) * 3600000; t < fim; t += 3600000) {
    const chave = new Date(t).toISOString().slice(0, 13) + ':00'
    const mes = chave.slice(0, 7)
    const h = horas.get(`__${mes}`)
    const i = h?.time.indexOf(chave) ?? -1
    if (i < 0 || h.wind_speed_10m[i] == null) return null
    lista.push({
      ventoKmh: h.wind_speed_10m[i],
      ventoDe: h.wind_direction_10m[i],
      temperatura: h.temperature_2m[i],
      umidadeRelativa: h.relative_humidity_2m[i],
      chuva: h.precipitation[i],
    })
  }
  return lista.length ? lista : null
}

/**
 * Recorta a janela de combustível do caso e converte os perímetros em células.
 * Devolve null se o caso não couber na janela.
 */
// mata cortada há até este número de meses vira derrubada recente
export const MESES_DE_DERRUBADA = 24

export function prepararCaso(caso, { meta, grade, altitude, derrubada }) {
  const g = meta.celulaGraus
  const n = N_JANELA
  const meio = (n - 1) / 2
  const col0 = Math.floor((caso.centro.lon - meta.oeste) / g) - meio
  const lin0 = Math.floor((meta.norte - caso.centro.lat) / g) - meio
  if (col0 < 0 || lin0 < 0 || col0 + n > meta.colunas || lin0 + n > meta.linhas) return null

  const janela = { oeste: meta.oeste + col0 * g, norte: meta.norte - lin0 * g, celulaGraus: g, n }
  const classes = new Uint8Array(n * n)
  const elevacao = altitude ? new Float32Array(n * n) : null
  for (let lin = 0; lin < n; lin++) {
    const origem = (lin0 + lin) * meta.colunas + col0
    classes.set(grade.subarray(origem, origem + n), lin * n)
    if (elevacao) elevacao.set(altitude.subarray(origem, origem + n), lin * n)
    if (derrubada) {
      // só cortes vistos até a data do caso: nada de informação do futuro
      const mesDoCaso = (Number(caso.inicio.slice(0, 4)) - 2000) * 12 + Number(caso.inicio.slice(5, 7))
      for (let col = 0; col < n; col++) {
        const corte = derrubada[origem + col]
        const i = lin * n + col
        if (corte && classes[i] === CLASSE.FLORESTA && corte <= mesDoCaso && mesDoCaso - corte <= MESES_DE_DERRUBADA) {
          classes[i] = CLASSE.DERRUBADA
        }
      }
    }
  }

  const indices = (geometria) =>
    new Set(celulasDasGeometrias([geometria], janela).map(({ col, lin }) => lin * n + col))
  const inicio = indices(caso.geometriaInicio)
  const fim = indices(caso.geometriaFim)
  const antes = caso.antes ? indices(caso.antes) : new Set()
  if (inicio.size === 0) return null

  // a frente ativa é o que queimou desde a observação anterior
  let frente = [...inicio].filter((i) => !antes.has(i))
  if (frente.length === 0) frente = [...inicio]
  const naFrente = new Set(frente)
  // o resto do evento já queimou: vira área sem combustível
  for (const i of inicio) if (!naFrente.has(i)) classes[i] = CLASSE.NAO_QUEIMA

  const observado = [...fim].filter((i) => !inicio.has(i))
  // o perímetro final encosta na borda da janela: o caso não cabe
  for (const i of observado) {
    const col = i % n
    const lin = (i - col) / n
    if (col < 2 || lin < 2 || col > n - 3 || lin > n - 3) return null
  }

  const celula = (M_POR_GRAU * g + M_POR_GRAU * g * Math.cos((caso.centro.lat * Math.PI) / 180)) / 2
  const distancias = mapaDeDistancias(inicio, n)
  const avancoObs = avanco(observado, distancias) * celula
  return { n, celula, classes, elevacao, inicio, frente, observado, distancias, avancoObs }
}

/**
 * Distância (em células) de cada célula da janela até a célula mais próxima
 * de um conjunto, pela transformada de distância chanfrada em duas passadas
 * (vizinhos ortogonais valem 1, diagonais valem raiz de 2). Custo linear.
 */
export function mapaDeDistancias(origens, n) {
  const d = new Float32Array(n * n).fill(Infinity)
  for (const i of origens) d[i] = 0
  const D = Math.SQRT2
  for (let l = 0; l < n; l++) {
    for (let c = 0; c < n; c++) {
      const i = l * n + c
      let v = d[i]
      if (c > 0 && d[i - 1] + 1 < v) v = d[i - 1] + 1
      if (l > 0) {
        if (d[i - n] + 1 < v) v = d[i - n] + 1
        if (c > 0 && d[i - n - 1] + D < v) v = d[i - n - 1] + D
        if (c < n - 1 && d[i - n + 1] + D < v) v = d[i - n + 1] + D
      }
      d[i] = v
    }
  }
  for (let l = n - 1; l >= 0; l--) {
    for (let c = n - 1; c >= 0; c--) {
      const i = l * n + c
      let v = d[i]
      if (c < n - 1 && d[i + 1] + 1 < v) v = d[i + 1] + 1
      if (l < n - 1) {
        if (d[i + n] + 1 < v) v = d[i + n] + 1
        if (c < n - 1 && d[i + n + 1] + D < v) v = d[i + n + 1] + D
        if (c > 0 && d[i + n - 1] + D < v) v = d[i + n - 1] + D
      }
      d[i] = v
    }
  }
  return d
}

/** Maior distância (em células) das células dadas até o perímetro inicial. */
function avanco(celulas, distancias) {
  let maior = 0
  for (const i of celulas) if (distancias[i] > maior) maior = distancias[i]
  return maior
}

function centroide(celulas, n) {
  let c = 0
  let l = 0
  for (const i of celulas) {
    const col = i % n
    c += col
    l += (i - col) / n
  }
  return [c / celulas.length, l / celulas.length]
}

/** Dilata um conjunto de células por um disco, como o buffer de 400 m dos focos. */
function dilatar(celulas, n, raio) {
  const saida = new Set()
  for (const i of celulas) {
    const c = i % n
    const l = (i - c) / n
    for (let dl = -raio; dl <= raio; dl++) {
      for (let dc = -raio; dc <= raio; dc++) {
        if (dc * dc + dl * dl > raio * raio) continue
        const c2 = c + dc
        const l2 = l + dl
        if (c2 >= 0 && c2 < n && l2 >= 0 && l2 < n) saida.add(l2 * n + c2)
      }
    }
  }
  return saida
}

/**
 * Roda o motor num caso preparado e compara com o observado.
 * @param {object} preparo saída de prepararCaso
 * @param {object[]} clima saída de climaDoCaso
 * @param {{ajustes?: object, curaCapim?: number, umidadeSerrapilheira?: number}} parametros
 */
export function avaliar(preparo, clima, caso, parametros = {}) {
  const { n, celula, classes, elevacao, inicio, frente, observado, distancias, avancoObs } = preparo
  const { ajustes, curaCapim = 95, umidadeSerrapilheira = 30, umidadeCapim = 'mcarthur' } = parametros
  const formula = umidadeCapim === 'dpv' ? umidadeDoCapimPorDpv : umidadeDoCapim
  // a umidade da mata pode vir dos dias sem chuva do INPE no local e no dia do caso
  // (sem o dado do INPE para o dia, usa `semDado`)
  const serrapilheira = !umidadeSerrapilheira.porDiasSemChuva
    ? umidadeSerrapilheira
    : caso.diasSemChuva == null
      ? umidadeSerrapilheira.semDado
      : umidadeDaMata(caso.diasSemChuva, umidadeSerrapilheira.porDiasSemChuva)
  const climas = clima.map((c) => ({
    ventoKmh: c.ventoKmh,
    ventoDe: c.ventoDe,
    umidadeCapim: formula(c.temperatura, c.umidadeRelativa),
    curaCapim,
    umidadeSerrapilheira: serrapilheira,
  }))
  const minutos = caso.horas * 60
  const rodar = (lista, ajustesDoCenario = ajustes) =>
    simular(
      { nx: n, ny: n, celula, classes, ...(elevacao ? { elevacao } : {}) },
      lista,
      frente.map((i) => ({ col: i % n, lin: Math.floor(i / n) })),
      { tempoMaximo: minutos, ajustes: ajustesDoCenario },
    ).chegada
  // com `variacoes`, mede o pior caso da tela: o envelope dos cenários
  const chegada = parametros.variacoes
    ? envelope(parametros.variacoes.map((v) => rodar(aplicarVariacao(climas, v), ajustesDaVariacao(ajustes, v))))
    : rodar(climas)

  const simulado = []
  let bateuNaBorda = false
  for (let i = 0; i < chegada.length; i++) {
    if (chegada[i] === Infinity || inicio.has(i)) continue
    simulado.push(i)
    const col = i % n
    const lin = (i - col) / n
    if (col < 2 || lin < 2 || col > n - 3 || lin > n - 3) bateuNaBorda = true
  }

  const avancoSim = avanco(simulado, distancias) * celula

  // sobreposição, vendo a simulação como o satélite vê: com buffer de 400 m
  const comBuffer = dilatar(simulado, n, RAIO_BUFFER)
  for (const i of inicio) comBuffer.delete(i)
  let comum = 0
  for (const i of observado) if (comBuffer.has(i)) comum++
  const soma = comBuffer.size + observado.length
  const sorensen = soma ? (2 * comum) / soma : 1

  let erroDirecao = null
  if (observado.length && simulado.length) {
    const [fc, fl] = centroide(frente, n)
    const [oc, ol] = centroide(observado, n)
    const [sc, sl] = centroide(simulado, n)
    const a = Math.atan2(oc - fc, -(ol - fl))
    const b = Math.atan2(sc - fc, -(sl - fl))
    erroDirecao = Math.abs(((((a - b) * 180) / Math.PI + 540) % 360) - 180)
  }

  return {
    avancoObs,
    avancoSim,
    areaObsHa: (observado.length * celula * celula) / 10000,
    areaSimHa: (comBuffer.size * celula * celula) / 10000,
    sorensen,
    erroDirecao,
    bateuNaBorda,
  }
}

/** Classe de combustível mais comum na frente (antes de marcar o já queimado). */
export function classeDaFrente(preparo) {
  const contagem = new Map()
  for (const i of preparo.frente) contagem.set(preparo.classes[i], (contagem.get(preparo.classes[i]) ?? 0) + 1)
  return [...contagem.entries()].sort((a, b) => b[1] - a[1])[0][0]
}
