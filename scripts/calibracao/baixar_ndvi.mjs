// Baixa a série de NDVI do MODIS (MOD13Q1 v6.1, 250 m, 16 dias) no centro de
// cada caso de calibração, pelo serviço WTSS do Brazil Data Cube (INPE),
// aberto e sem chave.
//
// Cada arquivo guarda a série inteira de um pixel do MODIS (de 2015 a hoje),
// então casos no mesmo lugar compartilham o arquivo.
//
// Entrada:  dados/trabalho/casos.ndjson (só os pares de até --max-horas)
// Saída:    dados/brutos/modis/<lat>_<lon>.json
//
// Uso:  node scripts/calibracao/baixar_ndvi.mjs [--max-horas 3]

import { createReadStream, existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { createInterface } from 'node:readline'
import { fileURLToPath } from 'node:url'

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const CASOS = join(RAIZ, 'dados', 'trabalho', 'casos.ndjson')
export const DESTINO_NDVI = join(RAIZ, 'dados', 'brutos', 'modis')
const WTSS = 'https://data.inpe.br/bdc/wtss/v4/mod13q1-6.1/timeseries'
// cerca de um pixel do MODIS (231 m)
const PASSO = 0.002

export const pontoDoNdvi = (valor) => (Math.round(valor / PASSO) * PASSO).toFixed(3)

export function arquivoDoNdvi(lat, lon) {
  return join(DESTINO_NDVI, `${pontoDoNdvi(lat)}_${pontoDoNdvi(lon)}.json`)
}

const espera = (ms) => new Promise((ok) => setTimeout(ok, ms))

async function baixar(lat, lon) {
  const parametros = new URLSearchParams({
    attributes: 'NDVI,pixel_reliability',
    geom: JSON.stringify({ type: 'Point', coordinates: [Number(lon), Number(lat)] }),
    start_datetime: '2015-01-01T00:00:00Z',
    end_datetime: `${new Date().toISOString().slice(0, 10)}T00:00:00Z`,
  })
  for (let tentativa = 0; tentativa < 5; tentativa++) {
    try {
      const resposta = await fetch(`${WTSS}?${parametros}`)
      if (resposta.ok) {
        const json = await resposta.json()
        const serie = json.results?.[0]?.time_series
        if (serie) return serie
      }
    } catch {
      // tenta de novo
    }
    await espera(2000 * (tentativa + 1))
  }
  return null
}

async function principal() {
  const args = Object.fromEntries(
    process.argv.slice(2).reduce((pares, valor, i, lista) => {
      if (valor.startsWith('--')) pares.push([valor.slice(2), lista[i + 1]])
      return pares
    }, []),
  )
  const maxHoras = Number(args['max-horas'] ?? 3)
  mkdirSync(DESTINO_NDVI, { recursive: true })
  const pontos = new Map()
  const leitor = createInterface({ input: createReadStream(CASOS), crlfDelay: Infinity })
  for await (const linha of leitor) {
    if (!linha) continue
    const horas = Number(linha.match(/"horas":([0-9.]+)/)[1])
    if (horas > maxHoras) continue
    const [, lon, lat] = linha.match(/"centro":\{"lon":([-0-9.]+),"lat":([-0-9.]+)\}/)
    const lista = [pontoDoNdvi(Number(lat)), pontoDoNdvi(Number(lon))]
    pontos.set(lista.join('_'), lista)
  }
  const faltam = [...pontos.values()].filter(([lat, lon]) => !existsSync(arquivoDoNdvi(lat, lon)))
  console.log(`${pontos.size} pontos, ${faltam.length} a baixar`)
  let feitos = 0
  let falhas = 0
  const fila = [...faltam]
  await Promise.all(
    Array.from({ length: 4 }, async () => {
      while (fila.length) {
        const [lat, lon] = fila.shift()
        const serie = await baixar(lat, lon)
        if (serie) writeFileSync(arquivoDoNdvi(lat, lon), JSON.stringify(serie))
        else falhas++
        if (++feitos % 100 === 0) console.log(`${feitos} de ${faltam.length} (${falhas} falhas)`)
      }
    }),
  )
  console.log(`pronto: ${feitos - falhas} baixados, ${falhas} falhas`)
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) await principal()
