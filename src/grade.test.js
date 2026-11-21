import { describe, expect, it } from 'vitest'
import { janelaEmTornoDe } from './grade.js'

const BOA_VISTA = { lon: -60.67, lat: 2.82 }
const META = { oeste: -66, norte: 6, celulaGraus: 0.001 }

describe('janela de simulação em torno do ponto de ignição', () => {
  it('a célula de ignição contém o ponto clicado', () => {
    const { ignicao, cantos, n } = janelaEmTornoDe(BOA_VISTA, { ventoDe: 60 }, META)
    const [oeste, norte] = cantos[0]
    const [leste, sul] = cantos[2]
    const g = (leste - oeste) / n
    const lonCelula = oeste + ignicao.col * g
    const latCelula = norte - ignicao.lin * ((norte - sul) / n)
    expect(BOA_VISTA.lon).toBeGreaterThanOrEqual(lonCelula - 1e-9)
    expect(BOA_VISTA.lon).toBeLessThan(lonCelula + g + 1e-9)
    expect(BOA_VISTA.lat).toBeLessThanOrEqual(latCelula + 1e-9)
    expect(BOA_VISTA.lat).toBeGreaterThan(latCelula - g - 1e-9)
  })

  it('fica alinhada às células da grade de combustível', () => {
    const { col0, lin0, cantos } = janelaEmTornoDe(BOA_VISTA, { ventoDe: 60 }, META)
    expect(Number.isInteger(col0)).toBe(true)
    expect(Number.isInteger(lin0)).toBe(true)
    expect(cantos[0][0]).toBeCloseTo(META.oeste + col0 * 0.001, 9)
    expect(cantos[0][1]).toBeCloseTo(META.norte - lin0 * 0.001, 9)
  })

  it('tem células de cerca de 111 metros', () => {
    const { celula } = janelaEmTornoDe(BOA_VISTA, { ventoDe: 0 }, META)
    expect(celula).toBeGreaterThan(110)
    expect(celula).toBeLessThan(112)
  })

  it('com vento do norte, sobra mais grade ao sul da ignição', () => {
    const { n, ignicao } = janelaEmTornoDe(BOA_VISTA, { ventoDe: 0 }, META)
    expect(ignicao.lin).toBeLessThan(n / 2 - 100)
    expect(ignicao.col).toBe((n - 1) / 2)
  })

  it('com vento do leste, sobra mais grade a oeste da ignição', () => {
    const { n, ignicao } = janelaEmTornoDe(BOA_VISTA, { ventoDe: 90 }, META)
    expect(ignicao.col).toBeGreaterThan(n / 2 + 100)
  })
})
