import { describe, expect, it } from 'vitest'
import { mapaDeDistancias } from './lib.mjs'

describe('mapa de distâncias da calibração', () => {
  it('mede distância ortogonal e diagonal a partir de uma célula', () => {
    const n = 11
    const d = mapaDeDistancias([5 * n + 5], n)
    expect(d[5 * n + 5]).toBe(0)
    expect(d[5 * n + 9]).toBeCloseTo(4, 6)
    expect(d[1 * n + 1]).toBeCloseTo(4 * Math.SQRT2, 5)
  })

  it('usa a origem mais próxima quando há várias', () => {
    const n = 11
    const d = mapaDeDistancias([0, n * n - 1], n)
    expect(d[1]).toBeCloseTo(1, 6)
    expect(d[n * n - 2]).toBeCloseTo(1, 6)
  })
})
