import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { decodificarAltitude, montarAltitude } from './relevo.js'

describe('altitude codificada em RGB', () => {
  it('lê R * 256 + G e marca sem dado quando B é zero', () => {
    const px = Uint8Array.from([
      0, 85, 255, 255, // 85 m
      10, 252, 255, 255, // 2812 m (Monte Roraima)
      0, 0, 0, 255, // sem dado
    ])
    const a = decodificarAltitude(px)
    expect(a[0]).toBe(85)
    expect(a[1]).toBe(2812)
    expect(Number.isNaN(a[2])).toBe(true)
  })

  it('preenche com NaN o que cai fora dos blocos carregados', () => {
    const meta = { colunas: 4, linhas: 4, bloco: 2 }
    const blocos = new Map([['c0_l0', Float32Array.from([1, 2, 3, 4])]])
    const janela = montarAltitude(meta, 1, 1, 2, blocos)
    expect(janela[0]).toBe(4)
    expect(Number.isNaN(janela[1])).toBe(true)
    expect(Number.isNaN(janela[3])).toBe(true)
  })
})

describe('carga dos blocos de altitude pela rede', () => {
  // um bloco só, de 2 x 2 células, todas a 85 m
  const META_REDE = { colunas: 2, linhas: 2, bloco: 2 }
  const PIXELS = Uint8ClampedArray.from([0, 85, 255, 255, 0, 85, 255, 255, 0, 85, 255, 255, 0, 85, 255, 255])
  const png = () => new Response('png', { headers: { 'content-type': 'image/png' } })
  const html = () => new Response('<!doctype html>', { headers: { 'content-type': 'text/html' } })
  const semAltitude = (janela) => [...janela].every(Number.isNaN)
  let carregarAltitude

  beforeEach(async () => {
    vi.resetModules() // cada teste começa com o cache de blocos vazio
    ;({ carregarAltitude } = await import('./relevo.js'))
    vi.stubGlobal('createImageBitmap', vi.fn(async () => ({ width: 2, height: 2 })))
    vi.stubGlobal('document', {
      createElement: () => ({
        getContext: () => ({ drawImage() {}, getImageData: () => ({ data: PIXELS }) }),
      }),
    })
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  /** Servidor que nunca responde: só o sinal encerra a espera. */
  const semResposta = (url, { signal } = {}) =>
    new Promise((_, rejeitar) => signal?.addEventListener('abort', () => rejeitar(signal.reason)))

  it('depois de uma falha de rede, a simulação seguinte busca o bloco de novo', async () => {
    const buscar = vi.fn().mockRejectedValueOnce(new TypeError('Failed to fetch')).mockImplementation(async () => png())
    vi.stubGlobal('fetch', buscar)
    await expect(carregarAltitude(META_REDE, 'dados/', 0, 0, 2)).rejects.toThrow('Failed to fetch')
    const altitude = await carregarAltitude(META_REDE, 'dados/', 0, 0, 2)
    expect([...altitude]).toEqual([85, 85, 85, 85])
    expect(buscar).toHaveBeenCalledTimes(2)
  })

  it('bloco que volta como HTML com status 200 conta como ausente', async () => {
    const buscar = vi.fn(async () => html())
    vi.stubGlobal('fetch', buscar)
    expect(semAltitude(await carregarAltitude(META_REDE, 'dados/', 0, 0, 2))).toBe(true)
    expect(createImageBitmap).not.toHaveBeenCalled()
    // ausente de verdade: fica guardado, sem nova busca
    await carregarAltitude(META_REDE, 'dados/', 0, 0, 2)
    expect(buscar).toHaveBeenCalledOnce()
  })

  it('imagem que não decodifica conta como ausente', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => png()))
    createImageBitmap.mockRejectedValue(new DOMException('The source image could not be decoded.', 'InvalidStateError'))
    expect(semAltitude(await carregarAltitude(META_REDE, 'dados/', 0, 0, 2))).toBe(true)
  })

  it('bloco fora do Brasil (404) segue sem altitude e fica guardado', async () => {
    const buscar = vi.fn(async () => new Response('', { status: 404 }))
    vi.stubGlobal('fetch', buscar)
    expect(semAltitude(await carregarAltitude(META_REDE, 'dados/', 0, 0, 2))).toBe(true)
    await carregarAltitude(META_REDE, 'dados/', 0, 0, 2)
    expect(buscar).toHaveBeenCalledOnce()
  })

  it.each([500, 503, 429])('resposta %i é erro de rede: lança e a simulação seguinte busca de novo', async (status) => {
    const buscar = vi.fn().mockResolvedValueOnce(new Response('', { status })).mockImplementation(async () => png())
    vi.stubGlobal('fetch', buscar)
    await expect(carregarAltitude(META_REDE, 'dados/', 0, 0, 2)).rejects.toThrow(String(status))
    expect([...(await carregarAltitude(META_REDE, 'dados/', 0, 0, 2))]).toEqual([85, 85, 85, 85])
    expect(buscar).toHaveBeenCalledTimes(2)
  })

  it('sem resposta em 20 s, desiste, avisa em português e não guarda a falha', async () => {
    const controles = []
    vi.spyOn(AbortSignal, 'timeout').mockImplementation(() => {
      controles.push(new AbortController())
      return controles.at(-1).signal
    })
    const buscar = vi.fn(semResposta)
    vi.stubGlobal('fetch', buscar)
    const promessa = carregarAltitude(META_REDE, 'dados/', 0, 0, 2)
    expect(AbortSignal.timeout).toHaveBeenCalledWith(20_000)
    controles.forEach((c) => c.abort(new DOMException('signal timed out', 'TimeoutError')))
    await expect(promessa).rejects.toThrow('O relevo demorou demais para carregar. Tente de novo.')
    buscar.mockImplementation(async () => png())
    expect([...(await carregarAltitude(META_REDE, 'dados/', 0, 0, 2))]).toEqual([85, 85, 85, 85])
    expect(buscar).toHaveBeenCalledTimes(2)
  })
})
