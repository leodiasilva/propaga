// Cura do capim de cada caso de calibração pelo NDVI do MODIS (MOD13Q1),
// pelo verdor relativo (curaPeloVerdor em src/clima.js).
//
// Para cada pixel, o mais seco e o mais verde são os percentis 5 e 95 do NDVI
// de boa qualidade de 2015 a 2022, antes de todos os casos. Duas curas por caso:
//   dia:   a composição de 16 dias mais recente que terminou pelo menos 16 dias
//          antes do caso (uma composição de folga, para que a cicatriz do
//          próprio evento não apareça como capim seco)
//   clima: a média da cura no mesmo mês do ano, de 2015 a 2022 (o que a demo
//          usa, sem dado ao vivo)
//
// Entrada: dados/trabalho/casos.ndjson e dados/brutos/modis/ (baixar_ndvi.mjs)
// Saída:   dados/trabalho/cura_casos.json  { id: { dia, clima, ndvi, data } }
//
// Uso:  node scripts/calibracao/cura_ndvi.mjs [--max-horas 3]

import { createReadStream, existsSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { createInterface } from 'node:readline'
import { fileURLToPath } from 'node:url'
import { curaPeloVerdor } from '../../src/clima.js'
import { arquivoDoNdvi } from './baixar_ndvi.mjs'

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const CASOS = join(RAIZ, 'dados', 'trabalho', 'casos.ndjson')
const SAIDA = join(RAIZ, 'dados', 'trabalho', 'cura_casos.json')
const DIA = 86400000
export const BASE_DE = '2015-01-01'
export const BASE_ATE = '2023-01-01'

const percentil = (ordenados, p) => ordenados[Math.min(ordenados.length - 1, Math.floor(p * ordenados.length))]

/** Valores de boa qualidade (confiabilidade 0 = boa, 1 = marginal) de uma série do WTSS. */
export function serieBoa(serie) {
  const { timeline } = serie
  const { NDVI, pixel_reliability: qualidade } = serie.values
  return timeline
    .map((data, i) => ({ data, ndvi: NDVI[i] }))
    .filter((_, i) => qualidade[i] != null && qualidade[i] <= 1 && Number.isFinite(NDVI[i]) && NDVI[i] > -0.2)
}

/** Mais seco e mais verde do pixel no período de base. */
export function extremos(boa, de = BASE_DE, ate = BASE_ATE) {
  const v = boa.filter((p) => p.data >= de && p.data < ate).map((p) => p.ndvi).sort((a, b) => a - b)
  if (v.length < 40) return null
  return { minimo: percentil(v, 0.05), maximo: percentil(v, 0.95) }
}

/** Cura no dia do caso: composição que terminou ao menos 16 dias antes; até 64 dias de idade. */
export function curaDoDia(boa, { minimo, maximo }, inicio) {
  const t = Date.parse(inicio)
  let escolhida = null
  for (const p of boa) {
    const d = Date.parse(p.data)
    if (d + 32 * DIA <= t && d + 64 * DIA >= t) escolhida = p
  }
  if (!escolhida) return null
  return { cura: curaPeloVerdor(escolhida.ndvi, minimo, maximo), ndvi: escolhida.ndvi, data: escolhida.data }
}

/** Cura média do mês do ano no período de base. */
export function curaDoMes(boa, { minimo, maximo }, mes, de = BASE_DE, ate = BASE_ATE) {
  const curas = boa
    .filter((p) => p.data >= de && p.data < ate && Number(p.data.slice(5, 7)) === mes)
    .map((p) => curaPeloVerdor(p.ndvi, minimo, maximo))
  return curas.length ? curas.reduce((s, c) => s + c, 0) / curas.length : null
}

async function principal() {
  const args = Object.fromEntries(
    process.argv.slice(2).reduce((pares, valor, i, lista) => {
      if (valor.startsWith('--')) pares.push([valor.slice(2), lista[i + 1]])
      return pares
    }, []),
  )
  const maxHoras = Number(args['max-horas'] ?? 3)
  const series = new Map()
  const saida = {}
  let semSerie = 0
  const leitor = createInterface({ input: createReadStream(CASOS), crlfDelay: Infinity })
  for await (const linha of leitor) {
    if (!linha) continue
    const horas = Number(linha.match(/"horas":([0-9.]+)/)[1])
    if (horas > maxHoras) continue
    const id = linha.slice(7, linha.indexOf('"', 7))
    const inicio = linha.match(/"inicio":"([^"]+)"/)[1]
    const [, lon, lat] = linha.match(/"centro":\{"lon":([-0-9.]+),"lat":([-0-9.]+)\}/)
    const arquivo = arquivoDoNdvi(Number(lat), Number(lon))
    if (!series.has(arquivo)) {
      let dados = null
      if (existsSync(arquivo)) {
        const boa = serieBoa(JSON.parse(readFileSync(arquivo, 'utf8')))
        const ext = extremos(boa)
        if (ext && ext.maximo - ext.minimo > 0.05) dados = { boa, ext }
      }
      series.set(arquivo, dados)
    }
    const dados = series.get(arquivo)
    if (!dados) {
      semSerie++
      continue
    }
    const dia = curaDoDia(dados.boa, dados.ext, inicio)
    saida[id] = {
      dia: dia?.cura ?? null,
      clima: curaDoMes(dados.boa, dados.ext, Number(inicio.slice(5, 7))),
      ndvi: dia?.ndvi ?? null,
      data: dia?.data ?? null,
      minimo: dados.ext.minimo,
      maximo: dados.ext.maximo,
    }
  }
  writeFileSync(SAIDA, JSON.stringify(saida))
  const valores = Object.values(saida)
  const media = (lista) => lista.reduce((s, x) => s + x, 0) / lista.length
  const dias = valores.map((v) => v.dia).filter((v) => v != null)
  const climas = valores.map((v) => v.clima).filter((v) => v != null)
  console.log(`${valores.length} casos com série (${semSerie} sem), ${dias.length} com cura do dia, ${climas.length} com a do mês`)
  console.log(`cura do dia: média ${media(dias).toFixed(1)}%; do mês: média ${media(climas).toFixed(1)}%`)
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) await principal()
