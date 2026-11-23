// Núcleo da calibração: prepara um caso, roda o motor da demo e mede o acerto.
// Usa exatamente o código de src/, sem uma segunda implementação.

import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { ajustesDaVariacao, aplicarVariacao, envelope } from '../../src/cenarios.js'
import { umidadeDaMata, umidadeDoCapim, umidadeDoCapimPorDpv } from '../../src/clima.js'
import { CLASSE, FLORESTA, faixaDeMeses, QUEIMA } from '../../src/motor/parametros.js'
import { simular } from '../../src/motor/propagacao.js'
import { linhasDaJanela } from '../../src/estradas.js'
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
  // queimas datadas do MapBiomas Fogo (scripts/preparar_queimadas.py)
  const arquivoQueimadas = join(TRABALHO, 'queimadas.bin')
  const queimadas = existsSync(arquivoQueimadas) ? new Uint8Array(readFileSync(arquivoQueimadas).buffer) : null
  const metaQueimadas = queimadas ? JSON.parse(readFileSync(join(TRABALHO, 'queimadas.meta.json'), 'utf8')) : null
  return { meta, grade, altitude, derrubada, queimadas, camadasQueimadas: metaQueimadas?.camadas ?? 0, linhas: carregarLinhas() }
}

/**
 * Estradas (SIGGARR) e rios (ANA, pelo BDQueimadas) para o atrito de
 * atravessá-los (docs/pesquisa/barreiras.md). Sem os arquivos, nada.
 */
export function carregarLinhas() {
  const ler = (arquivo) => (existsSync(arquivo) ? JSON.parse(readFileSync(arquivo, 'utf8')).features : [])
  return {
    rodovias: ler(join(RAIZ, 'public', 'dados', 'territorio', 'rodovias.geojson')),
    rios: ler(join(RAIZ, 'dados', 'brutos', 'hidrografia', 'hidrografia_rr.geojson')),
  }
}

/** Mês de uma data ISO no índice das queimadas (1 = janeiro de 2020). */
export const mesDaQueima = (iso) => (Number(iso.slice(0, 4)) - 2020) * 12 + Number(iso.slice(5, 7))

/**
 * Meses desde a última queima vista ANTES do mês do caso, a partir das camadas
 * de queimas (a camada 0 é a mais recente). 0 = nenhuma queima anterior vista.
 */
export function mesesDesdeQueima(camadas, mesDoCaso) {
  for (const mes of camadas) if (mes > 0 && mes < mesDoCaso) return Math.min(255, mesDoCaso - mes)
  return 0
}

// classes de capim que levam a faixa da última queima no código da célula
const CAPIM = new Set([CLASSE.LAVRADO, CLASSE.PASTO, CLASSE.CAMPO_UMIDO])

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
      // hora local de Boa Vista (UTC-4)
      horaLocal: (new Date(t).getUTCHours() + 20) % 24,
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

export function prepararCaso(caso, { meta, grade, altitude, derrubada, queimadas, camadasQueimadas, linhas: feicoesDasLinhas }) {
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
  // meses desde a última queima de cada célula, só com queimas de meses
  // anteriores ao do caso: nada de informação do futuro
  let queima = null
  if (queimadas) {
    queima = new Uint8Array(n * n)
    const mesDoCaso = mesDaQueima(caso.inicio)
    const total = meta.linhas * meta.colunas
    const camadas = new Array(camadasQueimadas)
    for (let lin = 0; lin < n; lin++) {
      const origem = (lin0 + lin) * meta.colunas + col0
      for (let col = 0; col < n; col++) {
        for (let k = 0; k < camadasQueimadas; k++) camadas[k] = queimadas[k * total + origem + col]
        queima[lin * n + col] = mesesDesdeQueima(camadas, mesDoCaso)
      }
    }
  }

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
  const classesComQueima = queima ? comporQueima(classes, queima) : null
  const queimaAoRedor = queima ? resumirQueima(classes, queima, distancias) : null
  // estradas e rios da janela, para o atrito de atravessá-los
  const linhas = feicoesDasLinhas ? linhasDaJanela(feicoesDasLinhas, janela) : null
  return { n, celula, classes, classesComQueima, queimaAoRedor, elevacao, linhas, inicio, frente, observado, distancias, avancoObs }
}

/** Códigos das células com a faixa da última queima no capim (ver QUEIMA). */
export function comporQueima(classes, queima) {
  const saida = new Uint8Array(classes)
  for (let i = 0; i < saida.length; i++) {
    if (queima[i] && CAPIM.has(saida[i])) saida[i] |= faixaDeMeses(queima[i]) << QUEIMA.BITS_DA_CLASSE
  }
  return saida
}

/**
 * Tempo desde a última queima no capim à frente do fogo: células de capim de
 * 1 a 6 células (até ~670 m) fora do perímetro inicial, sem olhar o que o fogo
 * fez depois. Devolve a mediana dos meses (null = maioria sem queima vista) e
 * as frações queimadas nos últimos 12 e 36 meses.
 */
