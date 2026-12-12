import { afterEach, describe, expect, it, vi } from 'vitest'
import { MENSAGENS, localizarEmRoraima, pedirPosicao } from './localizacao.js'

// navegadores de mentira: nenhum teste toca na localização de verdade
const queResponde = (longitude, latitude) => ({
  getCurrentPosition: vi.fn((certo) => certo({ coords: { longitude, latitude } })),
})
const queFalha = (code) => ({ getCurrentPosition: (_, errado) => errado({ code }) })
const queNaoResponde = { getCurrentPosition: () => {} }

afterEach(() => vi.useRealTimers())

describe('pedirPosicao', () => {
  it('devolve longitude e latitude, e mais nada', async () => {
    const geo = queResponde(-60.67, 2.82)
    await expect(pedirPosicao({ geo })).resolves.toEqual({ lon: -60.67, lat: 2.82 })
    expect(geo.getCurrentPosition).toHaveBeenCalledTimes(1)
  })

  it('sem suporte do navegador, diz isso', async () => {
    await expect(pedirPosicao({ geo: undefined })).rejects.toMatchObject({ motivo: 'sem-suporte', message: MENSAGENS['sem-suporte'] })
    await expect(pedirPosicao({ geo: {} })).rejects.toMatchObject({ motivo: 'sem-suporte' })
  })

  it('traduz permissão negada, posição indisponível e tempo esgotado', async () => {
    await expect(pedirPosicao({ geo: queFalha(1) })).rejects.toMatchObject({ motivo: 'negada' })
    await expect(pedirPosicao({ geo: queFalha(2) })).rejects.toMatchObject({ motivo: 'indisponivel' })
    await expect(pedirPosicao({ geo: queFalha(3) })).rejects.toMatchObject({ motivo: 'tempo' })
    await expect(pedirPosicao({ geo: queFalha(99) })).rejects.toMatchObject({ motivo: 'indisponivel' })
  })

  it('resposta sem coordenada conta como indisponível', async () => {
    await expect(pedirPosicao({ geo: queResponde(undefined, NaN) })).rejects.toMatchObject({ motivo: 'indisponivel' })
  })

  it('desiste sozinho quando o navegador nunca responde', async () => {
    vi.useFakeTimers()
    const pedido = pedirPosicao({ geo: queNaoResponde, tempoLimiteMs: 5000 })
    const conferido = expect(pedido).rejects.toMatchObject({ motivo: 'tempo', message: MENSAGENS.tempo })
    await vi.advanceTimersByTimeAsync(5000)
    await conferido
  })
})

describe('localizarEmRoraima', () => {
  it('em Boa Vista, devolve o ponto', async () => {
    await expect(localizarEmRoraima({ geo: queResponde(-60.67, 2.82) })).resolves.toEqual({ ok: true, ponto: { lon: -60.67, lat: 2.82 } })
  })

  it('em Manaus, avisa que está fora do estado e não devolve ponto', async () => {
    const fora = await localizarEmRoraima({ geo: queResponde(-60.02, -3.12) })
    expect(fora).toEqual({ ok: false, motivo: 'fora', mensagem: MENSAGENS.fora })
  })

  it('usa o contorno do estado quando ele veio, e não a caixa', async () => {
    const dentro = vi.fn(() => false)
    const fora = await localizarEmRoraima({ geo: queResponde(-60.67, 2.82), dentro })
    expect(dentro).toHaveBeenCalledWith(-60.67, 2.82)
    expect(fora.motivo).toBe('fora')
  })

  it('nunca lança: o erro vira mensagem', async () => {
    await expect(localizarEmRoraima({ geo: queFalha(1) })).resolves.toEqual({ ok: false, motivo: 'negada', mensagem: MENSAGENS.negada })
    await expect(localizarEmRoraima({ geo: null })).resolves.toMatchObject({ ok: false, motivo: 'sem-suporte' })
  })

  it('todas as mensagens são frases simples, sem jargão', () => {
    for (const mensagem of Object.values(MENSAGENS)) expect(mensagem).not.toMatch(/geolocation|timeout|permission|erro \d/i)
  })
})
