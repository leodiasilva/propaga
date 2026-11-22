import { describe, expect, it } from 'vitest'
import { codigoDaRodovia, codigoDoRio, LINHA, linhasDaJanela, rasterizarEstradas } from './estradas.js'

// janela de 10 x 10 células de 0,01 grau, com canto noroeste em (0; 0,1)
const janela = { oeste: 0, norte: 0.1, celulaGraus: 0.01, n: 10 }
const linha = (coordenadas) => ({ type: 'Feature', geometry: { type: 'LineString', coordinates: coordenadas } })

describe('estradas na grade', () => {
  it('marca as células por onde a estrada passa, sem pular nenhuma', () => {
    // estrada leste-oeste na latitude 0,055 (linha 4), da coluna 1 à 7
    const marcas = rasterizarEstradas([linha([[0.015, 0.055], [0.075, 0.055]])], janela)
    const linha4 = [...marcas.slice(40, 50)]
    expect(linha4).toEqual([0, 1, 1, 1, 1, 1, 1, 1, 0, 0])
    expect(marcas.reduce((s, v) => s + v, 0)).toBe(7)
  })

  it('aceita MultiLineString e ignora o que fica fora da janela', () => {
    const multi = {
      type: 'Feature',
      geometry: {
        type: 'MultiLineString',
        coordinates: [
          [[0.005, 0.095], [0.005, 0.085]],
          [[5, 5], [6, 6]],
        ],
      },
    }
    const marcas = rasterizarEstradas([multi], janela)
    expect(marcas[0]).toBe(1)
    expect(marcas[10]).toBe(1)
  })

  it('sem estrada na janela, devolve null', () => {
    expect(rasterizarEstradas([linha([[5, 5], [6, 6]])], janela)).toBeNull()
    expect(rasterizarEstradas([], janela)).toBeNull()
  })
})

describe('estradas e rios por tipo', () => {
  it('rodovias pelo tipo e rios pela área de drenagem', () => {
    expect(codigoDaRodovia({ tipo: 'Rodovia federal' })).toBe(LINHA.PAVIMENTADA)
    expect(codigoDaRodovia({ tipo: 'Rodovia federal', revestimento: 'Revestimento primário' })).toBe(LINHA.REVESTIMENTO_PRIMARIO)
    expect(codigoDaRodovia({ tipo: 'Rodovia estadual', revestimento: 'Pavimentado' })).toBe(LINHA.PAVIMENTADA)
    expect(codigoDaRodovia({ tipo: 'Rodovia municipal' })).toBe(LINHA.VICINAL)
    expect(codigoDoRio({ nuareamont: 120 })).toBe(LINHA.IGARAPE)
    expect(codigoDoRio({ nuareamont: 5000 })).toBe(LINHA.RIO_GRANDE)
  })

  it('onde duas linhas se cruzam, fica a que mais segura', () => {
    const vicinal = { type: 'Feature', properties: { tipo: 'Rodovia municipal' }, geometry: { type: 'LineString', coordinates: [[0.005, 0.055], [0.095, 0.055]] } }
    const rio = { type: 'Feature', properties: { nuareamont: 5000 }, geometry: { type: 'LineString', coordinates: [[0.055, 0.095], [0.055, 0.005]] } }
    const grade = linhasDaJanela({ rodovias: [vicinal], rios: [rio] }, janela)
    expect(grade[4 * 10 + 0]).toBe(LINHA.VICINAL)
    expect(grade[4 * 10 + 5]).toBe(LINHA.RIO_GRANDE)
    expect(grade[0 * 10 + 5]).toBe(LINHA.RIO_GRANDE)
  })
})
