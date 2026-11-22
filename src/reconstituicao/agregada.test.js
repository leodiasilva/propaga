import { describe, expect, it } from 'vitest'
import { quantil, resumirAgregada, sortear } from './agregada.js'

describe('sortear', () => {
  const ids = Array.from({ length: 50 }, (_, i) => i + 1)

  it('com a mesma semente dá sempre a mesma amostra', () => {
    expect(sortear(ids, 10, 20261122)).toEqual(sortear(ids, 10, 20261122))
  })

  it('com outra semente dá outra amostra', () => {
    expect(sortear(ids, 10, 1)).not.toEqual(sortear(ids, 10, 2))
  })

  it('sorteia sem repetir, não altera a lista e devolve tudo se pedirem mais do que há', () => {
    const copia = [...ids]
    const amostra = sortear(ids, 20, 7)
    expect(new Set(amostra).size).toBe(20)
    expect(amostra.every((x) => ids.includes(x))).toBe(true)
    expect(ids).toEqual(copia)
    expect(sortear(ids, 500, 7)).toHaveLength(50)
  })
})

describe('quantil', () => {
  it('interpola entre os valores ordenados', () => {
    expect(quantil([4, 1, 3, 2], 0.5)).toBe(2.5)
    expect(quantil([1, 2, 3, 4], 0.25)).toBeCloseTo(1.75, 10)
    expect(quantil([1, 2, 3, 4], 0.75)).toBeCloseTo(3.25, 10)
    expect(quantil([5], 0.9)).toBe(5)
  })

  it('ignora o que não é número e devolve null sem nada', () => {
    expect(quantil([1, null, NaN, 3, undefined], 0.5)).toBe(2)
    expect(quantil([], 0.5)).toBeNull()
    expect(quantil([null, NaN], 0.5)).toBeNull()
  })
})

const evento = (tipico, livre) => ({ leituras: { tipico: { medidas: tipico }, livre: { medidas: livre } } })
const medidas = (erro, ordem, razao, alcance) => ({ erroDeHoraMedianaHoras: erro, acertoDaOrdem: ordem, razaoDeVelocidade: razao, alcance, observacoes: 5 })

describe('resumirAgregada', () => {
  const resultados = [
    evento(medidas(2, 0.8, 0.5, 0.2), medidas(4, 0.7, 1.5, 0.4)), // o real fica entre as duas leituras
    evento(medidas(4, 0.6, 0.8, 0.3), medidas(6, 0.5, 1.1, 0.5)), // o real fica entre as duas leituras
    evento(medidas(6, 0.4, 1.2, 0.5), medidas(8, 0.3, 2.0, 0.7)), // as duas passam do real
    evento(medidas(null, null, null, null), medidas(null, null, null, null)), // nada medido
  ]
  const r = resumirAgregada(resultados)

  it('conta eventos e as medidas de cada leitura, com mediana e faixa', () => {
    expect(r.eventos).toBe(4)
    const erro = r.medidas.tipico.erroDeHoraMedianaHoras
    expect(erro).toEqual({ n: 3, mediana: 4, p25: 3, p75: 5 })
    expect(r.medidas.livre.razaoDeVelocidade.mediana).toBe(1.5)
    expect(r.medidas.livre.alcance.n).toBe(3)
  })

  it('diz em quantos eventos o real fica entre o fogo típico e o livre (velocidade 1)', () => {
    expect(r.entreAsDuas).toEqual({ n: 3, eventos: 2, fracao: 2 / 3 })
  })

  it('sem eventos, nada a resumir', () => {
    const vazio = resumirAgregada([])
    expect(vazio.eventos).toBe(0)
    expect(vazio.medidas.tipico.alcance.mediana).toBeNull()
    expect(vazio.entreAsDuas).toEqual({ n: 0, eventos: 0, fracao: null })
  })
})
