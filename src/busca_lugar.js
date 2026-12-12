// Busca de lugar ou endereço (specs/11-busca-de-lugar.md), em duas etapas:
// 1. na lista de localidades de Roraima que o próprio site publica
//    (public/dados/territorio/localidades.geojson): não sai do aparelho;
// 2. no Nominatim, o serviço de busca do OpenStreetMap, que recebe o texto
//    digitado: só quando a lista não acha nada, ou quando a pessoa, vendo os
//    lugares da lista, pede para procurar também lá.
// O texto não é guardado: nem localStorage, nem cookie, nem log. O Nominatim só
// é consultado no envio do formulário, nunca a cada tecla: a política de uso
// dele proíbe autocompletar e pede no máximo um pedido por segundo.

import { CAIXA_RORAIMA, dentroDaCaixa } from './regiao.js'

export const ENDERECO_DO_NOMINATIM = 'https://nominatim.openstreetmap.org/search'
export const CREDITO_DO_OSM = '© OpenStreetMap'
export const PAGINA_DO_CREDITO = 'https://www.openstreetmap.org/copyright'
export const MAXIMO_DE_RESULTADOS = 5
export const MINIMO_DE_LETRAS = 2
export const MAXIMO_DE_LETRAS = 120
export const TEMPO_LIMITE_MS = 10_000
// a política do Nominatim pede no máximo um pedido por segundo
export const INTERVALO_ENTRE_PEDIDOS_MS = 1_000

export const MENSAGENS = Object.freeze({
  vazio: 'Digite o nome de um lugar ou um endereço.',
  curto: `Digite pelo menos ${MINIMO_DE_LETRAS} letras.`,
  'sem-conexao': 'A busca no OpenStreetMap precisa de internet. Confira a conexão e tente de novo, ou toque no mapa para escolher o ponto.',
  'fora-do-ar':
    'O serviço de busca do OpenStreetMap está fora do ar ou ocupado. Tente de novo em instantes ou toque no mapa para escolher o ponto.',
  tempo: 'A busca demorou demais para responder. Tente de novo ou toque no mapa para escolher o ponto.',
  nada: 'Nenhum lugar com esse nome foi encontrado em Roraima. Confira a escrita, tente um nome mais curto ou toque no mapa para escolher o ponto.',
  fora: 'Esse lugar fica fora de Roraima, e o Propaga só simula dentro do estado. Toque no mapa para escolher um ponto.',
})

// vai na frente da mensagem de falta de conexão quando a busca só saiu do aparelho porque a lista não tinha o nome
export const FORA_DA_LISTA = 'A lista de lugares do site não achou esse nome.'

// a pedido da pessoa, com os lugares da lista do site ainda na tela: não dá para dizer que nada foi achado em Roraima
export const NADA_NO_OSM = 'O serviço de busca do OpenStreetMap não achou nenhum lugar com esse nome em Roraima. Os lugares da lista do site continuam aqui.'

