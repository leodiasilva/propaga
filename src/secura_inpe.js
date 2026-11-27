// Dias seguidos sem chuva do INPE (Programa Queimadas) perto do fogo, lidos dos
// focos de calor do TerraBrasilis: a mesma fonte com que a regra da mata foi
// tirada e com que a calibração e a validação foram medidas. A chuva do
// Open-Meteo fica como reserva (src/clima.js).
//
// Por quê: nos fogos ativos de 22 a 25/11/2026, a contagem do Open-Meteo deu a
// mata como úmida (menos de 4 dias) em 48 de 234 fogos-dia em que o INPE, no
// mesmo lugar e dia, contava 4 ou mais (mediana de 21), e a mediana geral foi de
// 8 dias contra 18 (scripts/calibracao/concordancia_chuva_ao_vivo.py). O valor
// por foco é o mesmo da grade do INPE da calibração (correlação de 0,94; do
// mesmo lado dos 4 dias em 96% dos focos de 2025).

const WFS = 'https://terrabrasilis.dpi.inpe.br/queimadas/geoserver/ows'
// sem resposta nesse tempo, a tela segue com o Open-Meteo
const TEMPO_LIMITE_MS = 8_000
const FUSO_MS = 4 * 3600 * 1000 // America/Boa_Vista, UTC-4 o ano todo

/**
 * `raioGraus`: meia largura da caixa em torno do ponto, cerca de 11 km, a
 * célula do NDSC do INPE. `dias`: o foco mais velho que vale. O INPE preenche
 * o número uma vez por dia, para os focos da véspera, por volta das 8h UTC.
 */
export const SECURA_PELO_INPE = Object.freeze({ raioGraus: 0.1, dias: 4 })

const diaLocal = (data) => new Date(data.getTime() - FUSO_MS).toISOString().slice(0, 10)
const dias = (de, ate) => Math.round((Date.parse(ate) - Date.parse(de)) / 86_400_000)

/** Endereço da consulta WFS: só os focos com o número, na caixa em torno do ponto, dos últimos dias. */
export function urlDosFocosComSecura({ lon, lat }, agora = new Date()) {
  const r = SECURA_PELO_INPE.raioGraus
  const desde = new Date(agora.getTime() - SECURA_PELO_INPE.dias * 86_400_000).toISOString().slice(0, 19)
  // a camada do mês recomeça no dia 1; nos primeiros dias, a do ano ainda tem o fim do mês anterior
  const camada = new Date(agora.getTime() - FUSO_MS).getUTCDate() <= SECURA_PELO_INPE.dias ? 'ano_atual' : 'mesatual'
  const f = (v) => v.toFixed(2)
  const parametros = new URLSearchParams({
    service: 'WFS',
    version: '2.0.0',
    request: 'GetFeature',
    typeNames: `dados_abertos:focos_${camada}_br_todosats`,
    outputFormat: 'application/json',
    propertyName: 'numero_dias_sem_chuva,data_hora_gmt',
    count: '500',
    CQL_FILTER:
      `numero_dias_sem_chuva IS NOT NULL AND data_hora_gmt >= '${desde}Z'` +
      ` AND latitude BETWEEN ${f(lat - r)} AND ${f(lat + r)} AND longitude BETWEEN ${f(lon - r)} AND ${f(lon + r)}`,
  })
  return `${WFS}?${parametros}`
}

/**
 * Dias sem chuva até ontem pelos focos do INPE: a mediana dos focos do dia
 * mais recente com o número, mais os dias passados desde então até ontem
 * (supõe que não choveu nesses dias; erra para o lado seco). `null` sem foco
 * com o número.
 * @returns {{dias: number, dataDoInpe: string, focos: number} | null}
 */
export function diasSemChuvaDosFocos(features, agora = new Date()) {
  const ontem = diaLocal(new Date(agora.getTime() - 86_400_000))
  const limite = diaLocal(new Date(agora.getTime() - SECURA_PELO_INPE.dias * 86_400_000))
  const porDia = new Map()
  for (const { properties: p } of features ?? []) {
    const v = p?.numero_dias_sem_chuva
    if (v == null || !(v >= 0) || !p.data_hora_gmt) continue
    const dia = diaLocal(new Date(p.data_hora_gmt))
    if (dia < limite || dia > ontem) continue
    if (!porDia.has(dia)) porDia.set(dia, [])
    porDia.get(dia).push(v)
  }
  if (!porDia.size) return null
  const dataDoInpe = [...porDia.keys()].sort().at(-1)
  const valores = porDia.get(dataDoInpe).sort((a, b) => a - b)
  const mediana = valores[Math.floor((valores.length - 1) / 2)]
  return { dias: mediana + dias(dataDoInpe, ontem), dataDoInpe, focos: valores.length }
}

/** Busca no TerraBrasilis os dias sem chuva perto do ponto. Lança erro se o INPE não responder. */
export async function buscarDiasSemChuvaDoInpe(ponto, agora = new Date()) {
  const resposta = await fetch(urlDosFocosComSecura(ponto, agora), { signal: AbortSignal.timeout(TEMPO_LIMITE_MS) })
  if (!resposta.ok) throw new Error(`INPE respondeu ${resposta.status}`)
  const { features } = await resposta.json()
  return diasSemChuvaDosFocos(features, agora)
}
