import { describe, expect, it } from 'vitest'
import { escolherJanela } from './janela.js'

const meta = { oeste: -66, norte: 6, celulaGraus: 0.001, colunas: 9000, linhas: 9000 }
const quadrado = (lon, lat, meio) => ({
  type: 'Polygon',
  coordinates: [[[lon - meio, lat - meio], [lon + meio, lat - meio], [lon + meio, lat + meio], [lon - meio, lat + meio], [lon - meio, lat - meio]]],
})
const obs = (geometria) => [{ tempo: 0, areaHa: 1, focos: 1, geometria }]

describe('escolherJanela', () => {
  it('evento pequeno: janela ímpar de 201 células com o evento dentro', () => {
    const { janela, motivo } = escolherJanela(obs(quadrado(-60.6, 2.9, 0.01)), meta)
    expect(motivo).toBeNull()
    expect(janela.n).toBe(201)
    expect(janela.oeste).toBeLessThan(-60.61)
    expect(janela.oeste + janela.n * janela.celulaGraus).toBeGreaterThan(-60.59)
    expect(janela.norte).toBeGreaterThan(2.91)
    expect(janela.celula).toBeGreaterThan(105)
    expect(janela.celula).toBeLessThan(112)
    expect(janela.cantos).toHaveLength(4)
  })

  it('evento grande cresce a janela, sempre ímpar', () => {
    const { janela } = escolherJanela(obs(quadrado(-60.6, 2.9, 0.15)), meta)
    expect(janela.n).toBeGreaterThan(300)
    expect(janela.n % 2).toBe(1)
  })

  it('evento grande demais devolve o motivo, sem quebrar', () => {
    const r = escolherJanela(obs(quadrado(-60.6, 2.9, 0.5)), meta)
    expect(r.janela).toBeNull()
    expect(r.motivo).toMatch(/grande demais/)
  })

  it('evento fora da grade de combustível devolve o motivo', () => {
    const r = escolherJanela(obs(quadrado(-70, 2.9, 0.01)), meta)
    expect(r.janela).toBeNull()
    expect(r.motivo).toMatch(/fora da grade/)
  })

  it('sem nenhuma geometria devolve o motivo', () => {
    expect(escolherJanela(obs(null), meta).motivo).toMatch(/sem geometria/)
  })
})
