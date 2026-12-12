import { describe, expect, it, vi } from 'vitest'
import { AVISO_DE_SEGURANCA } from '../../src/ui/aviso_texto.js'
import { ASSUNTO_DO_EMAIL, atender, cabeNoTetoDiario, chamadaDaEvolution, chamadaDoResend, origensPermitidas } from './index.js'

// Tudo aqui é de mentira: nenhuma chave, endereço ou pessoa real.
const ORIGEM = 'https://site.exemplo.com'
const TEXTO = `PROPAGA · simulação de fogo\n\n${AVISO_DE_SEGURANCA}`

function kvFalso(inicial = {}) {
  const dados = new Map(Object.entries(inicial))
  return {
    dados,
    get: async (chave) => dados.get(chave) ?? null,
    put: async (chave, valor) => void dados.set(chave, valor),
  }
}

function ambiente(extra = {}) {
  return {
    RESEND_CHAVE: 're_chave_de_teste',
    RESEND_REMETENTE: 'Propaga <aviso@exemplo.com>',
    EVOLUTION_URL: 'https://evolution.exemplo.com/',
    EVOLUTION_INSTANCIA: 'instancia de teste',
    EVOLUTION_CHAVE: 'chave-de-teste',
    ORIGENS_PERMITIDAS: `${ORIGEM}/, http://localhost:5173`,
    LIMITE_POR_IP: { limit: vi.fn(async () => ({ success: true })) },
    CONTADOR: kvFalso(),
    ...extra,
  }
}

function pedido(corpo, { origem = ORIGEM, metodo = 'POST', caminho = '/enviar' } = {}) {
  return new Request(`https://servico.exemplo.com${caminho}`, {
    method: metodo,
    headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '203.0.113.7', ...(origem ? { Origin: origem } : {}) },
    body: metodo === 'POST' ? (typeof corpo === 'string' ? corpo : JSON.stringify(corpo)) : undefined,
  })
}

const buscarOk = () => vi.fn(async () => new Response('{"id":"x"}', { status: 200 }))

describe('montagem das chamadas', () => {
  it('Resend: POST com a chave no cabeçalho, um destinatário, assunto e texto puro', () => {
    const { url, init } = chamadaDoResend(ambiente(), 'pessoa@example.com', TEXTO)
    expect(url).toBe('https://api.resend.com/emails')
    expect(init.method).toBe('POST')
    expect(init.headers.Authorization).toBe('Bearer re_chave_de_teste')
    expect(JSON.parse(init.body)).toEqual({ from: 'Propaga <aviso@exemplo.com>', to: ['pessoa@example.com'], subject: ASSUNTO_DO_EMAIL, text: TEXTO })
    expect(ASSUNTO_DO_EMAIL).toBe('Simulação de fogo do Propaga')
  })

  it('Resend: o assunto diz que é simulação e leva o lugar do fogo, que é a segunda linha do aviso', () => {
    const comLugar = `PROPAGA · simulação de fogo em Roraima\nA 15 km de Tezão (Bonfim)\nEvento 1, ativo\n\n${AVISO_DE_SEGURANCA}`
    const { init } = chamadaDoResend(ambiente(), 'pessoa@example.com', comLugar)
    const { subject, text } = JSON.parse(init.body)
    expect(subject).toBe('Simulação de fogo do Propaga: A 15 km de Tezão (Bonfim)')
    expect(text).toBe(comLugar)
  })

  it('Resend: assunto sempre numa linha só e curto; texto que não abre como o aviso fica sem lugar', () => {
    const longo = `PROPAGA · simulação de fogo\n${'Caracaraí '.repeat(20)}\n\n${AVISO_DE_SEGURANCA}`
    const assunto = JSON.parse(chamadaDoResend(ambiente(), 'pessoa@example.com', longo).init.body).subject
    expect(assunto).not.toMatch(/[\r\n]/)
    expect(Array.from(assunto).length).toBeLessThanOrEqual(78)
    const outro = `Outra coisa\nlinha qualquer\n\n${AVISO_DE_SEGURANCA}`
    expect(JSON.parse(chamadaDoResend(ambiente(), 'pessoa@example.com', outro).init.body).subject).toBe(ASSUNTO_DO_EMAIL)
  })

  it('Evolution: sendText na instância, chave em apikey, número e texto', () => {
    const { url, init } = chamadaDaEvolution(ambiente(), '5595900000000', TEXTO)
    expect(url).toBe('https://evolution.exemplo.com/message/sendText/instancia%20de%20teste')
    expect(init.headers.apikey).toBe('chave-de-teste')
    expect(JSON.parse(init.body)).toEqual({ number: '5595900000000', text: TEXTO })
  })

  it('Evolution v1: corpo no formato antigo', () => {
    const { init } = chamadaDaEvolution(ambiente({ EVOLUTION_FORMATO: 'v1' }), '5595900000000', TEXTO)
    expect(JSON.parse(init.body)).toEqual({ number: '5595900000000', textMessage: { text: TEXTO } })
  })
})

