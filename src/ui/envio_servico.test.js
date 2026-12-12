import { describe, expect, it, vi } from 'vitest'
import { URL_DO_SERVICO_DE_ENVIO } from '../config_envio.js'
import { AVISO_DE_SEGURANCA } from './aviso_texto.js'
import { enviarPeloServico, envioDiretoConfigurado, validarDestino } from './envio_servico.js'

const URL = 'https://servico.exemplo.com/'
const TEXTO = `PROPAGA · simulação de fogo\n\n${AVISO_DE_SEGURANCA}`
const responde = (status, corpo) => vi.fn(async () => new Response(JSON.stringify(corpo), { status }))

describe('enviarPeloServico', () => {
  it('sem endereço do serviço fica desligado: sem chamada, e a tela sabe o motivo', async () => {
    expect(envioDiretoConfigurado('')).toBe(false)
    expect(envioDiretoConfigurado('   ')).toBe(false)
    const buscar = vi.fn()
    const resultado = await enviarPeloServico({ canal: 'email', destino: 'pessoa@example.com', texto: TEXTO }, { url: '', buscar })
    expect(resultado).toMatchObject({ ok: false, motivo: 'nao_configurado' })
    expect(buscar).not.toHaveBeenCalled()
  })

  it('o endereço do repositório é vazio ou só https e o nome do serviço: sem caminho, consulta, usuário nem chave', () => {
    expect(URL_DO_SERVICO_DE_ENVIO).toMatch(/^(https:\/\/[a-z0-9-]+(\.[a-z0-9-]+)+)?$/)
    expect(envioDiretoConfigurado()).toBe(URL_DO_SERVICO_DE_ENVIO !== '')
  })

  it('manda POST /enviar com canal, destino normalizado e texto', async () => {
    const buscar = responde(200, { ok: true })
    const resultado = await enviarPeloServico({ canal: 'whatsapp', destino: '(95) 90000-0000', texto: TEXTO }, { url: URL, buscar })
    expect(resultado).toEqual({ ok: true })
    const [url, init] = buscar.mock.calls[0]
    expect(url).toBe('https://servico.exemplo.com/enviar')
    expect(init.method).toBe('POST')
    expect(JSON.parse(init.body)).toEqual({ canal: 'whatsapp', destino: '5595900000000', texto: TEXTO })
  })

  it('leva o token do Turnstile quando a tela tem um', async () => {
    const buscar = responde(200, { ok: true })
    await enviarPeloServico({ canal: 'email', destino: 'pessoa@example.com', texto: TEXTO, turnstile: 'token' }, { url: URL, buscar })
    expect(JSON.parse(buscar.mock.calls[0][1].body).turnstile).toBe('token')
  })

  it('destino ou texto inválido nem sai do navegador', async () => {
    const buscar = vi.fn()
    expect(await enviarPeloServico({ canal: 'email', destino: 'pessoa@', texto: TEXTO }, { url: URL, buscar })).toMatchObject({ ok: false, motivo: 'destino' })
    expect(await enviarPeloServico({ canal: 'email', destino: 'pessoa@example.com', texto: 'oi' }, { url: URL, buscar })).toMatchObject({ ok: false, motivo: 'texto' })
    expect(buscar).not.toHaveBeenCalled()
  })

  it('repassa a mensagem do serviço e separa limite, recusa e falha', async () => {
    const pedido = { canal: 'email', destino: 'pessoa@example.com', texto: TEXTO }
    expect(await enviarPeloServico(pedido, { url: URL, buscar: responde(429, { ok: false, erro: 'Muitos pedidos.' }) })).toEqual({ ok: false, motivo: 'limite', mensagem: 'Muitos pedidos.' })
    expect(await enviarPeloServico(pedido, { url: URL, buscar: responde(403, { ok: false, erro: 'Origem não permitida.' }) })).toMatchObject({ motivo: 'recusado' })
    expect(await enviarPeloServico(pedido, { url: URL, buscar: responde(502, { ok: false, erro: 'Não foi possível enviar agora.' }) })).toMatchObject({ motivo: 'servico' })
  })

  it('resposta de erro sem JSON ganha mensagem simples', async () => {
    const buscar = vi.fn(async () => new Response('<html>erro</html>', { status: 500 }))
    const resultado = await enviarPeloServico({ canal: 'email', destino: 'pessoa@example.com', texto: TEXTO }, { url: URL, buscar })
    expect(resultado.motivo).toBe('servico')
    expect(resultado.mensagem).toMatch(/Não foi possível enviar/)
  })

  it('falha de rede não lança', async () => {
    const buscar = vi.fn(async () => { throw new TypeError('Failed to fetch') })
    const resultado = await enviarPeloServico({ canal: 'email', destino: 'pessoa@example.com', texto: TEXTO }, { url: URL, buscar })
    expect(resultado).toMatchObject({ ok: false, motivo: 'rede' })
  })

  it('desiste depois do tempo-limite', async () => {
    const buscar = vi.fn((_url, { signal }) => new Promise((_, rejeitar) => signal.addEventListener('abort', () => rejeitar(new DOMException('abortado', 'AbortError')))))
    const resultado = await enviarPeloServico({ canal: 'email', destino: 'pessoa@example.com', texto: TEXTO }, { url: URL, buscar, tempoLimiteMs: 10 })
    expect(resultado).toMatchObject({ ok: false, motivo: 'tempo' })
  })

  it('valida o destino com a mesma função do serviço', () => {
    expect(validarDestino('whatsapp', '95 90000-0000')).toEqual({ ok: true, destino: '5595900000000' })
    expect(validarDestino('email', 'pessoa@').ok).toBe(false)
  })
})