/** Minúsculas, sem acento e sem pontuação: " Água-Boa do UNIVINI " vira "agua boa do univini". */
export function normalizar(texto) {
  return String(texto ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

// quanto menor, mais perto do que a pessoa digitou
function ordemDoNome(nome, busca) {
  if (nome === busca) return 0
  if (nome.startsWith(busca)) return 1
  if (nome.includes(` ${busca}`)) return 2
  return 3
}

/**
 * Procura o texto nos nomes das localidades do site, sem acento, sem diferença
 * de maiúsculas e aceitando parte do nome. Não usa a rede.
 * @param {string} texto o que a pessoa digitou
 * @param {object[]} localidades as feições de localidades.geojson (ponto, com `nome`, `municipio` e `tipo`)
 * @param {object} [p]
 * @param {number} [p.maximo]
 * @returns {{nome: string, descricao: string, ponto: {lon: number, lat: number}, fonte: 'site'}[]}
 *   o nome igual vem primeiro, depois o que começa pelo texto, depois o resto, em ordem alfabética
 */
export function procurarNasLocalidades(texto, localidades, { maximo = MAXIMO_DE_RESULTADOS } = {}) {
  const busca = normalizar(texto)
  if (!busca) return []
  const achados = []
  for (const feicao of localidades ?? []) {
    const nome = String(feicao?.properties?.nome ?? '').trim()
    const [lon, lat] = feicao?.geometry?.coordinates ?? []
    if (!nome || !Number.isFinite(lon) || !Number.isFinite(lat)) continue
    const nomeSimples = normalizar(nome)
    if (!nomeSimples.includes(busca)) continue
    const municipio = String(feicao.properties.municipio ?? '').trim()
    achados.push({
      ordem: ordemDoNome(nomeSimples, busca),
      lugar: { nome, descricao: municipio ? `município de ${municipio}` : 'Roraima', ponto: { lon, lat }, fonte: 'site' },
    })
  }
  achados.sort(
    (a, b) =>
      a.ordem - b.ordem || a.lugar.nome.localeCompare(b.lugar.nome, 'pt-BR') || a.lugar.descricao.localeCompare(b.lugar.descricao, 'pt-BR'),
  )
  return achados.slice(0, maximo).map((achado) => achado.lugar)
}

/**
 * O endereço da consulta ao Nominatim: só no Brasil e só dentro da caixa de Roraima.
 * @param {string} texto
 * @param {object} [p]
 * @param {number[]} [p.caixa] [oeste, sul, leste, norte]
 * @param {number} [p.maximo]
 */
export function urlDoNominatim(texto, { caixa = CAIXA_RORAIMA, maximo = MAXIMO_DE_RESULTADOS } = {}) {
  const [oeste, sul, leste, norte] = caixa
  const parametros = new URLSearchParams({
    format: 'jsonv2',
    q: String(texto ?? '').trim(),
    countrycodes: 'br',
    viewbox: `${oeste},${norte},${leste},${sul}`,
    bounded: '1',
    limit: String(maximo),
    'accept-language': 'pt-BR',
  })
  return `${ENDERECO_DO_NOMINATIM}?${parametros}`
}

// o tipo do lugar no Nominatim (`addresstype`), em palavra comum
const TIPO_DO_LUGAR = {
  city: 'cidade',
  town: 'cidade',
  city_district: 'distrito',
  village: 'vila',
  hamlet: 'povoado',
  suburb: 'bairro',
  neighbourhood: 'bairro',
  road: 'via',
}

// partes do endereço que não ajudam a escolher entre lugares de Roraima
const SOBRA_DO_ENDERECO = new Set(['brasil', 'regiao norte'])

/**
 * Lê a resposta do Nominatim (formato jsonv2). Item sem coordenada ou sem nome fica de fora.
 * @param {unknown} resposta
 * @param {object} [p]
 * @param {number} [p.maximo]
 * @returns {{nome: string, descricao: string, ponto: {lon: number, lat: number}, fonte: 'osm'}[]}
 */
export function lerRespostaDoNominatim(resposta, { maximo = MAXIMO_DE_RESULTADOS } = {}) {
  if (!Array.isArray(resposta)) return []
  const lugares = []
  for (const item of resposta) {
    // o Nominatim manda a coordenada como texto; campo vazio não vira zero
    const lon = item?.lon === '' || item?.lon == null ? NaN : Number(item.lon)
    const lat = item?.lat === '' || item?.lat == null ? NaN : Number(item.lat)
    if (!Number.isFinite(lon) || !Number.isFinite(lat)) continue
    const partes = String(item.display_name ?? '')
      .split(',')
      .map((parte) => parte.trim())
      .filter(Boolean)
    const nome = String(item.name ?? '').trim() || partes[0]
    if (!nome) continue
    const resto = (normalizar(partes[0]) === normalizar(nome) ? partes.slice(1) : partes).filter((parte) => !SOBRA_DO_ENDERECO.has(normalizar(parte)))
    const tipo = TIPO_DO_LUGAR[item.addresstype]
    lugares.push({ nome, descricao: [tipo, ...resto].filter(Boolean).join(', '), ponto: { lon, lat }, fonte: 'osm' })
    if (lugares.length >= maximo) break
  }
  return lugares
}

/** Quanto falta esperar para não passar de um pedido por segundo. */
export function esperaAteOProximoPedido(ultimoPedidoEm, agora, intervaloMs = INTERVALO_ENTRE_PEDIDOS_MS) {
  return Math.max(0, Math.min(intervaloMs, ultimoPedidoEm + intervaloMs - agora))
}

const falha = (motivo) => ({ ok: false, motivo, mensagem: MENSAGENS[motivo] })

/**
 * O mesmo teste do clique no mapa e do "Usar minha localização": o contorno do
 * estado (criarDentroDoEstado, em src/regiao.js); sem ele, a caixa envolvente.
 */
export function caiEmRoraima(ponto, dentro = null) {
  return dentro ? dentro(ponto.lon, ponto.lat) : dentroDaCaixa(ponto.lon, ponto.lat)
}

/** Um sinal que corta o pedido depois do tempo-limite, também em navegador sem `AbortSignal.timeout`. */
function sinalComLimite(ms) {
  if (typeof AbortSignal.timeout === 'function') return AbortSignal.timeout(ms)
  const controle = new AbortController()
  setTimeout(() => controle.abort(), ms)
  return controle.signal
}

/**
 * Cria a função de busca. Ela nunca lança: devolve os lugares ou o motivo da falha, com a mensagem pronta.
 * Guarda só na memória da página a hora do último pedido e a última resposta do
 * Nominatim, para a mesma busca repetida não voltar ao serviço.
 * @param {object} [p]
 * @param {typeof fetch} [p.buscar] trocado nos testes
 * @param {() => number} [p.agora]
 * @param {(ms: number) => Promise<void>} [p.esperar]
 * @param {() => boolean} [p.conectado] `false` quando o navegador diz estar sem rede
 * @param {number} [p.tempoLimiteMs]
 * @returns {(p: {texto: string, localidades?: object[], dentro?: ((lon: number, lat: number) => boolean)|null, soNoNominatim?: boolean}) =>
 *   Promise<{ok: true, fonte: 'site'|'osm', lugares: object[]} | {ok: false, motivo: string, mensagem: string}>}
 *   com `soNoNominatim`, pula a lista do site: é o pedido de quem viu os lugares da lista e quer procurar também no OpenStreetMap
 */
export function criarBuscaDeLugar({
  buscar = (...argumentos) => fetch(...argumentos),
  agora = Date.now,
  esperar = (ms) => new Promise((resolver) => setTimeout(resolver, ms)),
  conectado = () => globalThis.navigator?.onLine !== false,
  tempoLimiteMs = TEMPO_LIMITE_MS,
} = {}) {
  let ultimoPedidoEm = -Infinity
  let ultimaResposta = null // { chave, lugares }

  async function consultarNominatim(texto) {
    const chave = normalizar(texto)
    if (ultimaResposta?.chave === chave) return ultimaResposta.lugares
    if (!conectado()) return 'sem-conexao'
    const espera = esperaAteOProximoPedido(ultimoPedidoEm, agora())
    if (espera > 0) await esperar(espera)
    ultimoPedidoEm = agora()
    let resposta
    try {
      resposta = await buscar(urlDoNominatim(texto), {
        headers: { Accept: 'application/json' },
        cache: 'no-store', // o navegador não guarda a resposta, que traz o texto no endereço
        signal: sinalComLimite(tempoLimiteMs),
      })
    } catch (erro) {
      return erro?.name === 'TimeoutError' || erro?.name === 'AbortError' ? 'tempo' : 'sem-conexao'
    }
    if (!resposta?.ok) return 'fora-do-ar'
    let corpo
    try {
      corpo = await resposta.json()
    } catch {
      return 'fora-do-ar'
    }
    if (!Array.isArray(corpo)) return 'fora-do-ar'
    const lugares = lerRespostaDoNominatim(corpo)
    ultimaResposta = { chave, lugares }
    return lugares
  }

  return async function buscarLugar({ texto, localidades = [], dentro = null, soNoNominatim = false } = {}) {
    const limpo = String(texto ?? '').replace(/\s+/g, ' ').trim().slice(0, MAXIMO_DE_LETRAS)
    const busca = normalizar(limpo)
    if (!busca) return falha('vazio')
    if (busca.length < MINIMO_DE_LETRAS) return falha('curto')
    const emRoraima = (lugar) => caiEmRoraima(lugar.ponto, dentro)

    if (!soNoNominatim) {
      const doSite = procurarNasLocalidades(limpo, localidades, { maximo: Infinity }).filter(emRoraima)
      if (doSite.length > 0) return { ok: true, fonte: 'site', lugares: doSite.slice(0, MAXIMO_DE_RESULTADOS) }
    }

    const doOsm = await consultarNominatim(limpo)
    if (doOsm === 'sem-conexao' && !soNoNominatim) return { ...falha(doOsm), mensagem: `${FORA_DA_LISTA} ${MENSAGENS[doOsm]}` }
    if (typeof doOsm === 'string') return falha(doOsm)
    const semLugar = (motivo) => (soNoNominatim ? { ...falha(motivo), mensagem: NADA_NO_OSM } : falha(motivo))
    if (doOsm.length === 0) return semLugar('nada')
    const dentroDoEstado = doOsm.filter(emRoraima)
    if (dentroDoEstado.length === 0) return semLugar('fora')
    return { ok: true, fonte: 'osm', lugares: dentroDoEstado }
  }
}
