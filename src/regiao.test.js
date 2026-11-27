import { describe, expect, it } from 'vitest'
import { CAIXA_RORAIMA, CENTRO_RORAIMA, criarDentroDoEstado, dentroDaCaixa, mascaraForaDoEstado, soDentroDoEstado } from './regiao.js'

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

describe('recorte pelo contorno do estado', () => {
  // um estado de mentira: um quadrado de 2 graus de lado
  const estado = { type: 'FeatureCollection', features: [{ type: 'Feature', geometry: { type: 'Polygon', coordinates: [[[-62, 1], [-60, 1], [-60, 3], [-62, 3], [-62, 1]]] }, properties: {} }] }
  const dentro = criarDentroDoEstado(estado)
  const quadrado = (lon, lat) => ({ type: 'Feature', geometry: { type: 'Polygon', coordinates: [[[lon, lat], [lon + 0.1, lat], [lon + 0.1, lat + 0.1], [lon, lat + 0.1], [lon, lat]]] }, properties: { id: `${lon},${lat}` } })

  it('diz se um ponto cai dentro do contorno, e não só da caixa', () => {
    expect(dentro(-61, 2)).toBe(true)
    expect(dentro(-59.5, 2)).toBe(false)
    // dentro da caixa de Roraima, mas fora do contorno
    expect(dentroDaCaixa(-59.5, 2)).toBe(true)
  })

  it('sem o contorno (arquivo que não carregou), não há o que recortar', () => {
    expect(criarDentroDoEstado(null)).toBeNull()
    expect(mascaraForaDoEstado(null)).toBeNull()
    const feicoes = [quadrado(-59.5, 2)]
    expect(soDentroDoEstado({ type: 'FeatureCollection', features: feicoes }, null).features).toEqual(feicoes)
  })

  it('fica só com as feições cujo centro cai dentro do estado', () => {
    const colecao = { type: 'FeatureCollection', features: [quadrado(-61, 2), quadrado(-59.5, 2), quadrado(-61.5, 1.2)] }
    expect(soDentroDoEstado(colecao, dentro).features.map((f) => f.properties.id)).toEqual(['-61,2', '-61.5,1.2'])
  })

  it('a máscara é o mundo com o estado como furo', () => {
    const mascara = mascaraForaDoEstado(estado)
    expect(mascara.geometry.type).toBe('Polygon')
    expect(mascara.geometry.coordinates).toHaveLength(2)
    expect(mascara.geometry.coordinates[1]).toEqual(estado.features[0].geometry.coordinates[0])
    // o primeiro anel cobre muito além de Roraima
    const lons = mascara.geometry.coordinates[0].map(([lon]) => lon)
    expect(Math.min(...lons)).toBeLessThan(-100)
    expect(Math.max(...lons)).toBeGreaterThan(0)
  })
})
