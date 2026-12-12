// Serviço de envio do aviso do Propaga (Cloudflare Worker).
// O site é estático e não pode guardar chave; este serviço guarda as chaves
// como segredos e faz o envio: e-mail pelo Resend, WhatsApp pela Evolution API.
// Não registra nem guarda destinatário ou texto.

import { assuntoDoAviso, assuntoDoTexto, validarDestino, validarTexto } from '../../src/envio_regras.js'

/** O assunto de um aviso sem o lugar do fogo. Com o lugar, vale assuntoDoTexto. */
export const ASSUNTO_DO_EMAIL = assuntoDoAviso()
export const TETO_DIARIO_PADRAO = 200
const TAMANHO_MAXIMO_DO_PEDIDO = 16 * 1024 // bytes
const TEMPO_LIMITE_DO_PROVEDOR_MS = 10_000
const URL_DO_RESEND = 'https://api.resend.com/emails'
const URL_DO_TURNSTILE = 'https://challenges.cloudflare.com/turnstile/v0/siteverify'

const OBRIGATORIAS = {
  email: ['RESEND_CHAVE', 'RESEND_REMETENTE'],
  whatsapp: ['EVOLUTION_URL', 'EVOLUTION_INSTANCIA', 'EVOLUTION_CHAVE'],
}

/** Lista de origens permitidas, de "https://a.exemplo, https://b.exemplo". */
export function origensPermitidas(env) {
  return String(env.ORIGENS_PERMITIDAS ?? '')
    .split(',')
    .map((o) => o.trim().replace(/\/+$/, ''))
    .filter(Boolean)
}

function cabecalhosCors(origem) {
  return {
    'Access-Control-Allow-Origin': origem,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  }
}

function responder(status, corpo, origem = null) {
  return new Response(JSON.stringify(corpo), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...(origem ? cabecalhosCors(origem) : {}),
    },
  })
}

const erro = (status, mensagem, origem) => responder(status, { ok: false, erro: mensagem }, origem)

