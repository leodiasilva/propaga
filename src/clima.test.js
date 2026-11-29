import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  buscarChuvaRecente,
  buscarPrevisao,
  climasDaPrevisao,
  curaPeloVerdor,
  deficitDePressaoDeVapor,
  diasSemChuva,
  mataPelaChuva,
  pontoCardeal,
  umidadeDaMata,
  umidadeDoCapim,
  umidadeDoCapimPorDpv,
  ventoMedioDe,
} from './clima.js'

describe('umidade do capim', () => {
  it('tarde quente e seca dá capim seco; madrugada úmida dá capim úmido', () => {
    const tarde = umidadeDoCapim(34, 40)
    const madrugada = umidadeDoCapim(24, 90)
    expect(tarde).toBeGreaterThan(6)
    expect(tarde).toBeLessThan(10)
    expect(madrugada).toBeGreaterThan(15)
  })

  it('fica entre 2% e 30%', () => {
    expect(umidadeDoCapim(45, 5)).toBe(2)
    expect(umidadeDoCapim(5, 100)).toBeLessThanOrEqual(30)
  })
})

describe('previsão do Open-Meteo', () => {
  const resposta = {
    hourly: {
      time: ['2026-11-21T17:00', '2026-11-21T18:00'],
      wind_speed_10m: [6.5, 7.2],
      wind_direction_10m: [34, 356],
      relative_humidity_2m: [49, 54],
      temperature_2m: [33.6, 32.0],
    },
  }

  it('vira um clima por hora, com o que a previsão não informa vindo da base', () => {
    const climas = climasDaPrevisao(resposta, { curaCapim: 95, umidadeSerrapilheira: 30 })
    expect(climas).toHaveLength(2)
    expect(climas[0]).toMatchObject({ ventoKmh: 6.5, ventoDe: 34, curaCapim: 95, umidadeSerrapilheira: 30 })
    expect(climas[1].ventoDe).toBe(356)
    expect(climas[0].horaLocal).toBe(Number(resposta.hourly.time[0].slice(11, 13)))
    expect(climas[0].umidadeCapim).toBeCloseTo(umidadeDoCapim(33.6, 49), 9)
  })
})

describe('direção média do vento', () => {
  it('trata a virada dos 360 graus', () => {
    const media = ventoMedioDe([
      { ventoDe: 350, ventoKmh: 10 },
      { ventoDe: 10, ventoKmh: 10 },
    ])
    expect(Math.min(media, 360 - media)).toBeLessThan(1e-6)
  })

  it('dá mais peso ao vento mais forte', () => {
    const media = ventoMedioDe([
      { ventoDe: 0, ventoKmh: 2 },
      { ventoDe: 90, ventoKmh: 20 },
    ])
    expect(media).toBeGreaterThan(80)
  })
})

describe('ponto cardeal', () => {
  it('nomeia as direções', () => {
    expect(pontoCardeal(0)).toBe('norte')
    expect(pontoCardeal(50)).toBe('nordeste')
    expect(pontoCardeal(356)).toBe('norte')
    expect(pontoCardeal(225)).toBe('sudoeste')
  })
})

describe('secura da mata e déficit de pressão de vapor', () => {
  it('conta os dias seguidos sem chuva até o último dia, com limiar de 1 mm', () => {
    expect(diasSemChuva([5, 0, 0.5, 1, 0])).toBe(4)
    expect(diasSemChuva([0, 0, 3])).toBe(0)
    expect(diasSemChuva([])).toBe(0)
  })

  it('a umidade da mata cai com os dias sem chuva e para no valor seco', () => {
    const p = { umida: 30, seca: 10, dias: 20 }
    expect(umidadeDaMata(0, p)).toBe(30)
    expect(umidadeDaMata(10, p)).toBe(20)
    expect(umidadeDaMata(60, p)).toBe(10)
    expect(umidadeDaMata(null, p)).toBe(30)
  })

  it('a mata passa do limiar de queima com cerca de 4 dias sem chuva acima de 3 mm', () => {
    expect(mataPelaChuva([10, 2, 2, 2]).dias).toBe(3)
    expect(mataPelaChuva([10, 2, 2, 2]).umidade).toBeGreaterThan(23)
    expect(mataPelaChuva([10, 0, 0, 0, 0]).umidade).toBeLessThan(23)
    expect(mataPelaChuva([0, 0, 0, 20]).umidade).toBe(30)
  })

  it('o DPV cresce com o calor e o ar seco, e o capim seca junto', () => {
    expect(deficitDePressaoDeVapor(25, 100)).toBe(0)
    expect(deficitDePressaoDeVapor(35, 30)).toBeCloseTo(3.93, 1)
    expect(umidadeDoCapimPorDpv(35, 30)).toBeLessThan(umidadeDoCapimPorDpv(22, 90))
  })
})

describe('cura do capim pelo verdor relativo do NDVI', () => {
  it('vai de 0% no mais verde a 100% no mais seco do pixel', () => {
    expect(curaPeloVerdor(0.8, 0.3, 0.8)).toBe(0)
    expect(curaPeloVerdor(0.3, 0.3, 0.8)).toBe(100)
    expect(curaPeloVerdor(0.55, 0.3, 0.8)).toBeCloseTo(50, 9)
  })

  it('limita fora dos extremos e recusa dado ruim', () => {
    expect(curaPeloVerdor(0.1, 0.3, 0.8)).toBe(100)
    expect(curaPeloVerdor(0.9, 0.3, 0.8)).toBe(0)
    expect(curaPeloVerdor(0.5, 0.5, 0.5)).toBeNull()
    expect(curaPeloVerdor(Number.NaN, 0.3, 0.8)).toBeNull()
  })
})

describe('tempo-limite do Open-Meteo', () => {
  const PONTO = { lon: -60.67, lat: 2.82 }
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

  it.each([
    ['a previsão', buscarPrevisao],
    ['a chuva recente', buscarChuvaRecente],
  ])('%s desiste depois de 12 s sem resposta', async (_, buscar) => {
    vi.stubGlobal('fetch', vi.fn(semResposta))
    const promessa = buscar(PONTO)
    expect(AbortSignal.timeout).toHaveBeenCalledWith(12_000)
    estourar()
    await expect(promessa).rejects.toMatchObject({ name: 'TimeoutError' })
  })

  it('dia sem valor de chuva conta como dia seco (erra para o lado prudente)', async () => {
    const responder = (serie) => vi.stubGlobal('fetch', vi.fn(async () => Response.json({ daily: { precipitation_sum: serie } })))
    // o último valor é o dia de hoje, que não entra
    responder([5, null, undefined, 'x', 0])
    const chuvas = await buscarChuvaRecente(PONTO)
    expect(chuvas).toEqual([5, 0, 0, 0])
    expect(diasSemChuva(chuvas, 3)).toBe(3)
    responder([null, null, null])
    expect(diasSemChuva(await buscarChuvaRecente(PONTO), 3)).toBe(2)
  })

  it('resposta sem a série de chuva é falha, não seca', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({})))
    await expect(buscarChuvaRecente(PONTO)).rejects.toThrow()
  })

  it('com a rede funcionando, devolve o mesmo de antes', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ daily: { precipitation_sum: [0, null, 4.2, 9] } })))
    expect(await buscarChuvaRecente(PONTO)).toEqual([0, 0, 4.2])
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ hourly: { time: [] } })))
    expect(await buscarPrevisao(PONTO)).toEqual({ hourly: { time: [] } })
  })
})
