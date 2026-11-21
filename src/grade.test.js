import { describe, expect, it } from 'vitest'
import { gradeEmTornoDe } from './grade.js'

const BOA_VISTA = { lon: -60.67, lat: 2.82 }

describe('grade em torno do ponto de ignição', () => {
  it('a célula de ignição fica sobre o ponto clicado', () => {
    const { grade, ignicao, cantos } = gradeEmTornoDe(BOA_VISTA, { ventoDe: 60 })
    const [oeste, norte] = cantos[0]
    const [leste, sul] = cantos[2]
    const lon = oeste + ((ignicao.col + 0.5) / grade.nx) * (leste - oeste)
    const lat = norte - ((ignicao.lin + 0.5) / grade.ny) * (norte - sul)
    expect(lon).toBeCloseTo(BOA_VISTA.lon, 9)
    expect(lat).toBeCloseTo(BOA_VISTA.lat, 9)
  })

  it('tem a extensão pedida, em quilômetros', () => {
    const { cantos } = gradeEmTornoDe(BOA_VISTA, { ventoDe: 0 }, { n: 101, celula: 100 })
    const altura = (cantos[0][1] - cantos[2][1]) * 110.574
    const largura = (cantos[2][0] - cantos[0][0]) * 111.32 * Math.cos((2.82 * Math.PI) / 180)
    expect(altura).toBeCloseTo(10.1, 3)
    expect(largura).toBeCloseTo(10.1, 3)
  })

  it('com vento do norte, sobra mais grade ao sul da ignição', () => {
    const { grade, ignicao } = gradeEmTornoDe(BOA_VISTA, { ventoDe: 0 })
    expect(ignicao.lin).toBeLessThan(grade.ny / 2 - 100)
    expect(ignicao.col).toBe((grade.nx - 1) / 2)
  })

  it('com vento do leste, sobra mais grade a oeste da ignição', () => {
    const { grade, ignicao } = gradeEmTornoDe(BOA_VISTA, { ventoDe: 90 })
    expect(ignicao.col).toBeGreaterThan(grade.nx / 2 + 100)
  })
})
