import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { blocosDaJanela, chaveDoBloco, montarJanela } from './combustivel.js'

// grade pequena: 8 x 8 células em blocos de 4 x 4
const META = { colunas: 8, linhas: 8, bloco: 4 }

/** Bloco em que cada célula vale 10 * (número do bloco) + posição na linha. */
function blocoDeTeste(numero) {
  const dados = new Uint8Array(16)
  for (let i = 0; i < 16; i++) dados[i] = numero * 10 + (i % 4)
  return dados
}

const BLOCOS = new Map([
  ['c0_l0', blocoDeTeste(1)],
  ['c1_l0', blocoDeTeste(2)],
  ['c0_l1', blocoDeTeste(3)],
  ['c1_l1', blocoDeTeste(4)],
])

describe('blocos que uma janela toca', () => {
  it('janela dentro de um só bloco', () => {
    expect(blocosDaJanela(META, 0, 0, 3).map(chaveDoBloco)).toEqual(['c0_l0'])
  })

  it('janela que cruza os quatro blocos', () => {
    expect(blocosDaJanela(META, 2, 2, 4).map(chaveDoBloco)).toEqual(['c0_l0', 'c1_l0', 'c0_l1', 'c1_l1'])
  })

  it('ignora o que cai fora da grade', () => {
    expect(blocosDaJanela(META, -3, -3, 4).map(chaveDoBloco)).toEqual(['c0_l0'])
    expect(blocosDaJanela(META, 20, 20, 4)).toEqual([])
  })
})

describe('montagem da janela', () => {
  it('junta as células de blocos vizinhos na posição certa', () => {
    const janela = montarJanela(META, 2, 2, 4, BLOCOS)
    // linha 0 da janela = linha 2 da grade: colunas 2 e 3 do bloco 1, 0 e 1 do bloco 2
    expect([...janela.subarray(0, 4)]).toEqual([12, 13, 20, 21])
    // linha 2 da janela = linha 4 da grade: blocos 3 e 4
    expect([...janela.subarray(8, 12)]).toEqual([32, 33, 40, 41])
  })

  it('preenche com zero o que está fora da grade', () => {
    const janela = montarJanela(META, -1, -1, 3, BLOCOS)
    expect([...janela]).toEqual([0, 0, 0, 0, 10, 11, 0, 10, 11])
  })

  it('preenche com zero um bloco ausente', () => {
    const semUm = new Map(BLOCOS)
    semUm.delete('c1_l0')
    const janela = montarJanela(META, 2, 0, 4, semUm)
    expect([...janela.subarray(0, 4)]).toEqual([12, 13, 0, 0])
  })
})

describe('carga dos blocos pela rede', () => {
  // um bloco só, de 4 x 4 células; cada pixel cinza 30 vale a classe 3
  const META_REDE = { colunas: 4, linhas: 4, bloco: 4, passoCinza: 10 }
  const png = () => new Response('png', { headers: { 'content-type': 'image/png' } })
  const html = () => new Response('<!doctype html>', { headers: { 'content-type': 'text/html' } })
  let carregarJanela

  beforeEach(async () => {
    vi.resetModules() // cada teste começa com o cache de blocos vazio
    ;({ carregarJanela } = await import('./combustivel.js'))
    vi.stubGlobal('createImageBitmap', vi.fn(async () => ({ width: 4, height: 4 })))
    vi.stubGlobal('document', {
      createElement: () => ({
        getContext: () => ({
          drawImage() {},
          getImageData: () => ({ data: new Uint8ClampedArray(4 * 4 * 4).fill(30) }),
        }),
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
    await expect(carregarJanela(META_REDE, 'dados/', 0, 0, 4)).rejects.toThrow('Failed to fetch')
    const classes = await carregarJanela(META_REDE, 'dados/', 0, 0, 4)
    expect([...classes]).toEqual(new Array(16).fill(3))
    expect(buscar).toHaveBeenCalledTimes(2)
  })

  it('bloco que volta como HTML com status 200 conta como ausente', async () => {
    const buscar = vi.fn(async () => html())
    vi.stubGlobal('fetch', buscar)
    const classes = await carregarJanela(META_REDE, 'dados/', 0, 0, 4)
    expect([...classes]).toEqual(new Array(16).fill(0))
    expect(createImageBitmap).not.toHaveBeenCalled()
    // ausente de verdade: fica guardado, sem nova busca
    await carregarJanela(META_REDE, 'dados/', 0, 0, 4)
    expect(buscar).toHaveBeenCalledOnce()
  })

  it('imagem que não decodifica conta como ausente', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => png()))
    createImageBitmap.mockRejectedValue(new DOMException('The source image could not be decoded.', 'InvalidStateError'))
    const classes = await carregarJanela(META_REDE, 'dados/', 0, 0, 4)
    expect([...classes]).toEqual(new Array(16).fill(0))
  })

  it('bloco que o servidor não tem (404) segue como ausente e fica guardado', async () => {
    const buscar = vi.fn(async () => new Response('', { status: 404 }))
    vi.stubGlobal('fetch', buscar)
    expect([...(await carregarJanela(META_REDE, 'dados/', 0, 0, 4))]).toEqual(new Array(16).fill(0))
    await carregarJanela(META_REDE, 'dados/', 0, 0, 4)
    expect(buscar).toHaveBeenCalledOnce()
  })

  it.each([500, 503, 429])('resposta %i é erro de rede: lança e a simulação seguinte busca de novo', async (status) => {
    const buscar = vi.fn().mockResolvedValueOnce(new Response('', { status })).mockImplementation(async () => png())
    vi.stubGlobal('fetch', buscar)
    await expect(carregarJanela(META_REDE, 'dados/', 0, 0, 4)).rejects.toThrow(String(status))
    expect([...(await carregarJanela(META_REDE, 'dados/', 0, 0, 4))]).toEqual(new Array(16).fill(3))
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
    const promessa = carregarJanela(META_REDE, 'dados/', 0, 0, 4)
    expect(AbortSignal.timeout).toHaveBeenCalledWith(20_000)
    controles.forEach((c) => c.abort(new DOMException('signal timed out', 'TimeoutError')))
    await expect(promessa).rejects.toThrow('O mapa de combustível demorou demais para carregar. Tente de novo.')
    buscar.mockImplementation(async () => png())
    expect([...(await carregarJanela(META_REDE, 'dados/', 0, 0, 4))]).toEqual(new Array(16).fill(3))
    expect(buscar).toHaveBeenCalledTimes(2)
  })
})
