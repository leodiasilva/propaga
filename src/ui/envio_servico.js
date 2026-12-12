// Envio direto do aviso pelo serviço de envio (servico-envio/). O site não tem
// chave nenhuma: só pede ao serviço, que confere tudo de novo e faz o envio.
// Sem serviço configurado, ou em qualquer falha, a tela cai nos botões que
// abrem o WhatsApp e o e-mail da própria pessoa.

import { URL_DO_SERVICO_DE_ENVIO } from '../config_envio.js'
import { validarDestino, validarTexto } from '../envio_regras.js'

export { validarDestino }

export const TEMPO_LIMITE_MS = 15_000

/** O texto de privacidade para a tela, ao lado do campo de destino. */
export const TEXTO_DE_PRIVACIDADE =
  'O telefone ou e-mail informado é usado só para este envio. Ele passa pelo serviço de envio do Propaga e pelo provedor da mensagem (Resend, no e-mail; WhatsApp, pela Evolution API) e não é guardado pelo Propaga.'

const falha = (motivo, mensagem) => ({ ok: false, motivo, mensagem })

/** Há serviço de envio configurado? */
export function envioDiretoConfigurado(url = URL_DO_SERVICO_DE_ENVIO) {
  return typeof url === 'string' && url.trim() !== ''
}

/**
 * Pede ao serviço o envio do aviso. Nunca lança: devolve o resultado.
 * @param {{canal: 'email'|'whatsapp', destino: string, texto: string, turnstile?: string}} pedido
 * @param {{url?: string, buscar?: typeof fetch, tempoLimiteMs?: number}} [opcoes] trocadas nos testes
 * @returns {Promise<{ok: true} | {ok: false, motivo: 'nao_configurado'|'destino'|'texto'|'tempo'|'rede'|'limite'|'recusado'|'servico', mensagem: string}>}
 */
export async function enviarPeloServico({ canal, destino, texto, turnstile }, { url = URL_DO_SERVICO_DE_ENVIO, buscar = globalThis.fetch, tempoLimiteMs = TEMPO_LIMITE_MS } = {}) {
  if (!envioDiretoConfigurado(url)) return falha('nao_configurado', 'O envio direto não está configurado. Use os botões que abrem o seu WhatsApp ou o seu e-mail.')

  const destinoOk = validarDestino(canal, destino)
  if (!destinoOk.ok) return falha('destino', destinoOk.erro)
  const textoOk = validarTexto(texto)
  if (!textoOk.ok) return falha('texto', textoOk.erro)

  const controle = new AbortController()
  const relogio = setTimeout(() => controle.abort(), tempoLimiteMs)
  try {
    const resposta = await buscar(`${url.trim().replace(/\/+$/, '')}/enviar`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ canal, destino: destinoOk.destino, texto, ...(turnstile ? { turnstile } : {}) }),
      signal: controle.signal,
    })
    if (resposta.ok) return { ok: true }
    const corpo = await resposta.json().catch(() => null)
    const mensagem = typeof corpo?.erro === 'string' && corpo.erro ? corpo.erro : 'Não foi possível enviar agora. Copie o aviso e envie pelo seu aplicativo.'
    if (resposta.status === 429) return falha('limite', mensagem)
    return falha(resposta.status >= 500 ? 'servico' : 'recusado', mensagem)
  } catch {
    if (controle.signal.aborted) return falha('tempo', 'O envio demorou demais. Confira a conexão ou copie o aviso e envie pelo seu aplicativo.')
    return falha('rede', 'Sem conexão com o serviço de envio. Copie o aviso e envie pelo seu aplicativo.')
  } finally {
    clearTimeout(relogio)
  }
}