export function resumirQueima(classes, queima, distancias) {
  const meses = []
  for (let i = 0; i < classes.length; i++) {
    const d = distancias[i]
    if (d >= 1 && d <= 6 && CAPIM.has(classes[i])) meses.push(queima[i] || Infinity)
  }
  if (meses.length === 0) return null
  meses.sort((a, b) => a - b)
  const mediana = meses[Math.floor(meses.length / 2)]
  return {
    celulas: meses.length,
    mediana: Number.isFinite(mediana) ? mediana : null,
    fracao12: meses.filter((m) => m <= 12).length / meses.length,
    fracao36: meses.filter((m) => m <= 36).length / meses.length,
  }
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
  const { n, celula, elevacao, inicio, frente, observado, distancias, avancoObs } = preparo
  const { ajustes, umidadeSerrapilheira = 30, umidadeCapim = 'mcarthur' } = parametros
  // com o ajuste da última queima, as células de capim levam a faixa da queima
  const classes = ajustes?.queima && preparo.classesComQueima ? preparo.classesComQueima : preparo.classes
  // a cura pode vir do NDVI no local e na data do caso ('ndvi') ou da
  // climatologia mensal do local ('climatologia'); sem o dado, `curaSemDado`
  const curaCapim =
    parametros.curaCapim === 'ndvi' || parametros.curaCapim === 'climatologia'
      ? ((parametros.curaCapim === 'ndvi' ? caso.cura?.dia : caso.cura?.clima) ?? parametros.curaSemDado ?? 95)
      : (parametros.curaCapim ?? 95)
  const formula = umidadeCapim === 'dpv' ? umidadeDoCapimPorDpv : umidadeDoCapim
  // a umidade da mata pode vir dos dias sem chuva do INPE no local e no dia do caso
  // (sem o dado do INPE para o dia, usa `semDado`)
  const serrapilheira = !umidadeSerrapilheira.porDiasSemChuva
    ? umidadeSerrapilheira
    : caso.diasSemChuva == null
      ? umidadeSerrapilheira.semDado
      : umidadeDaMata(caso.diasSemChuva, umidadeSerrapilheira.porDiasSemChuva)
  // experimento da mata à noite (docs/pesquisa/experimento-mata-a-noite.md): só no
  // provável; com `variacoes` (pior caso) a mata segue o fogo livre, como no B
  const mataPorHora =
    parametros.mataANoite && !parametros.variacoes
      ? serrapilheiraPorHora(clima, serrapilheira, parametros.mataANoite.constanteHoras ?? 10)
      : null
  const climas = clima.map((c, h) => ({
    horaLocal: c.horaLocal,
    ventoKmh: c.ventoKmh,
    ventoDe: c.ventoDe,
    umidadeCapim: formula(c.temperatura, c.umidadeRelativa),
    curaCapim,
    umidadeSerrapilheira: mataPorHora ? mataPorHora[h] : serrapilheira,
  }))
  const minutos = caso.horas * 60
  const rodar = (lista, ajustesDoCenario = ajustes) =>
    simular(
      { nx: n, ny: n, celula, classes, ...(elevacao ? { elevacao } : {}), ...(preparo.linhas ? { linhas: preparo.linhas } : {}) },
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
    ...(mataPorHora ? { horasDeMataParada: mataPorHora.filter((u) => u >= FLORESTA.LIMIAR_UMIDADE).length } : {}),
  }
}

/**
 * Umidade de equilíbrio do combustível morto fino (%), Simard (1968), a do
 * sistema americano de perigo de incêndio. Temperatura em °C, umidade relativa em %.
 */
export function umidadeDeEquilibrio(temperatura, umidadeRelativa) {
  const f = temperatura * 1.8 + 32
  const ur = Math.min(100, Math.max(0, umidadeRelativa))
  if (ur < 10) return 0.03229 + 0.281073 * ur - 0.000578 * ur * f
  if (ur < 50) return 2.22749 + 0.160107 * ur - 0.01478 * f
  return 21.0606 + 0.005565 * ur * ur - 0.00035 * ur * f - 0.483199 * ur
}

/**
 * Umidade da serrapilheira hora a hora: a umidade de equilíbrio com atraso de
 * `constanteHoras` (começa no equilíbrio da primeira hora), nunca abaixo da
 * umidade dada pelos dias sem chuva (`base`).
 */
export function serrapilheiraPorHora(clima, base, constanteHoras = 10) {
  const passo = 1 - Math.exp(-1 / constanteHoras)
  let u = umidadeDeEquilibrio(clima[0].temperatura, clima[0].umidadeRelativa)
  return clima.map((c, h) => {
    if (h > 0) u += (umidadeDeEquilibrio(c.temperatura, c.umidadeRelativa) - u) * passo
    return Math.max(base, u)
  })
}

/** Classe de combustível mais comum na frente (antes de marcar o já queimado). */
export function classeDaFrente(preparo) {
  const contagem = new Map()
  for (const i of preparo.frente) contagem.set(preparo.classes[i], (contagem.get(preparo.classes[i]) ?? 0) + 1)
  return [...contagem.entries()].sort((a, b) => b[1] - a[1])[0][0]
}
