import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { buscarPainel, CAMADA, frentesDoEvento, limpar, urlDaCamada } from './censipam.js'

describe('endereço da consulta', () => {
  it('pede GeoJSON da camada dentro da caixa', () => {
    const url = new URL(urlDaCamada(CAMADA.EVENTOS, [-64.9, -1.7, -58.8, 5.4]))
    expect(url.hostname).toBe('panorama.sipam.gov.br')
    expect(url.searchParams.get('typeNames')).toBe('painel_do_fogo:mv_evento_filtro')
    expect(url.searchParams.get('outputFormat')).toBe('application/json')
    expect(url.searchParams.get('bbox')).toBe('-64.9,-1.7,-58.8,5.4,EPSG:4326')
  })
})

describe('limpeza da resposta', () => {
  it('tira os campos de lista corrompidos e mantém o resto', () => {
    const limpo = limpar({
      features: [
        {
          geometry: { type: 'Polygon', coordinates: [] },
          properties: { id_evento: 7, nome_municipio: '[Ljava.lang.String;@7e70eaa1', area_total_evento: 2.4 },
        },
      ],
    })
    expect(limpo.features[0].properties).toEqual({ id_evento: 7, area_total_evento: 2.4 })
  })

  it('descarta feições sem geometria e aceita resposta vazia', () => {
    expect(limpar({ features: [{ geometry: null, properties: {} }] }).features).toEqual([])
    expect(limpar({}).features).toEqual([])
  })
})

describe('frentes de ignição de um evento', () => {
  const frente = (id_evento, classe, intervalo) => ({ properties: { id_evento, classe, intervalo } })
  const frentes = {
    features: [frente(1, 3, 4), frente(1, 1, 20), frente(1, 0, 80), frente(2, 0, 300), frente(2, 0, 76)],
  }

  it('usa as frentes das últimas 24 horas', () => {
    const r = frentesDoEvento(frentes, 1)
    expect(r.recentes).toBe(true)
    expect(r.frentes.map((f) => f.properties.classe)).toEqual([3, 1])
    expect(r.horas).toBe(4)
  })

  it('sem frente recente, usa a detecção mais nova e avisa', () => {
    const r = frentesDoEvento(frentes, 2)
    expect(r.recentes).toBe(false)
    expect(r.frentes).toHaveLength(1)
    expect(r.frentes[0].properties.intervalo).toBe(76)
    expect(r.horas).toBe(76)
  })

  it('evento sem frente nenhuma', () => {
    expect(frentesDoEvento(frentes, 99)).toEqual({ frentes: [], recentes: false, horas: null })
  })
})

describe('tempo-limite do Censipam', () => {
  const CAIXA = [-64.9, -1.7, -58.8, 5.4]
  const vazio = { type: 'FeatureCollection', features: [] }
  const COPIA = { eventos: vazio, frentes: vazio, alertas: vazio, quando: '2026-11-22T12:00:00.000Z' }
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

  it('sem resposta em 15 s, devolve a cópia guardada no navegador', async () => {
    vi.stubGlobal('fetch', vi.fn(semResposta))
    vi.stubGlobal('localStorage', { getItem: () => JSON.stringify(COPIA), setItem() {} })
    const promessa = buscarPainel(CAIXA)
    expect(AbortSignal.timeout).toHaveBeenCalledWith(15_000)
    estourar()
    expect(await promessa).toEqual({ ...COPIA, doCache: true })
  })

  it('sem resposta e sem cópia, o erro chega a quem chamou', async () => {
    vi.stubGlobal('fetch', vi.fn(semResposta))
    vi.stubGlobal('localStorage', { getItem: () => null, setItem() {} })
    const promessa = buscarPainel(CAIXA)
    expect(AbortSignal.timeout).toHaveBeenCalledWith(15_000)
    estourar()
    await expect(promessa).rejects.toMatchObject({ name: 'TimeoutError' })
  })

  describe('reserva publicada com o site', () => {
    const RESERVA = { eventos: vazio, frentes: vazio, alertas: vazio, quando: '2026-11-26T22:00:00.000Z' }
    /** O Censipam não responde; o arquivo da reserva responde na hora. */
    const soAReserva = (corpo, ok = true) => (url, opcoes) =>
      String(url).includes('painel_reserva.json') ? Promise.resolve(ok ? Response.json(corpo) : new Response('', { status: 404 })) : semResposta(url, opcoes)

    it('sem resposta e sem cópia no navegador, vale a reserva, marcada como tal', async () => {
      vi.stubGlobal('fetch', vi.fn(soAReserva(RESERVA)))
      vi.stubGlobal('localStorage', { getItem: () => null, setItem() {} })
      const promessa = buscarPainel(CAIXA, { reserva: '/dados/painel_reserva.json' })
      estourar()
      expect(await promessa).toEqual({ ...RESERVA, doCache: true, daReserva: true })
    })

    it('entre a cópia do navegador e a reserva, vale a mais nova', async () => {
      vi.stubGlobal('fetch', vi.fn(soAReserva(RESERVA)))
      const maisNova = { ...COPIA, quando: '2026-11-28T12:00:00.000Z' }
      vi.stubGlobal('localStorage', { getItem: () => JSON.stringify(maisNova), setItem() {} })
      let promessa = buscarPainel(CAIXA, { reserva: '/dados/painel_reserva.json' })
      estourar()
      expect(await promessa).toEqual({ ...maisNova, doCache: true })
      // a cópia de 22/11 é mais velha que a reserva de 26/11
      vi.stubGlobal('localStorage', { getItem: () => JSON.stringify(COPIA), setItem() {} })
      promessa = buscarPainel(CAIXA, { reserva: '/dados/painel_reserva.json' })
      estourar()
      expect(await promessa).toMatchObject({ quando: RESERVA.quando, daReserva: true })
    })

    it('reserva ausente ou fora do formato não serve: o erro chega a quem chamou', async () => {
      vi.stubGlobal('localStorage', { getItem: () => null, setItem() {} })
      vi.stubGlobal('fetch', vi.fn(soAReserva(null, false)))
      let promessa = buscarPainel(CAIXA, { reserva: '/dados/painel_reserva.json' })
      estourar()
      await expect(promessa).rejects.toMatchObject({ name: 'TimeoutError' })
      vi.stubGlobal('fetch', vi.fn(soAReserva({ coisa: 1 })))
      promessa = buscarPainel(CAIXA, { reserva: '/dados/painel_reserva.json' })
      estourar()
      await expect(promessa).rejects.toMatchObject({ name: 'TimeoutError' })
    })
  })

  it('com a rede funcionando, devolve as três camadas e guarda a cópia', async () => {
    const guardar = vi.fn()
    vi.stubGlobal('fetch', vi.fn(async () => Response.json(vazio)))
    vi.stubGlobal('localStorage', { getItem: () => null, setItem: guardar })
    const painel = await buscarPainel(CAIXA)
    expect(painel).toMatchObject({ eventos: vazio, frentes: vazio, alertas: vazio, doCache: false })
    expect(guardar).toHaveBeenCalledOnce()
  })
})
