import { describe, expect, it } from 'vitest'
import { blocosDaJanela, chaveDoBloco, montarJanela } from './combustivel.js'

// grade pequena: 8 x 8 células em blocos de 4 x 4
const META = { colunas: 8, linhas: 8, bloco: 4 }

/** Bloco em que cada célula vale 10 * (número do bloco) + posição na linha. */
function blocoDeTeste(numero) {
  const dados = new Uint8Array(16)
  for (let i = 0; i < 16; i++) dados[i] = numero * 10 + (i % 4)
  return dados
}

const BLOCOS = new Map([
  ['c0_l0', blocoDeTeste(1)],
  ['c1_l0', blocoDeTeste(2)],
  ['c0_l1', blocoDeTeste(3)],
  ['c1_l1', blocoDeTeste(4)],
])

describe('blocos que uma janela toca', () => {
  it('janela dentro de um só bloco', () => {
    expect(blocosDaJanela(META, 0, 0, 3).map(chaveDoBloco)).toEqual(['c0_l0'])
  })

  it('janela que cruza os quatro blocos', () => {
    expect(blocosDaJanela(META, 2, 2, 4).map(chaveDoBloco)).toEqual(['c0_l0', 'c1_l0', 'c0_l1', 'c1_l1'])
  })

  it('ignora o que cai fora da grade', () => {
    expect(blocosDaJanela(META, -3, -3, 4).map(chaveDoBloco)).toEqual(['c0_l0'])
    expect(blocosDaJanela(META, 20, 20, 4)).toEqual([])
  })
})

describe('montagem da janela', () => {
  it('junta as células de blocos vizinhos na posição certa', () => {
    const janela = montarJanela(META, 2, 2, 4, BLOCOS)
    // linha 0 da janela = linha 2 da grade: colunas 2 e 3 do bloco 1, 0 e 1 do bloco 2
    expect([...janela.subarray(0, 4)]).toEqual([12, 13, 20, 21])
    // linha 2 da janela = linha 4 da grade: blocos 3 e 4
    expect([...janela.subarray(8, 12)]).toEqual([32, 33, 40, 41])
  })

  it('preenche com zero o que está fora da grade', () => {
    const janela = montarJanela(META, -1, -1, 3, BLOCOS)
    expect([...janela]).toEqual([0, 0, 0, 0, 10, 11, 0, 10, 11])
  })

  it('preenche com zero um bloco ausente', () => {
    const semUm = new Map(BLOCOS)
    semUm.delete('c1_l0')
    const janela = montarJanela(META, 2, 0, 4, semUm)
    expect([...janela.subarray(0, 4)]).toEqual([12, 13, 0, 0])
  })
})