describe('origem e rota', () => {
  it('lê a lista de origens sem barra no fim', () => {
    expect(origensPermitidas(ambiente())).toEqual([ORIGEM, 'http://localhost:5173'])
    expect(origensPermitidas({})).toEqual([])
  })

  it('recusa origem fora da lista e pedido sem origem, sem chamar provedor', async () => {
    const buscar = buscarOk()
    const corpo = { canal: 'email', destino: 'pessoa@example.com', texto: TEXTO }
    expect((await atender(pedido(corpo, { origem: 'https://outro.exemplo.com' }), ambiente(), buscar)).status).toBe(403)
    expect((await atender(pedido(corpo, { origem: null }), ambiente(), buscar)).status).toBe(403)
    expect(buscar).not.toHaveBeenCalled()
  })

  it('responde ao preflight com a origem permitida', async () => {
    const resposta = await atender(pedido(null, { metodo: 'OPTIONS' }), ambiente(), buscarOk())
    expect(resposta.status).toBe(204)
    expect(resposta.headers.get('Access-Control-Allow-Origin')).toBe(ORIGEM)
  })

  it('outro caminho dá 404 e outro método dá 405', async () => {
    expect((await atender(pedido({}, { caminho: '/' }), ambiente(), buscarOk())).status).toBe(404)
    expect((await atender(pedido(null, { metodo: 'GET' }), ambiente(), buscarOk())).status).toBe(405)
  })
})

