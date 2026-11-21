// Baixa o clima horário passado (reanálise ERA5, pela API de arquivo do
// Open-Meteo) para os lugares e meses em que há casos de calibração.
//
// A reanálise tem grade de 0,25 grau. Cada arquivo guarda um mês inteiro de
// uma célula dessa grade, então vários casos compartilham o mesmo arquivo.
//
// Entrada:  dados/trabalho/casos.ndjson
// Saída:    dados/brutos/clima/<lat>_<lon>_<AAAA-MM>.json
//
// Uso:  node scripts/calibracao/baixar_clima.mjs

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const CASOS = join(RAIZ, 'dados', 'trabalho', 'casos.ndjson')
const DESTINO = join(RAIZ, 'dados', 'brutos', 'clima')
const API = 'https://archive-api.open-meteo.com/v1/archive'
const PASSO = 0.25

export const celulaDoClima = (valor) => (Math.round(valor / PASSO) * PASSO).toFixed(2)

export function arquivoDoClima(lat, lon, mes) {
  return join(DESTINO, `${celulaDoClima(lat)}_${celulaDoClima(lon)}_${mes}.json`)
}

/** Meses (AAAA-MM, em UTC) tocados por um intervalo. */
export function mesesDoIntervalo(inicio, fim) {
  const meses = new Set([inicio.slice(0, 7), fim.slice(0, 7)])
  return [...meses]
}

const espera = (ms) => new Promise((ok) => setTimeout(ok, ms))

async function baixar(lat, lon, mes) {
  const [ano, m] = mes.split('-').map(Number)
  const ultimoDia = new Date(Date.UTC(ano, m, 0)).getUTCDate()
  const hoje = new Date().toISOString().slice(0, 10)
  const fim = `${mes}-${String(ultimoDia).padStart(2, '0')}`
  const parametros = new URLSearchParams({
    latitude: lat,
    longitude: lon,
    start_date: `${mes}-01`,
    end_date: fim < hoje ? fim : hoje,
    hourly: 'wind_speed_10m,wind_direction_10m,relative_humidity_2m,temperature_2m,precipitation',
    wind_speed_unit: 'kmh',
    timezone: 'UTC',
  })
  for (let tentativa = 0; tentativa < 5; tentativa++) {
    const resposta = await fetch(`${API}?${parametros}`)
    if (resposta.ok) return resposta.json()
    // 429: passou do limite por minuto; espera e tenta de novo
    await espera(resposta.status === 429 ? 65000 : 5000)
  }
  throw new Error(`falhou: ${lat}, ${lon}, ${mes}`)
}

async function main() {
  mkdirSync(DESTINO, { recursive: true })
  const pedidos = new Map()
  for (const linha of readFileSync(CASOS, 'utf8').split('\n')) {
    if (!linha) continue
    const { centro, inicio, fim } = JSON.parse(linha)
    for (const mes of mesesDoIntervalo(inicio, fim)) {
      const lat = celulaDoClima(centro.lat)
      const lon = celulaDoClima(centro.lon)
      pedidos.set(`${lat}_${lon}_${mes}`, { lat, lon, mes })
    }
  }
  const faltam = [...pedidos.values()].filter((p) => !existsSync(arquivoDoClima(p.lat, p.lon, p.mes)))
  console.log(`${pedidos.size} arquivos de clima necessários; faltam ${faltam.length}`)

  let feitos = 0
  for (const { lat, lon, mes } of faltam) {
    try {
      const dados = await baixar(lat, lon, mes)
      writeFileSync(arquivoDoClima(lat, lon, mes), JSON.stringify(dados.hourly))
    } catch (erro) {
      console.log(String(erro))
    }
    if (++feitos % 100 === 0) console.log(`${feitos} de ${faltam.length}`)
    await espera(150)
  }
  console.log('pronto')
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main()
