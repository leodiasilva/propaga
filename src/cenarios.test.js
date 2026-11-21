import { describe, expect, it } from 'vitest'
import { aplicarVariacao, envelope, VARIACOES } from './cenarios.js'

describe('cenários da projeção', () => {
  const climas = [{ ventoKmh: 10, ventoDe: 350, umidadeCapim: 8, curaCapim: 95 }]

  it('o primeiro cenário é o provável e não muda nada', () => {
    expect(VARIACOES[0].nome).toBe('provável')
    expect(aplicarVariacao(climas, VARIACOES[0])).toEqual(climas)
  })

  it('aplica vento, giro e umidade, com a direção entre 0 e 360 graus', () => {
    const [c] = aplicarVariacao(climas, { vento: 1.2, giro: 20, umidade: 0.5 })
    expect(c.ventoKmh).toBeCloseTo(12, 9)
    expect(c.ventoDe).toBe(10)
    expect(c.umidadeCapim).toBe(4)
    expect(c.curaCapim).toBe(95)
    const [d] = aplicarVariacao([{ ...climas[0], ventoDe: 5 }], { vento: 1, giro: -20, umidade: 1 })
    expect(d.ventoDe).toBe(345)
  })

  it('o envelope fica com a menor hora de chegada de cada célula', () => {
    const a = Float64Array.from([0, 10, Infinity, 50])
    const b = Float64Array.from([5, 3, 40, Infinity])
    expect([...envelope([a, b])]).toEqual([0, 3, 40, 50])
  })
})