describe('POST /enviar', () => {
  it('envia e-mail pelo Resend e responde ok com CORS', async () => {
    const buscar = buscarOk()
    const resposta = await atender(pedido({ canal: 'email', destino: 'pessoa@example.com', texto: TEXTO }), ambiente(), buscar)
    expect(resposta.status).toBe(200)
    expect(await resposta.json()).toEqual({ ok: true })
    expect(resposta.headers.get('Access-Control-Allow-Origin')).toBe(ORIGEM)
    expect(buscar).toHaveBeenCalledTimes(1)
    expect(buscar.mock.calls[0][0]).toBe('https://api.resend.com/emails')
  })

  it('envia WhatsApp pela Evolution com o telefone normalizado', async () => {
    const buscar = buscarOk()
    const resposta = await atender(pedido({ canal: 'whatsapp', destino: '(95) 90000-0000', texto: TEXTO }), ambiente(), buscar)
    expect(resposta.status).toBe(200)
    const [url, init] = buscar.mock.calls[0]
    expect(url).toContain('/message/sendText/')
    expect(JSON.parse(init.body).number).toBe('5595900000000')
  })

  it('recusa destino inválido, texto que não é o aviso e JSON quebrado', async () => {
    const buscar = buscarOk()
    const casos = [
      { canal: 'email', destino: 'a@example.com, b@example.com', texto: TEXTO },
      { canal: 'whatsapp', destino: '+1 202 555 0100', texto: TEXTO },
      { canal: 'sms', destino: '5595900000000', texto: TEXTO },
      { canal: 'email', destino: 'pessoa@example.com', texto: 'Mensagem qualquer' },
      '{ quebrado',
      '[]',
    ]
    for (const caso of casos) {
      const resposta = await atender(pedido(caso), ambiente(), buscar)
      expect(resposta.status).toBe(400)
      expect((await resposta.json()).ok).toBe(false)
    }
    expect(buscar).not.toHaveBeenCalled()
  })

  it('limite por IP: 429 sem chamar provedor, com o IP como chave', async () => {
    const buscar = buscarOk()
    const env = ambiente({ LIMITE_POR_IP: { limit: vi.fn(async () => ({ success: false })) } })
    const resposta = await atender(pedido({ canal: 'email', destino: 'pessoa@example.com', texto: TEXTO }), env, buscar)
    expect(resposta.status).toBe(429)
    expect(env.LIMITE_POR_IP.limit).toHaveBeenCalledWith({ key: '203.0.113.7' })
    expect(buscar).not.toHaveBeenCalled()
  })

  it('teto diário: conta cada envio e para no teto', async () => {
    const buscar = buscarOk()
    const env = ambiente({ TETO_DIARIO: '2' })
    const corpo = { canal: 'email', destino: 'pessoa@example.com', texto: TEXTO }
    expect((await atender(pedido(corpo), env, buscar)).status).toBe(200)
    expect((await atender(pedido(corpo), env, buscar)).status).toBe(200)
    expect((await atender(pedido(corpo), env, buscar)).status).toBe(429)
    expect(buscar).toHaveBeenCalledTimes(2)
  })

  it('o contador guarda só a data e o total, nunca destinatário ou texto', async () => {
    const env = ambiente()
    await atender(pedido({ canal: 'email', destino: 'pessoa@example.com', texto: TEXTO }), env, buscarOk())
    const guardado = JSON.stringify([...env.CONTADOR.dados])
    expect(guardado).toMatch(/^\[\["envios:\d{4}-\d{2}-\d{2}","1"\]\]$/)
  })

  it('cabeNoTetoDiario usa o teto padrão quando a variável não é número', async () => {
    const dia = new Date('2026-12-12T15:00:00Z')
    expect(await cabeNoTetoDiario({ TETO_DIARIO: 'abc', CONTADOR: kvFalso({ 'envios:2026-12-12': '199' }) }, dia)).toBe(true)
    expect(await cabeNoTetoDiario({ CONTADOR: kvFalso({ 'envios:2026-12-12': '200' }) }, dia)).toBe(false)
  })

  it('sem as ligações ou sem os segredos do canal: 503, sem chamar provedor', async () => {
    const buscar = buscarOk()
    const corpo = { canal: 'whatsapp', destino: '5595900000000', texto: TEXTO }
    expect((await atender(pedido(corpo), ambiente({ CONTADOR: undefined }), buscar)).status).toBe(503)
    expect((await atender(pedido(corpo), ambiente({ EVOLUTION_CHAVE: undefined }), buscar)).status).toBe(503)
    expect(buscar).not.toHaveBeenCalled()
  })

  it('falha do provedor vira 502 em português, sem vazar a resposta dele nem registrar dados', async () => {
    const registro = vi.spyOn(console, 'error').mockImplementation(() => {})
    const buscar = vi.fn(async () => new Response('{"message":"detalhe interno do provedor"}', { status: 422 }))
    const resposta = await atender(pedido({ canal: 'email', destino: 'pessoa@example.com', texto: TEXTO }), ambiente(), buscar)
    const corpo = await resposta.text()
    expect(resposta.status).toBe(502)
    expect(corpo).not.toContain('detalhe interno')
    const registrado = registro.mock.calls.flat().join(' ')
    expect(registrado).not.toContain('pessoa@example.com')
    expect(registrado).not.toContain('PROPAGA')
    registro.mockRestore()
  })

  it('erro de rede no provedor também vira 502', async () => {
    const registro = vi.spyOn(console, 'error').mockImplementation(() => {})
    const buscar = vi.fn(async () => { throw new Error('sem rede') })
    const resposta = await atender(pedido({ canal: 'whatsapp', destino: '5595900000000', texto: TEXTO }), ambiente(), buscar)
    expect(resposta.status).toBe(502)
    registro.mockRestore()
  })

  it('Turnstile desligado sem o segredo; ligado, exige token aprovado', async () => {
    const corpo = { canal: 'email', destino: 'pessoa@example.com', texto: TEXTO }
    const env = ambiente({ TURNSTILE_SEGREDO: 'segredo-de-teste' })

    const semToken = buscarOk()
    expect((await atender(pedido(corpo), env, semToken)).status).toBe(403)
    expect(semToken).not.toHaveBeenCalled()

    const reprova = vi.fn(async () => Response.json({ success: false }))
    expect((await atender(pedido({ ...corpo, turnstile: 'token' }), env, reprova)).status).toBe(403)
    expect(reprova).toHaveBeenCalledTimes(1)

    const aprova = vi.fn(async (url) => (url.includes('siteverify') ? Response.json({ success: true }) : new Response('{}', { status: 200 })))
    expect((await atender(pedido({ ...corpo, turnstile: 'token' }), env, aprova)).status).toBe(200)
    expect(JSON.parse(aprova.mock.calls[0][1].body)).toEqual({ secret: 'segredo-de-teste', response: 'token', remoteip: '203.0.113.7' })
    expect(aprova).toHaveBeenCalledTimes(2)
  })
})
