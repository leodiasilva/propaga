import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { buscarPassagens, eventoGrande, tempoLimiteDasPassagens, urlDasPassagens } from './passagens.js'

describe('urlDasPassagens', () => {
  it('filtra pelo id do evento na camada de evolução do Painel do Fogo', () => {
    const url = urlDasPassagens(7223179)
    expect(url).toContain('panorama.sipam.gov.br/geoserver/painel_do_fogo/ows')
    expect(url).toContain('mv_indicadores_queimadas')
    expect(decodeURIComponent(url)).toContain('id_evento=7223179')
  })

  it('aceita o id como texto de dígitos', () => {
    expect(decodeURIComponent(urlDasPassagens('6484309'))).toContain('id_evento=6484309')
  })

  it('recusa o que não for número inteiro (nada de filtro livre vindo do campo de busca)', () => {
    expect(() => urlDasPassagens('1 OR 1=1')).toThrow('ID de evento inválido')
    expect(() => urlDasPassagens('')).toThrow('ID de evento inválido')
    expect(() => urlDasPassagens('12.5')).toThrow('ID de evento inválido')
  })
})

const geometria = { type: 'Polygon', coordinates: [[[0, 0], [1, 0], [1, 1], [0, 0]]] }
const resposta = (corpo, ok = true, status = 200) => ({ ok, status, json: async () => corpo })

describe('buscarPassagens', () => {
  it('devolve as passagens do evento', async () => {
    const fetcher = vi.fn(async () =>
      resposta({
        features: [{ geometry: geometria, properties: { dt_passagem: '2026-02-16T18:00:00Z', area_acumulada_ha: 50, q_focos: 4 } }],
      }),
    )
    const passagens = await buscarPassagens(7223179, fetcher)
    expect(passagens).toHaveLength(1)
    expect(passagens[0].areaHa).toBe(50)
    expect(fetcher).toHaveBeenCalledOnce()
  })

  it('avisa quando o evento não existe', async () => {
    await expect(buscarPassagens(1, async () => resposta({ features: [] }))).rejects.toThrow(/não encontrado/)
  })

  it('avisa quando o serviço falha', async () => {
    await expect(buscarPassagens(1, async () => resposta({}, false, 503))).rejects.toThrow(/503/)
  })
})

describe('tempo-limite das passagens', () => {
  let controles

  beforeEach(() => {
    controles = []
    // no lugar do relógio: o teste dispara o estouro quando quiser
    vi.spyOn(AbortSignal, 'timeout').mockImplementation(() => {
      const controle = new AbortController()
      controles.push(controle)
      return controle.signal
    })
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  /** Servidor que nunca responde: só o sinal encerra a espera. */
  const semResposta = (url, { signal } = {}) =>
    new Promise((_, rejeitar) => signal?.addEventListener('abort', () => rejeitar(signal.reason)))
  const estourar = () => controles.forEach((c) => c.abort(new DOMException('signal timed out', 'TimeoutError')))

  it('desiste depois de 12 s sem resposta e avisa em português', async () => {
    const promessa = buscarPassagens(7223179, semResposta)
    expect(AbortSignal.timeout).toHaveBeenCalledWith(12_000)
    estourar()
    await expect(promessa).rejects.toThrow('O Painel do Fogo demorou demais para responder. Tente de novo.')
  })

  it('evento grande (o 4272324, de 122.720 ha) espera até 60 s e o aviso diz que ele é grande', async () => {
    const promessa = buscarPassagens(4272324, semResposta, { tempoLimiteMs: tempoLimiteDasPassagens(122720) })
    expect(AbortSignal.timeout).toHaveBeenCalledWith(60_000)
    estourar()
    await expect(promessa).rejects.toThrow(/muito grande/)
  })

  it('o tempo-limite pelo tamanho: 12 s para o comum e para o tamanho desconhecido', () => {
    expect(tempoLimiteDasPassagens(536)).toBe(12_000)
    expect(tempoLimiteDasPassagens(undefined)).toBe(12_000)
    expect(tempoLimiteDasPassagens(20_000)).toBe(60_000)
    expect(eventoGrande(122720)).toBe(true)
    expect(eventoGrande(3000)).toBe(false)
    expect(eventoGrande(undefined)).toBe(false)
  })

  it('o estouro durante a leitura do corpo dá o mesmo aviso', async () => {
    const lento = async (url, { signal } = {}) => ({ ok: true, status: 200, json: () => semResposta(url, { signal }) })
    const promessa = buscarPassagens(7223179, lento)
    await Promise.resolve() // deixa a resposta chegar; o corpo fica preso
    estourar()
    await expect(promessa).rejects.toThrow(/demorou demais/)
  })

  it('erro de rede passa como veio, para a tela reconhecer pelo tipo', async () => {
    const semRede = async () => {
      throw new TypeError('Failed to fetch')
    }
    await expect(buscarPassagens(1, semRede)).rejects.toBeInstanceOf(TypeError)
  })
})
