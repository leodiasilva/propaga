import { describe, expect, it } from 'vitest'
import { CAIXA_RORAIMA, CENTRO_RORAIMA, dentroDaCaixa } from './regiao.js'

describe('região de Roraima', () => {
  it('contém Boa Vista', () => {
    expect(dentroDaCaixa(-60.67, 2.82)).toBe(true)
  })

  it('contém os extremos do estado: Monte Caburaí e o sul do Rio Branco', () => {
    expect(dentroDaCaixa(-60.21, 5.27)).toBe(true)
    expect(dentroDaCaixa(-61.85, -1.58)).toBe(true)
  })

  it('não contém Manaus nem Brasília', () => {
    expect(dentroDaCaixa(-60.02, -3.12)).toBe(false)
    expect(dentroDaCaixa(-47.93, -15.78)).toBe(false)
  })

  it('tem o centro dentro da própria caixa', () => {
    expect(dentroDaCaixa(...CENTRO_RORAIMA)).toBe(true)
    expect(CAIXA_RORAIMA).toHaveLength(4)
  })
})
