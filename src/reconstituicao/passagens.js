// Passagens de satélite de um evento, direto do Painel do Fogo (Censipam):
// camada `mv_indicadores_queimadas`, um registro por passagem, com o
// perímetro acumulado do evento até ali. Funciona no Node e no navegador.

import { passagensDoGeoJSON } from './observacoes.js'

const WFS = 'https://panorama.sipam.gov.br/geoserver/painel_do_fogo/ows'
const CAMPOS = 'id_evento,dt_passagem,q_focos,area_acumulada_ha,geom_acumulada'
const TEMPO_LIMITE_MS = 12_000

/** Endereço da consulta das passagens de um evento. O ID só pode ser um número inteiro. */
export function urlDasPassagens(idEvento) {
  const id = String(idEvento).trim()
  if (!/^\d{1,12}$/.test(id)) throw new Error('ID de evento inválido')
  const parametros = new URLSearchParams({
    service: 'WFS',
    version: '2.0.0',
    request: 'GetFeature',
    typeNames: 'painel_do_fogo:mv_indicadores_queimadas',
    outputFormat: 'application/json',
    srsName: 'EPSG:4326',
    propertyName: CAMPOS,
    CQL_FILTER: `id_evento=${id}`,
    count: '5000',
  })
  return `${WFS}?${parametros}`
}

/**
 * @param {number|string} idEvento
 * @param {typeof fetch} [buscar] para teste
 */
export async function buscarPassagens(idEvento, buscar = fetch) {
  try {
    const resposta = await buscar(urlDasPassagens(idEvento), { signal: AbortSignal.timeout(TEMPO_LIMITE_MS) })
    if (!resposta.ok) throw new Error(`Painel do Fogo respondeu ${resposta.status}`)
    const passagens = passagensDoGeoJSON(await resposta.json())
    if (passagens.length === 0) throw new Error(`Evento ${idEvento} não encontrado no Painel do Fogo`)
    return passagens
  } catch (erro) {
    // estouro do tempo-limite: a tela mostra a mensagem do erro, então ela vai em português
    if (erro?.name === 'TimeoutError') throw new Error('O Painel do Fogo demorou demais para responder. Tente de novo.')
    throw erro
  }
}
