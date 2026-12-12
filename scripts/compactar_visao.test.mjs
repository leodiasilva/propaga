// O compactar_visao.mjs regrava a imagem do uso do solo com paleta. O que não pode
// acontecer é ele mudar um pixel: os testes gravam, leem de volta e comparam.

import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { compactar, gravarPngDePaleta, lerPng } from './compactar_visao.mjs'

const publicado = (caminho) => readFileSync(new URL(`../public/dados/${caminho}`, import.meta.url))

/** Uma imagem RGBA de teste: os pontos recebem as cores da lista, uma depois da outra. */
function imagem(largura, altura, cores) {
  const rgba = Buffer.alloc(largura * altura * 4)
  for (let i = 0; i < largura * altura; i++) rgba.set(cores[i % cores.length], i * 4)
  return { largura, altura, rgba }
}

describe('PNG de paleta sem mudar nenhum pixel', () => {
  const VERDE = [47, 107, 58, 255]
  const AREIA = [226, 205, 120, 255]
  const AGUA = [95, 150, 210, 255]

  it.each([
    ['2 cores, 1 bit por ponto', [VERDE, AREIA], 1],
    ['3 cores, 2 bits por ponto', [VERDE, AREIA, AGUA], 2],
    ['7 cores, 4 bits por ponto', [VERDE, AREIA, AGUA, [110, 180, 160, 255], [190, 214, 110, 255], [150, 150, 150, 255], [181, 101, 29, 255]], 4],
    ['40 cores, 8 bits por ponto', Array.from({ length: 40 }, (_, k) => [k * 6, 255 - k, k, 255]), 8],
  ])('%s: o que se lê é o que se gravou', (_, cores, bits) => {
    // largura ímpar: a última coluna não fecha um byte quando o ponto ocupa menos de 8 bits
    const original = imagem(13, 9, cores)
    const lido = lerPng(gravarPngDePaleta(original))
    expect(lido.tipoDeCor).toBe(3)
    expect(lido.bits).toBe(bits)
    expect([lido.largura, lido.altura]).toEqual([13, 9])
    expect(lido.rgba.equals(original.rgba)).toBe(true)
  })

  it('guarda a transparência de cada cor', () => {
    const original = imagem(8, 5, [VERDE, [0, 0, 0, 0], [226, 205, 120, 128]])
    expect(lerPng(gravarPngDePaleta(original)).rgba.equals(original.rgba)).toBe(true)
  })

  it('com mais de 256 cores não grava nada', () => {
    const muitas = Array.from({ length: 300 }, (_, k) => [k & 255, k >> 8, 7, 255])
    expect(gravarPngDePaleta(imagem(20, 20, muitas))).toBeNull()
  })

  it('o mesmo desenho dá sempre o mesmo arquivo, e compactar de novo não muda nada', () => {
    const original = imagem(13, 9, [VERDE, AREIA, AGUA])
    const primeiro = gravarPngDePaleta(original)
    expect(gravarPngDePaleta(original).equals(primeiro)).toBe(true)
    expect(compactar(primeiro).equals(primeiro)).toBe(true)
  })

  it('recusa o que não é PNG', () => {
    expect(() => lerPng(Buffer.from('{"type":"FeatureCollection"}'))).toThrow(/não é um PNG/)
  })
})

describe('leitura dos PNG publicados', () => {
  it('a imagem do uso do solo está com paleta e tem as 7 cores das classes, todas opacas', () => {
    const visao = lerPng(publicado('combustivel/visao.png'))
    expect([visao.largura, visao.altura, visao.tipoDeCor, visao.bits]).toEqual([1800, 1800, 3, 4])
    const cores = new Set()
    for (let p = 0; p < visao.rgba.length; p += 4) cores.add(visao.rgba.readUInt32BE(p))
    expect(cores.size).toBe(7)
    expect([...cores].every((cor) => (cor & 255) === 255)).toBe(true)
  })

  it('lê um bloco de relevo como a página lê: altitude em R e G, e B só 0 (sem dado) ou 255', () => {
    // os blocos saem do Pillow com filtro de linha: se a leitura do filtro errasse, o canal B viria sujo
    const bloco = lerPng(publicado('relevo/c5_l6.png'))
    expect([bloco.largura, bloco.altura, bloco.tipoDeCor]).toEqual([500, 500, 2])
    let comDado = 0
    let azulSujo = 0
    let maior = 0
    for (let p = 0; p < bloco.rgba.length; p += 4) {
      const azul = bloco.rgba[p + 2]
      if (azul !== 0 && azul !== 255) azulSujo++
      if (azul === 255) {
        comDado++
        maior = Math.max(maior, bloco.rgba[p] * 256 + bloco.rgba[p + 1])
      }
    }
    expect(azulSujo).toBe(0)
    expect(comDado).toBeGreaterThan(0)
    expect(maior).toBeLessThan(3000) // altitude em metros: nada na região passa de 3.000 m
  })
})
