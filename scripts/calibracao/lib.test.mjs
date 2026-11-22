import { describe, expect, it } from 'vitest'
import { CLASSE, faixaDaQueima } from '../../src/motor/parametros.js'
import { comporQueima, mapaDeDistancias, mesDaQueima, mesesDesdeQueima } from './lib.mjs'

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

describe('última queima vista pelo caso', () => {
  it('só conta queimas de meses anteriores ao do caso', () => {
    const mes = mesDaQueima('2024-03-10T12:00:00Z')
    expect(mes).toBe(51)
    // camadas da mais nova à mais antiga: 2025-01 (futuro), 2024-03 (mesmo mês), 2023-09
    expect(mesesDesdeQueima([61, 51, 45, 0], mes)).toBe(6)
    expect(mesesDesdeQueima([61, 51], mes)).toBe(0)
    expect(mesesDesdeQueima([0, 0], mes)).toBe(0)
  })

  it('põe a faixa da queima só no capim', () => {
    const classes = Uint8Array.from([CLASSE.LAVRADO, CLASSE.FLORESTA, CLASSE.PASTO, CLASSE.NAO_QUEIMA])
    const queima = Uint8Array.from([5, 5, 0, 5])
    const saida = comporQueima(classes, queima)
    expect(faixaDaQueima(saida[0])).toBe(2)
    expect(saida[1]).toBe(CLASSE.FLORESTA)
    expect(saida[2]).toBe(CLASSE.PASTO)
    expect(saida[3]).toBe(CLASSE.NAO_QUEIMA)
  })
})
