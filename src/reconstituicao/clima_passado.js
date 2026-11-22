// Clima de uma data passada (vento, temperatura e umidade hora a hora, e chuva
// diária) no Open-Meteo: arquivo ERA5 para o que tem mais de 7 dias, previsão
// com `past_days` para o que é mais recente. Funciona no Node e no navegador.

import { mataPelaChuva, umidadeDoCapim } from '../clima.js'

const ARQUIVO = 'https://archive-api.open-meteo.com/v1/archive'
const PREVISAO = 'https://api.open-meteo.com/v1/forecast'
const DIA = 86400000
const DIAS_DE_ATRASO_DO_ARQUIVO = 7
const HORARIAS = 'wind_speed_10m,wind_direction_10m,relative_humidity_2m,temperature_2m'
const TEMPO_LIMITE_MS = 12_000

const dia = (ms) => new Date(ms).toISOString().slice(0, 10)
const recente = (ate, agora) => agora - ate < DIAS_DE_ATRASO_DO_ARQUIVO * DIA
const pontoEmTexto = ({ lat, lon }) => ({ latitude: lat.toFixed(3), longitude: lon.toFixed(3) })

/** Endereço do clima horário, em UTC, cobrindo de `inicio` a `fim` (ms). */
export function urlDoClimaPassado({ lat, lon, inicio, fim, agora = Date.now() }) {
  const comum = { ...pontoEmTexto({ lat, lon }), hourly: HORARIAS, wind_speed_unit: 'kmh', timezone: 'GMT' }
  if (!recente(fim, agora)) {
    return `${ARQUIVO}?${new URLSearchParams({ ...comum, start_date: dia(inicio), end_date: dia(fim) })}`
  }
  const diasAtras = Math.ceil((agora - inicio) / DIA) + 1
  return `${PREVISAO}?${new URLSearchParams({ ...comum, past_days: String(Math.min(92, diasAtras)), forecast_days: '1' })}`
}

/** Endereço da chuva diária (mm) nos 30 dias anteriores à data (ms), sem ela. */
export function urlDaChuvaAntesDe({ lat, lon, data, agora = Date.now() }) {
  const comum = { ...pontoEmTexto({ lat, lon }), daily: 'precipitation_sum', timezone: 'GMT' }
  if (!recente(data, agora)) {
    return `${ARQUIVO}?${new URLSearchParams({ ...comum, start_date: dia(data - 30 * DIA), end_date: dia(data - DIA) })}`
  }
  const diasAtras = Math.ceil((agora - data) / DIA) + 30
  return `${PREVISAO}?${new URLSearchParams({ ...comum, past_days: String(Math.min(92, diasAtras)), forecast_days: '1' })}`
}

/**
 * Converte a resposta horária (em UTC) numa lista de climas, um por hora.
 * `base` traz o que a resposta não informa (cura do capim, umidade da mata).
 */
export function climasDoPassado(resposta, base) {
  if (!resposta?.hourly) throw new Error(`Open-Meteo sem dados: ${resposta?.reason ?? 'resposta inesperada'}`)
  const h = resposta.hourly
  const campos = [h.wind_speed_10m, h.wind_direction_10m, h.relative_humidity_2m, h.temperature_2m]
  if (campos.some((lista) => lista.some((v) => v == null))) {
    throw new Error('Open-Meteo: faltam dados em algumas horas do período')
  }
  return h.time.map((hora, i) => {
    const tempo = Date.parse(`${hora}:00Z`)
    return {
      ...base,
      tempo,
      horaLocal: (new Date(tempo).getUTCHours() + 20) % 24, // Boa Vista, UTC-4
      ventoKmh: h.wind_speed_10m[i],
      ventoDe: h.wind_direction_10m[i],
      temperatura: h.temperature_2m[i],
      umidadeRelativa: h.relative_humidity_2m[i],
      umidadeCapim: umidadeDoCapim(h.temperature_2m[i], h.relative_humidity_2m[i]),
    }
  })
}

/** Os climas a partir da hora cheia anterior ao instante `tempo` (ms). */
export function climasAPartirDe(climas, tempo) {
  const hora = Math.floor(tempo / 3600000) * 3600000
  return climas.filter((c) => c.tempo >= hora)
}

async function pedir(url) {
  try {
    const resposta = await fetch(url, { signal: AbortSignal.timeout(TEMPO_LIMITE_MS) })
    if (!resposta.ok) throw new Error(`Open-Meteo respondeu ${resposta.status}`)
    return await resposta.json()
  } catch (erro) {
    // estouro do tempo-limite: a tela mostra a mensagem do erro, então ela vai em português
    if (erro?.name === 'TimeoutError') throw new Error('O serviço de clima demorou demais para responder. Tente de novo.')
    throw erro
  }
}

/** Clima horário de `inicio` a `fim` (ms), em UTC, para o ponto. */
export async function buscarClimaPassado({ lat, lon, inicio, fim }, base = {}) {
  return climasDoPassado(await pedir(urlDoClimaPassado({ lat, lon, inicio, fim })), base)
}

/** Dias sem chuva e umidade da mata na data (ms), pela chuva dos 30 dias antes. */
export async function buscarMataNaData({ lat, lon, data }) {
  const { daily } = await pedir(urlDaChuvaAntesDe({ lat, lon, data }))
  return mataPelaChuva(daily.precipitation_sum.map((v) => v ?? 0))
}
