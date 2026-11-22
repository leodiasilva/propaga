import { describe, expect, it } from 'vitest'
import { alcance, erroDeHora, medir, razaoDeVelocidade, tauB } from './medidas.js'

const HORA = 3600000
const MIN = 60000
const observacoes = [0, 1, 2].map((h) => ({ tempo: h * HORA, areaHa: 1, focos: 1, geometria: null }))

describe('tauB', () => {
  it('vale 1 para a mesma ordem e -1 para a ordem inversa', () => {
    expect(tauB([1, 2, 3, 4], [1, 2, 3, 4])).toBe(1)
    expect(tauB([1, 2, 3, 4], [4, 3, 2, 1])).toBe(-1)
  })

  it('vale 0 quando as ordens não têm relação', () => {
    expect(tauB([1, 1, 2, 2], [1, 2, 1, 2])).toBe(0)
  })

  it('trata empates (tau-b)', () => {
    expect(tauB([1, 1, 2], [1, 2, 3])).toBeCloseTo(Math.sqrt(2 / 3), 10)
  })

  it('é NaN quando um dos lados não varia', () => {
    expect(tauB([1, 1, 1], [1, 2, 3])).toBeNaN()
  })
})

// segmento k = 1: de 0 a 1 h; células 1 e 3 são da observação 1, a 2 é da observação 2
const observada = Int16Array.from([0, 1, 2, 1, -1])
const segmento1 = (chegadas) => ({
  k: 1,
  de: 0,
  ate: HORA,
  frente: [0],
  novas: [1, 3],
  chegada: Float64Array.from(chegadas),
})

describe('erroDeHora', () => {
  it('é zero dentro do intervalo, e mede atraso e adiantamento fora dele', () => {
    // célula 1: 30 min (dentro, 0); célula 3: 90 min (0,5 h tarde);
    // célula 2: 30 min, mas só apareceu na observação 2, entre 1 h e 2 h (0,5 h cedo)
    const s = segmento1([0, 30, 30, 90, Infinity])
    const r = erroDeHora({ segmentos: [s], observacoes, observada })
    expect(r.n).toBe(3)
    expect(r.medianaHoras).toBeCloseTo(0.5, 10)
  })

  it('é zero quando tudo cai dentro do intervalo, e não conta o que não chegou', () => {
    const s = segmento1([0, 20, Infinity, 50, Infinity])
    const r = erroDeHora({ segmentos: [s], observacoes, observada })
    expect(r).toEqual({ medianaHoras: 0, n: 2 })
  })

  it('devolve null sem nenhuma célula alcançada', () => {
    const s = segmento1([0, Infinity, Infinity, Infinity, Infinity])
    expect(erroDeHora({ segmentos: [s], observacoes, observada })).toEqual({ medianaHoras: null, n: 0 })
  })
})

describe('alcance', () => {
  it('é a fração das células novas alcançadas até a passagem seguinte', () => {
    const s1 = segmento1([0, 30, 0, Infinity, 0]) // das novas [1, 3]: só a 1
    const s2 = { k: 2, de: HORA, ate: 2 * HORA, frente: [1], novas: [4, 2], chegada: Float64Array.from([0, 0, 120, 0, 30]) }
    // s2: novas [4, 2]; a 4 chega em 30 min (dentro); a 2 em 120 min (depois de 60 min)
    expect(alcance({ segmentos: [s1, s2] })).toBe(0.5)
  })
})

describe('razaoDeVelocidade', () => {
  it('compara a área simulada com a observada em cada segmento e dá a mediana', () => {
    // seg 1: 4 células simuladas até a passagem (1 a 4), 2 observadas: razão 2
    const s1 = { k: 1, de: 0, ate: HORA, frente: [0], novas: [1, 2], chegada: Float64Array.from([0, 10, 20, 30, 40, Infinity]) }
    // seg 2: 1 célula simulada, 2 observadas: razão 0,5
    const s2 = { k: 2, de: HORA, ate: 2 * HORA, frente: [1], novas: [2, 3], chegada: Float64Array.from([Infinity, 0, 55, 90, Infinity, Infinity]) }
    expect(razaoDeVelocidade({ segmentos: [s1, s2] })).toEqual({ mediana: 1.25, n: 2 })
  })

  it('ignora segmento sem células novas observadas', () => {
    const s = { k: 1, de: 0, ate: HORA, frente: [0], novas: [], chegada: Float64Array.from([0, 10]) }
    expect(razaoDeVelocidade({ segmentos: [s] })).toEqual({ mediana: null, n: 0 })
  })
})

describe('medir', () => {
  it('reúne as quatro medidas, com a ordem concordante', () => {
    const s = segmento1([0, 20, 40, 30, Infinity])
    const r = medir({ segmentos: [s], observacoes, observada })
    expect(r.observacoes).toBe(2)
    expect(r.alcance).toBe(1)
    expect(r.erroDeHoraMedianaHoras).toBeGreaterThanOrEqual(0)
    expect(r.acertoDaOrdem).toBeGreaterThan(0)
    expect(Number.isFinite(r.razaoDeVelocidade)).toBe(true)
  })

  it('devolve nulls, e não NaN, quando não há o que medir', () => {
    const r = medir({ segmentos: [], observacoes, observada })
    expect(r).toEqual({ erroDeHoraMedianaHoras: null, acertoDaOrdem: null, razaoDeVelocidade: null, alcance: null, observacoes: 0 })
  })
})
