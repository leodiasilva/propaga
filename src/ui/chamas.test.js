import { describe, expect, it } from 'vitest'
import { celulasDaFrente, corNoInstante, faixaDe, faixaPorDuracao, LARGURA_DA_FRENTE, pintarInstante, recorteDoFogo } from './chamas.js'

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

  it('os cenários adversos aparecem em listra onde só eles chegam', () => {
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

describe('escala de tempo própria (incêndios passados, em dias)', () => {
  const faixa = (minutos) => (minutos === I ? null : { cor: [10, 20, 30] })

  it('usa a cor da faixa dada, em vez das de 3, 6 e 12 h', () => {
    // 5000 min está além das faixas de 12 h: sem `faixa` não aparece
    expect(corNoInstante(5000, 9000, { cinzas: false })).toBeNull()
    expect(corNoInstante(5000, 9000, { cinzas: false, faixa }).slice(0, 3)).toEqual([10, 20, 30])
  })

  it('a frente e as cinzas acompanham a escala de tempo dada', () => {
    const larga = corNoInstante(5000, 5100, { larguraDaFrente: 240, faixa })
    expect(larga[3]).toBe(235) // 100 min depois, ainda dentro de uma frente de 240 min
    const estreita = corNoInstante(5000, 5100, { faixa })
    expect(estreita[3]).toBe(165) // com a frente padrão de 20 min, já é queimado
    const quase = corNoInstante(5000, 5000 + 1500, { tempoDasCinzas: 1500, faixa })
    const curto = corNoInstante(5000, 5000 + 1500, { faixa })
    expect(quase[0]).toBe(curto[0]) // as duas já no máximo de fuligem
    const meio = corNoInstante(5000, 5000 + 750, { tempoDasCinzas: 1500, faixa })
    const cheio = corNoInstante(5000, 5000 + 1500, { tempoDasCinzas: 1500, faixa })
    expect(meio[0]).toBeLessThan(cheio[0]) // a fuligem é progressiva: no meio do tempo, mais perto da cor da faixa
  })

  it('pintarInstante e celulasDaFrente repassam as opções', () => {
    const recorte = { c0: 0, l0: 0, largura: 4, altura: 1 }
    const dias = Float64Array.from([0, 5000, 5100, I])
    const px = new Uint8ClampedArray(4 * 4).fill(9)
    pintarInstante(px, dias, null, 4, recorte, 5200, { cinzas: false, horizonte: 6000, faixa })
    expect(px[1 * 4 + 3]).toBe(165)
    expect(px[3 * 4 + 3]).toBe(0)
    expect(celulasDaFrente(dias, 4, recorte, 5200, 300, 240)).toEqual([1, 2])
    expect(celulasDaFrente(dias, 4, recorte, 5200)).toEqual([])
  })
})

describe('faixaPorDuracao', () => {
  const faixa = faixaPorDuracao(1000)
  it('vai da brasa (começo) ao âmbar (fim), e o que nunca queima não tem cor', () => {
    expect(faixa(0).cor).toEqual([179, 38, 30])
    expect(faixa(1000).cor).toEqual([242, 184, 75])
    expect(faixa(500).cor).toEqual([211, 111, 53])
    expect(faixa(I)).toBeNull()
  })

  it('não passa das cores das pontas, e sem duração não pinta', () => {
    expect(faixa(5000).cor).toEqual([242, 184, 75])
    expect(faixaPorDuracao(0)(10)).toBeNull()
  })
})
