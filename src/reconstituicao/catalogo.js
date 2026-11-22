// Catálogo dos eventos de fogo que dá para reconstituir: um arquivo pequeno,
// gerado antes (scripts/reconstituicao/montar_catalogo.mjs), para buscar por ID
// e por data sem consultar o Painel do Fogo.

import { centroDasGeometrias } from '../rasterizar.js'
import { CAIXA_RORAIMA, dentroDaCaixa } from '../regiao.js'

const MIN = 60000
const DIA = 86400000
const FUSO_BOA_VISTA_MS = -4 * 3600000
export const OBSERVACOES_MINIMAS = 3
export const CAMPOS = Object.freeze(['id', 'inicio', 'fim', 'observacoes', 'areaHa', 'lon', 'lat'])

const arredondar = (x, casas) => Math.round(x * 10 ** casas) / 10 ** casas

/**
 * Monta o catálogo a partir das observações de cada evento (ver
 * `agruparObservacoes`). Só entram eventos com 3 observações ou mais e centro
 * em Roraima. Os tempos vão em minutos desde 1970, para o arquivo ficar pequeno.
 * @param {Map<number, {tempo: number, areaHa: number, geometria: object|null}[]>} porEvento
 * @returns {{campos: string[], eventos: number[][]}}
 */
export function montarCatalogo(porEvento) {
  const eventos = []
  for (const [id, observacoes] of porEvento) {
    if (observacoes.length < OBSERVACOES_MINIMAS) continue
    const ultima = observacoes.findLast((o) => o.geometria)
    if (!ultima) continue
    const centro = centroDasGeometrias([ultima.geometria])
    if (!centro || !dentroDaCaixa(centro.lon, centro.lat, CAIXA_RORAIMA)) continue
    eventos.push([
      Number(id),
      Math.round(observacoes[0].tempo / MIN),
      Math.round(observacoes.at(-1).tempo / MIN),
      observacoes.length,
      Math.round(Math.max(...observacoes.map((o) => o.areaHa))),
      arredondar(centro.lon, 4),
      arredondar(centro.lat, 4),
    ])
  }
  eventos.sort((a, b) => a[0] - b[0])
  return { campos: [...CAMPOS], eventos }
}

function lerEvento(linha) {
  const [id, inicio, fim, observacoes, areaHa, lon, lat] = linha
  return { id, inicio: inicio * MIN, fim: fim * MIN, observacoes, areaHa, lon, lat }
}

/** O evento de um ID (número ou texto), ou null. */
export function eventoPorId(catalogo, id) {
  const alvo = Number(id)
  const linha = catalogo.eventos.find((e) => e[0] === alvo)
  return linha ? lerEvento(linha) : null
}

/**
 * Eventos com observação naquele dia em Boa Vista (UTC-4), do maior para o
 * menor em área.
 * @param {string} data 'AAAA-MM-DD'
 */
export function eventosNaData(catalogo, data) {
  const [a, m, d] = data.split('-').map(Number)
  const inicioDoDia = Date.UTC(a, m - 1, d) - FUSO_BOA_VISTA_MS
  const fimDoDia = inicioDoDia + DIA
  return catalogo.eventos
    .map(lerEvento)
    .filter((e) => e.inicio < fimDoDia && e.fim >= inicioDoDia)
    .sort((x, y) => y.areaHa - x.areaHa)
}

/**
 * Lê o catálogo gerado por `montarCatalogo` (public/dados/reconstituicao/catalogo.json).
 * @param {string} url
 * @param {typeof fetch} [buscar] para teste
 */
export async function buscarCatalogo(url, buscar = fetch) {
  const resposta = await buscar(url)
  if (!resposta.ok) throw new Error(`Não foi possível carregar o catálogo de eventos (${resposta.status})`)
  const catalogo = await resposta.json()
  if (!Array.isArray(catalogo?.eventos)) throw new Error('O arquivo não é um catálogo de eventos')
  return catalogo
}

/**
 * Eventos para quem ainda não sabe o número de nenhum: escolhidos só por regra
 * (10 passagens ou mais, de 300 a 3.000 ha), os mais recentes, sem olhar medida.
 */
export function exemplosDoCatalogo(catalogo, quantos = 4) {
  return catalogo.eventos
    .map(lerEvento)
    .filter((e) => e.observacoes >= 10 && e.areaHa >= 300 && e.areaHa <= 3000)
    .sort((a, b) => b.inicio - a.inicio)
    .slice(0, quantos)
}
