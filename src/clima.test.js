import { describe, expect, it } from 'vitest'
import { climasDaPrevisao, pontoCardeal, umidadeDoCapim, ventoMedioDe } from './clima.js'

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
