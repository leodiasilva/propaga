import { describe, expect, it } from 'vitest'
import { agruparObservacoes, passagensDoGeoJSON } from './observacoes.js'

const MIN = 60000
const A = { type: 'Polygon', coordinates: [[[0, 0], [1, 0], [1, 1], [0, 0]]] }
const B = { type: 'Polygon', coordinates: [[[0, 0], [2, 0], [2, 2], [0, 0]]] }
const C = { type: 'Polygon', coordinates: [[[0, 0], [3, 0], [3, 3], [0, 0]]] }

describe('agruparObservacoes', () => {
  it('junta passagens a menos de 30 min e fica a de maior área', () => {
    const obs = agruparObservacoes([
      { tempo: 0, areaHa: 10, focos: 3, geometria: A },
      { tempo: 20 * MIN, areaHa: 12, focos: 2, geometria: B },
      { tempo: 100 * MIN, areaHa: 20, focos: 1, geometria: C },
    ])
    expect(obs).toHaveLength(2)
    expect(obs[0].geometria).toBe(B)
    expect(obs[0].focos).toBe(5)
    expect(obs[1].geometria).toBe(C)
  })

  it('ordena por tempo', () => {
    const obs = agruparObservacoes([
      { tempo: 200 * MIN, areaHa: 20, focos: 1, geometria: C },
      { tempo: 0, areaHa: 10, focos: 1, geometria: A },
    ])
    expect(obs.map((o) => o.tempo)).toEqual([0, 200 * MIN])
  })

  it('não altera a lista recebida', () => {
    const entrada = [
      { tempo: 200 * MIN, areaHa: 20, focos: 1, geometria: C },
      { tempo: 0, areaHa: 10, focos: 1, geometria: A },
    ]
    agruparObservacoes(entrada)
    expect(entrada[0].tempo).toBe(200 * MIN)
  })
})

describe('passagensDoGeoJSON', () => {
  it('ignora feições sem geometria e converte dt_passagem em milissegundos', () => {
    const passagens = passagensDoGeoJSON({
      features: [
        { geometry: A, properties: { dt_passagem: '2026-02-16T18:00:00Z', area_acumulada_ha: 50, q_focos: 4 } },
        { geometry: null, properties: { dt_passagem: '2026-02-16T19:00:00Z', area_acumulada_ha: 60, q_focos: 5 } },
      ],
    })
    expect(passagens).toEqual([{ tempo: Date.UTC(2026, 1, 16, 18), areaHa: 50, focos: 4, geometria: A }])
  })
})
