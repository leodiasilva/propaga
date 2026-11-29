// Previsão do tempo por hora (Open-Meteo) convertida no clima que o motor usa.

const API = 'https://api.open-meteo.com/v1/forecast'
// sem resposta nesse tempo, a busca desiste e quem chamou segue sem a previsão
const TEMPO_LIMITE_MS = 12_000
export const HORAS_DE_PREVISAO = 13 // a hora atual e as 12 seguintes

/**
 * Umidade do capim morto (%) a partir da temperatura (°C) e da umidade
 * relativa do ar (%). É a relação de McArthur usada no medidor de fogo em
 * capim da CSIRO: equação 3.8 de Cruz e outros (2015), que a atribui ao
 * gráfico de McArthur (1966); o boletim CSIRO PyroPage 19 a atribui à tabela
 * de McArthur (1960) posta em equação por Cheney e outros (1989). O piso de
 * 2% e o teto de 30% são escolha nossa. Vale para capim totalmente curado;
 * não foi medida no lavrado.
 */
export function umidadeDoCapim(temperatura, umidadeRelativa) {
  const umidade = 9.58 - 0.205 * temperatura + 0.138 * umidadeRelativa
  return Math.min(30, Math.max(2, umidade))
}

/**
 * Umidade da serrapilheira (%) pelos dias seguidos sem chuva (chuva <= 1 mm,
 * a definição do INPE): cai em linha reta de `umida` (no dia da chuva) até
 * `seca` depois de `dias` dias, e fica nela. Sem o número de dias, devolve
 * `umida`.
 */
export function umidadeDaMata(diasSemChuva, { umida = 30, seca = 10, dias = 30 } = {}) {
  if (diasSemChuva == null || !(diasSemChuva >= 0)) return umida
  return umida - (umida - seca) * Math.min(1, diasSemChuva / dias)
}

/** Dias seguidos sem chuva até o fim de uma lista de chuvas diárias (mm). */
export function diasSemChuva(chuvasDiarias, limiar = 1) {
  let dias = 0
  for (let i = chuvasDiarias.length - 1; i >= 0 && chuvasDiarias[i] <= limiar; i--) dias++
  return dias
}

/**
 * Cura do capim (%) pelo verdor relativo do NDVI (Burgan e Hartford, 1993;
 * aplicado à cura do capim por Newnham e outros, 2011): o NDVI do momento é
 * posto entre o mais seco (`minimo`) e o mais verde (`maximo`) já vistos no
 * mesmo pixel. Verdor relativo 1 = capim todo verde (cura 0%); 0 = todo seco
 * (cura 100%). Sem a regressão de campo de Newnham, que não existe para o
 * lavrado, a cura é 100 menos o verdor relativo em porcentagem.
 */
export function curaPeloVerdor(ndvi, minimo, maximo) {
  if (![ndvi, minimo, maximo].every(Number.isFinite) || !(maximo > minimo)) return null
  const verdor = Math.min(1, Math.max(0, (ndvi - minimo) / (maximo - minimo)))
  return 100 * (1 - verdor)
}

/** Déficit de pressão de vapor (kPa), pela fórmula de Tetens. */
export function deficitDePressaoDeVapor(temperatura, umidadeRelativa) {
  const saturacao = 0.6108 * Math.exp((17.27 * temperatura) / (temperatura + 237.3))
  return Math.max(0, saturacao * (1 - umidadeRelativa / 100))
}

/**
 * Alternativa testada e não adotada (variante C da calibração): umidade do
 * material morto fino (%) pelo déficit de pressão de vapor, na forma
 * exponencial de Resco de Dios et al. (2015). Os coeficientes não foram
 * conferidos no artigo. Fica só para repetir o teste; a tela não a usa.
 */
export function umidadeDoCapimPorDpv(temperatura, umidadeRelativa) {
  const umidade = 5.43 + 52.91 * Math.exp(-0.64 * deficitDePressaoDeVapor(temperatura, umidadeRelativa))
  return Math.min(30, Math.max(2, umidade))
}

/**
 * Converte a resposta horária do Open-Meteo numa lista de climas, um por hora.
 * `base` traz o que a previsão não informa (cura do capim, umidade da mata).
 */
