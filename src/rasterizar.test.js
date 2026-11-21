import { describe, expect, it } from 'vitest'
import { celulasDasGeometrias, centroDasGeometrias } from './rasterizar.js'

// janela de 10 x 10 células de 1 grau, com o canto noroeste em (0, 10)
const JANELA = { oeste: 0, norte: 10, celulaGraus: 1, n: 10 }

const quadrado = (x0, y0, x1, y1) => ({
  type: 'Polygon',
  coordinates: [
    [
      [x0, y0],
      [x1, y0],
      [x1, y1],
      [x0, y1],
      [x0, y0],
    ],
  ],
})

const chaves = (celulas) => celulas.map(({ col, lin }) => `${col},${lin}`).sort()

describe('polígono para células', () => {
  it('marca as células cujo centro está dentro', () => {
    // de x 2 a 4 e y 6 a 8: colunas 2 e 3, linhas 2 e 3 (a linha 0 é o norte)
    const celulas = celulasDasGeometrias([quadrado(2, 6, 4, 8)], JANELA)
    expect(chaves(celulas)).toEqual(['2,2', '2,3', '3,2', '3,3'])
  })

  it('respeita furos', () => {
    const comFuro = quadrado(1, 1, 6, 6)
    comFuro.coordinates.push(quadrado(3, 3, 4, 4).coordinates[0])
    const celulas = celulasDasGeometrias([comFuro], JANELA)
    expect(celulas).toHaveLength(24)
    expect(chaves(celulas)).not.toContain('3,6')
  })

  it('aceita MultiPolygon e não repete células de polígonos sobrepostos', () => {
    const multi = {
      type: 'MultiPolygon',
      coordinates: [quadrado(0, 9, 1, 10).coordinates, quadrado(8, 0, 9, 1).coordinates],
    }
    const celulas = celulasDasGeometrias([multi, quadrado(0, 9, 1, 10)], JANELA)
    expect(chaves(celulas)).toEqual(['0,0', '8,9'])
  })

  it('polígono menor que uma célula marca a célula onde ele está', () => {
    const celulas = celulasDasGeometrias([quadrado(5.1, 5.1, 5.2, 5.2)], JANELA)
    expect(chaves(celulas)).toEqual(['5,4'])
  })

  it('ignora o que fica fora da janela', () => {
    expect(celulasDasGeometrias([quadrado(20, 20, 22, 22)], JANELA)).toEqual([])
    const parcial = celulasDasGeometrias([quadrado(8, 8, 15, 15)], JANELA)
    expect(chaves(parcial)).toEqual(['8,0', '8,1', '9,0', '9,1'])
  })
})

describe('centro das geometrias', () => {
  it('é o centro da caixa que envolve todas', () => {
    expect(centroDasGeometrias([quadrado(2, 6, 4, 8), quadrado(6, 0, 8, 2)])).toEqual({ lon: 5, lat: 4 })
  })

  it('sem geometria, não há centro', () => {
    expect(centroDasGeometrias([])).toBeNull()
    expect(centroDasGeometrias([null])).toBeNull()
  })
})
