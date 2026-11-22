import { describe, expect, it } from 'vitest'
import { climasAPartirDe, climasDoPassado, urlDaChuvaAntesDe, urlDoClimaPassado } from './clima_passado.js'

const DIA = 86400000
const agora = Date.UTC(2026, 10, 22, 12)
const ponto = { lat: 2.9, lon: -60.6 }

describe('urlDoClimaPassado', () => {
  it('usa a API de arquivo quando o fim tem mais de 7 dias', () => {
    const url = urlDoClimaPassado({ ...ponto, inicio: agora - 40 * DIA, fim: agora - 39 * DIA, agora })
    expect(url).toContain('archive-api.open-meteo.com/v1/archive')
    expect(url).toContain('start_date=2026-10-13')
    expect(url).toContain('end_date=2026-10-14')
    expect(url).toContain('timezone=GMT')
  })

  it('usa a previsão com past_days quando o evento é recente', () => {
    const url = urlDoClimaPassado({ ...ponto, inicio: agora - 2 * DIA, fim: agora - DIA, agora })
    expect(url).toContain('api.open-meteo.com/v1/forecast')
    expect(url).toContain('past_days=')
    expect(url).not.toContain('archive')
  })
})

describe('urlDaChuvaAntesDe', () => {
  it('pede a chuva diária dos 30 dias anteriores à data, pelo arquivo', () => {
    const url = urlDaChuvaAntesDe({ ...ponto, data: Date.UTC(2026, 1, 16), agora })
    expect(url).toContain('archive-api')
    expect(url).toContain('start_date=2026-01-17')
    expect(url).toContain('end_date=2026-02-15')
    expect(url).toContain('precipitation_sum')
  })
})

const resposta = (vento = [10, 12, 14]) => ({
  hourly: {
    time: ['2026-02-16T18:00', '2026-02-16T19:00', '2026-02-16T20:00'],
    wind_speed_10m: vento,
    wind_direction_10m: [90, 100, 110],
    relative_humidity_2m: [40, 38, 36],
    temperature_2m: [31, 32, 32],
  },
})

describe('climasDoPassado', () => {
  it('converte a resposta; a hora local de Boa Vista é UTC menos 4', () => {
    const [c] = climasDoPassado(resposta(), { curaCapim: 95 })
    expect(c.tempo).toBe(Date.UTC(2026, 1, 16, 18))
    expect(c.horaLocal).toBe(14)
    expect(c.ventoKmh).toBe(10)
    expect(c.ventoDe).toBe(90)
    expect(c.curaCapim).toBe(95)
    expect(c.umidadeCapim).toBeGreaterThan(0)
  })

  it('falha, e não devolve NaN, se faltar alguma hora', () => {
    expect(() => climasDoPassado(resposta([10, null, 14]), {})).toThrow(/faltam dados/i)
  })

  it('falha com resposta de erro do serviço', () => {
    expect(() => climasDoPassado({ error: true, reason: 'fora do intervalo' }, {})).toThrow(/fora do intervalo/)
  })
})

describe('climasAPartirDe', () => {
  it('começa na hora cheia anterior ao instante', () => {
    const climas = climasDoPassado(resposta(), {})
    const depois = climasAPartirDe(climas, Date.UTC(2026, 1, 16, 19, 40))
    expect(depois.map((c) => c.horaLocal)).toEqual([15, 16])
  })

  it('devolve lista vazia se o instante é depois do último dado', () => {
    const climas = climasDoPassado(resposta(), {})
    expect(climasAPartirDe(climas, Date.UTC(2026, 1, 17))).toEqual([])
  })
})