export function climasDaPrevisao(resposta, base) {
  const h = resposta.hourly
  return h.time.map((hora, i) => ({
    ...base,
    hora,
    // a previsão vem no fuso de Boa Vista: "2026-11-22T14:00"
    horaLocal: Number(hora.slice(11, 13)),
    ventoKmh: h.wind_speed_10m[i],
    ventoDe: h.wind_direction_10m[i],
    temperatura: h.temperature_2m[i],
    umidadeRelativa: h.relative_humidity_2m[i],
    umidadeCapim: umidadeDoCapim(h.temperature_2m[i], h.relative_humidity_2m[i]),
  }))
}

/** Direção média de onde o vento vem (graus), ponderada pela velocidade. */
export function ventoMedioDe(climas) {
  let leste = 0
  let norte = 0
  for (const c of climas) {
    const rad = (c.ventoDe * Math.PI) / 180
    leste += Math.sin(rad) * c.ventoKmh
    norte += Math.cos(rad) * c.ventoKmh
  }
  if (Math.hypot(leste, norte) < 1e-9) return climas[0]?.ventoDe ?? 0
  return ((Math.atan2(leste, norte) * 180) / Math.PI + 360) % 360
}

const PONTOS_CARDEAIS = ['norte', 'nordeste', 'leste', 'sudeste', 'sul', 'sudoeste', 'oeste', 'noroeste']

/** Nome do ponto cardeal mais próximo de um azimute em graus. */
export function pontoCardeal(graus) {
  return PONTOS_CARDEAIS[Math.round((((graus % 360) + 360) % 360) / 45) % 8]
}

/**
 * Secura da mata pelos dias sem chuva. A mata passa do limiar de queima (23%)
 * com cerca de 4 dias sem chuva: é onde o fogo em floresta começa a aparecer
 * mais do que o esperado nos incêndios de Roraima (docs/pesquisa/calibracao.md).
 * No navegador, os dias vêm primeiro do INPE (src/secura_inpe.js). Esta é a
 * reserva: a chuva do Open-Meteo, em que um dia só conta como chuvoso acima de
 * 3 mm. Com esse limiar, a contagem do ERA5 concordava com a do INPE em 85% dos
 * casos da calibração; nos fogos ativos de novembro de 2026, a do Open-Meteo
 * concordou em 79% e errou quase sempre para o lado úmido.
 */
export const MATA_PELA_CHUVA = Object.freeze({ umida: 30, seca: 8, dias: 12, limiarChuva: 3 })

/**
 * Chuva diária (mm) dos últimos 30 dias, sem o dia de hoje. Um dia sem valor
 * na resposta conta como sem chuva: erra para o lado seco (mata mais
 * inflamável), que é o lado prudente do projeto.
 */
export async function buscarChuvaRecente({ lon, lat }) {
  const parametros = new URLSearchParams({
    latitude: lat.toFixed(3),
    longitude: lon.toFixed(3),
    daily: 'precipitation_sum',
    past_days: '30',
    forecast_days: '1',
    timezone: 'America/Boa_Vista',
  })
  const resposta = await fetch(`${API}?${parametros}`, { signal: AbortSignal.timeout(TEMPO_LIMITE_MS) })
  if (!resposta.ok) throw new Error(`Open-Meteo respondeu ${resposta.status}`)
  const { daily } = await resposta.json()
  // o último valor é hoje, ainda incompleto
  return daily.precipitation_sum.slice(0, -1).map((v) => (Number.isFinite(v) ? v : 0))
}

/** Umidade da serrapilheira e dias sem chuva a partir da chuva diária. */
export function mataPelaChuva(chuvasDiarias) {
  const dias = diasSemChuva(chuvasDiarias, MATA_PELA_CHUVA.limiarChuva)
  return { dias, umidade: umidadeDaMata(dias, MATA_PELA_CHUVA) }
}

/** Busca no Open-Meteo a previsão horária para um ponto. */
export async function buscarPrevisao({ lon, lat }) {
  const parametros = new URLSearchParams({
    latitude: lat.toFixed(3),
    longitude: lon.toFixed(3),
    hourly: 'wind_speed_10m,wind_direction_10m,relative_humidity_2m,temperature_2m',
    forecast_hours: String(HORAS_DE_PREVISAO),
    wind_speed_unit: 'kmh',
    timezone: 'America/Boa_Vista',
  })
  const resposta = await fetch(`${API}?${parametros}`, { signal: AbortSignal.timeout(TEMPO_LIMITE_MS) })
  if (!resposta.ok) throw new Error(`Open-Meteo respondeu ${resposta.status}`)
  return resposta.json()
}