/** A chamada ao Resend para um e-mail em texto puro; o assunto leva o lugar do fogo, tirado do aviso. */
export function chamadaDoResend(env, destino, texto) {
  return {
    url: URL_DO_RESEND,
    init: {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_CHAVE}`,
        'Content-Type': 'application/json',
        'User-Agent': 'propaga-servico-envio',
      },
      body: JSON.stringify({ from: env.RESEND_REMETENTE, to: [destino], subject: assuntoDoTexto(texto), text: texto }),
    },
  }
}

/** A chamada de envio de texto da Evolution API (v2; EVOLUTION_FORMATO=v1 usa o corpo antigo). */
export function chamadaDaEvolution(env, destino, texto) {
  const base = String(env.EVOLUTION_URL).replace(/\/+$/, '')
  const corpo = env.EVOLUTION_FORMATO === 'v1' ? { number: destino, textMessage: { text: texto } } : { number: destino, text: texto }
  return {
    url: `${base}/message/sendText/${encodeURIComponent(env.EVOLUTION_INSTANCIA)}`,
    init: {
      method: 'POST',
      headers: { apikey: env.EVOLUTION_CHAVE, 'Content-Type': 'application/json' },
      body: JSON.stringify(corpo),
    },
  }
}

async function chamar({ url, init }, buscar) {
  try {
    const resposta = await buscar(url, { ...init, signal: AbortSignal.timeout(TEMPO_LIMITE_DO_PROVEDOR_MS) })
    return resposta.ok ? { ok: true } : { ok: false, status: resposta.status }
  } catch {
    return { ok: false, status: 0 }
  }
}

async function turnstileAprova(env, token, ip, buscar) {
  if (typeof token !== 'string' || token === '' || token.length > 2048) return false
  try {
    const resposta = await buscar(URL_DO_TURNSTILE, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ secret: env.TURNSTILE_SEGREDO, response: token, ...(ip ? { remoteip: ip } : {}) }),
      signal: AbortSignal.timeout(TEMPO_LIMITE_DO_PROVEDOR_MS),
    })
    return (await resposta.json()).success === true
  } catch {
    return false
  }
}

/**
 * Conta mais um envio no dia (UTC) e diz se ainda cabe no teto. A contagem no
 * KV não é atômica: sob rajada, o total pode passar um pouco do teto.
 */
export async function cabeNoTetoDiario(env, agora = new Date()) {
  const teto = Number.parseInt(env.TETO_DIARIO, 10) > 0 ? Number.parseInt(env.TETO_DIARIO, 10) : TETO_DIARIO_PADRAO
  const chave = `envios:${agora.toISOString().slice(0, 10)}`
  const usados = Number.parseInt(await env.CONTADOR.get(chave), 10) || 0
  if (usados >= teto) return false
  await env.CONTADOR.put(chave, String(usados + 1), { expirationTtl: 2 * 24 * 60 * 60 })
  return true
}

async function lerPedido(request) {
  const bruto = await request.text()
  if (bruto.length > TAMANHO_MAXIMO_DO_PEDIDO) return null
  try {
    const pedido = JSON.parse(bruto)
    return pedido && typeof pedido === 'object' && !Array.isArray(pedido) ? pedido : null
  } catch {
    return null
  }
}

/**
 * @param {Request} request
 * @param {object} env segredos e ligações do Worker
 * @param {typeof fetch} [buscar] trocado nos testes
 */
export async function atender(request, env, buscar = fetch) {
  const { pathname } = new URL(request.url)
  if (pathname !== '/enviar') return erro(404, 'Endereço não encontrado.')

  // Confere a origem. Não é autenticação: fora do navegador o cabeçalho pode ser forjado.
  const origem = request.headers.get('Origin')
  if (!origem || !origensPermitidas(env).includes(origem)) return erro(403, 'Origem não permitida.')

  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cabecalhosCors(origem) })
  if (request.method !== 'POST') return erro(405, 'Use POST.', origem)

  if (!env.LIMITE_POR_IP || !env.CONTADOR) return erro(503, 'O serviço de envio não está configurado.', origem)

  const ip = request.headers.get('CF-Connecting-IP') ?? ''
  const { success } = await env.LIMITE_POR_IP.limit({ key: ip || 'sem-ip' })
  if (!success) return erro(429, 'Muitos pedidos em pouco tempo. Espere um minuto e tente de novo.', origem)

  const pedido = await lerPedido(request)
  if (!pedido) return erro(400, 'Pedido inválido.', origem)
  const { canal, texto } = pedido

  const destino = validarDestino(canal, pedido.destino)
  if (!destino.ok) return erro(400, destino.erro, origem)
  const textoOk = validarTexto(texto)
  if (!textoOk.ok) return erro(400, textoOk.erro, origem)

  if (OBRIGATORIAS[canal].some((nome) => !env[nome])) return erro(503, 'Este canal de envio não está configurado.', origem)

  if (env.TURNSTILE_SEGREDO && !(await turnstileAprova(env, pedido.turnstile, ip, buscar))) {
    return erro(403, 'A verificação contra robôs falhou. Recarregue a página e tente de novo.', origem)
  }

  if (!(await cabeNoTetoDiario(env))) return erro(429, 'O limite de envios de hoje foi atingido. Copie o aviso e envie pelo seu aplicativo.', origem)

  const chamada = canal === 'email' ? chamadaDoResend(env, destino.destino, texto) : chamadaDaEvolution(env, destino.destino, texto)
  const resultado = await chamar(chamada, buscar)
  if (!resultado.ok) {
    // só o canal e o código de resposta: nunca destinatário, texto ou corpo do provedor
    console.error(`falha no provedor: canal=${canal} status=${resultado.status}`)
    return erro(502, 'Não foi possível enviar agora. Copie o aviso e envie pelo seu aplicativo.', origem)
  }
  return responder(200, { ok: true }, origem)
}

export default {
  async fetch(request, env) {
    try {
      return await atender(request, env)
    } catch {
      return erro(500, 'Erro no serviço de envio.')
    }
  },
}
