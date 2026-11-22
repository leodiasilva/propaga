import { describe, expect, it } from 'vitest'
import { celulasDaFrente, corNoInstante, faixaDe, LARGURA_DA_FRENTE, pintarInstante, recorteDoFogo } from './chamas.js'

// grade 4 x 3; o fogo chega em minutos diferentes
const I = Infinity
const chegada = Float64Array.from([0, 30, 200, I, 10, 100, 500, I, I, I, I, I])
const piorCaso = Float64Array.from([0, 20, 150, 600, 5, 80, 400, 700, I, I, 900, I])

describe('recorte do fogo', () => {
  it('cobre tudo o que algum cenário alcança, com uma célula de folga', () => {
    expect(recorteDoFogo(chegada, piorCaso, 4, 3, 720)).toEqual({ c0: 0, l0: 0, largura: 4, altura: 3 })
    expect(recorteDoFogo(chegada, null, 4, 3, 60)).toEqual({ c0: 0, l0: 0, largura: 3, altura: 3 })
  })

  it('não há recorte quando nada queima', () => {
    expect(recorteDoFogo(new Float64Array(4).fill(I), null, 2, 2, 720)).toBeNull()
  })
})

describe('cor de cada célula no instante', () => {
  it('nada aparece à frente do fogo', () => {
    expect(corNoInstante(100, 50)).toBeNull()
  })

  it('a frente brilha em brasa e o queimado fica na cor da faixa', () => {
    const frente = corNoInstante(100, 100)
    expect(frente[3]).toBe(235)
    expect(frente.slice(0, 3)).toEqual([255, 214, 122])
    const queimado = corNoInstante(100, 100 + LARGURA_DA_FRENTE, { cinzas: false })
    expect(queimado.slice(0, 3)).toEqual(faixaDe(100).cor)
  })

  it('durante a reprodução o queimado escurece com o tempo; parado, as faixas ficam puras', () => {
    const logo = corNoInstante(30, 60)
    const depois = corNoInstante(30, 400)
    expect(depois[0]).toBeLessThan(logo[0])
    expect(corNoInstante(30, 400, { cinzas: false }).slice(0, 3)).toEqual(faixaDe(30).cor)
  })

  it('a ignição (minuto 0) não brilha como frente', () => {
    expect(corNoInstante(0, 5)[3]).toBe(165)
  })

  it('o pior caso aparece em listra onde só ele chega', () => {
    expect(corNoInstante(I, 100, { piorCaso: 300, listra: true })[3]).toBe(80)
    expect(corNoInstante(I, 100, { piorCaso: 300, listra: false })).toBeNull()
    expect(corNoInstante(I, 100, { piorCaso: 900, listra: true })).toBeNull()
  })
})

describe('pintura e frente', () => {
  it('pinta o recorte inteiro, com transparência onde não há fogo', () => {
    const recorte = { c0: 0, l0: 0, largura: 4, altura: 3 }
    const px = new Uint8ClampedArray(4 * 3 * 4).fill(9)
    pintarInstante(px, chegada, null, 4, recorte, 60, { cinzas: false })
    expect(px[3]).toBe(165) // ignição
    expect(px[2 * 4 + 3]).toBe(0) // chega aos 200 min
    expect(px[3 * 4 + 3]).toBe(0) // nunca chega
  })

  it('a frente tem só o que chegou nos últimos minutos, sem a ignição', () => {
    const recorte = { c0: 0, l0: 0, largura: 4, altura: 3 }
    expect(celulasDaFrente(chegada, 4, recorte, 35)).toEqual([1])
    expect(celulasDaFrente(chegada, 4, recorte, 25)).toEqual([4])
    // com mais células que o máximo, escolhe em passo fixo
    const juntas = Float64Array.from([5, 6, 7, 8])
    expect(celulasDaFrente(juntas, 4, { c0: 0, l0: 0, largura: 4, altura: 1 }, 10, 2)).toEqual([0, 2])
  })
})
