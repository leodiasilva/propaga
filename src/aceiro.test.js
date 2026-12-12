import { describe, expect, it } from 'vitest'
import { aplicarAceiro, celulasDaLinha, compararAceiro } from './aceiro.js'
import { CLASSE } from './motor/parametros.js'
import { simular } from './motor/propagacao.js'

const N = 41
const G = 0.001
const janela = { oeste: -61, norte: 3, celulaGraus: G, n: N }
// centro de uma célula, em longitude e latitude
const centro = (col, lin) => [janela.oeste + (col + 0.5) * G, janela.norte - (lin + 0.5) * G]
const em = (col, lin) => lin * N + col

function grade(classe = CLASSE.LAVRADO) {
  return { nx: N, ny: N, celula: 111, classes: new Uint8Array(N * N).fill(classe) }
}

const clima = { ventoKmh: 15, ventoDe: 315, umidadeCapim: 6, curaCapim: 100, umidadeSerrapilheira: 15 }

/** Verdadeiro se cada célula da lista encosta de lado (não só pelo canto) na seguinte. */
function andaDeLado(celulas) {
  return celulas.slice(1).every((c, i) => Math.abs(c.col - celulas[i].col) + Math.abs(c.lin - celulas[i].lin) === 1)
}

describe('células da linha do aceiro', () => {
  it('linha fora da janela não marca nada', () => {
    expect(celulasDaLinha([[-60, 2], [-59.9, 2.1]], janela)).toEqual([])
    const { grade: nova, marcadas } = aplicarAceiro(grade(), [[-60, 2], [-59.9, 2.1]], janela)
    expect(marcadas).toBe(0)
    expect([...nova.classes]).toEqual([...grade().classes])
  })

  it('linha vazia ou com ponto inválido não marca nada', () => {
    expect(celulasDaLinha([], janela)).toEqual([])
    expect(celulasDaLinha(undefined, janela)).toEqual([])
    expect(celulasDaLinha([[NaN, 2]], janela)).toEqual([])
  })

  it('linha de um ponto só marca a célula do ponto', () => {
    expect(celulasDaLinha([centro(7, 9)], janela)).toEqual([{ col: 7, lin: 9 }])
    expect(celulasDaLinha([[-60, 2]], janela)).toEqual([]) // ponto fora da janela
  })

  it('linha reta leste-oeste marca uma célula por coluna', () => {
    const celulas = celulasDaLinha([centro(3, 5), centro(8, 5)], janela)
    expect(celulas).toEqual([3, 4, 5, 6, 7, 8].map((col) => ({ col, lin: 5 })))
  })

  it('em diagonal, as células se encostam de lado, nunca só pelo canto', () => {
    // de centro a centro a 45 graus: a reta passa exatamente pelos cantos
    const exata = celulasDaLinha([centro(2, 2), centro(12, 12)], janela)
    expect(exata[0]).toEqual({ col: 2, lin: 2 })
    expect(exata.at(-1)).toEqual({ col: 12, lin: 12 })
    expect(exata).toHaveLength(21)
    expect(andaDeLado(exata)).toBe(true)
    // inclinada, nos dois sentidos
    expect(andaDeLado(celulasDaLinha([centro(30, 4), centro(5, 17)], janela))).toBe(true)
    expect(andaDeLado(celulasDaLinha([centro(5, 33), centro(11, 3)], janela))).toBe(true)
  })

  it('linha que começa e termina fora da janela marca só o que está dentro', () => {
    const celulas = celulasDaLinha([[janela.oeste - 0.01, janela.norte - 10.5 * G], [janela.oeste + 0.1, janela.norte - 10.5 * G]], janela)
    expect(celulas).toHaveLength(N)
    expect(celulas.every((c) => c.lin === 10 && c.col >= 0 && c.col < N)).toBe(true)
  })

  it('linha com vários trechos não repete a célula da quina', () => {
    const celulas = celulasDaLinha([centro(1, 1), centro(4, 1), centro(4, 3)], janela)
    expect(celulas).toHaveLength(6)
  })
})

describe('aceiro na grade de combustível', () => {
  it('devolve uma cópia: a grade original não muda', () => {
    const original = grade()
    const { grade: nova, marcadas } = aplicarAceiro(original, [centro(3, 5), centro(8, 5)], janela)
    expect(marcadas).toBe(6)
    expect(nova.classes[em(4, 5)]).toBe(CLASSE.NAO_QUEIMA)
    expect(original.classes[em(4, 5)]).toBe(CLASSE.LAVRADO)
    expect(nova.classes).not.toBe(original.classes)
    expect(nova.celula).toBe(original.celula)
  })

  it('não apaga o fogo que já está na célula', () => {
    const { grade: nova, marcadas } = aplicarAceiro(grade(), [centro(3, 5), centro(8, 5)], janela, { manter: [{ col: 5, lin: 5 }] })
    expect(marcadas).toBe(5)
    expect(nova.classes[em(5, 5)]).toBe(CLASSE.LAVRADO)
  })

  it('uma linha em diagonal segura o fogo no motor real', () => {
    const ignicao = { col: 10, lin: 10 }
    // do canto sudoeste ao nordeste, passando pelos cantos das células; o vento empurra o fogo contra ela
    const linha = [centro(0, 40), centro(40, 0)]
    const doOutroLado = (col, lin) => col + lin > 40

    const livre = simular(grade(), clima, ignicao).chegada
    expect(livre[em(35, 35)]).toBeLessThan(Infinity)

    const { grade: comAceiro } = aplicarAceiro(grade(), linha, janela, { manter: [ignicao] })
    const { chegada } = simular(comAceiro, clima, ignicao)
    let vazou = 0
    for (let lin = 0; lin < N; lin++) for (let col = 0; col < N; col++) if (doOutroLado(col, lin) && chegada[em(col, lin)] < Infinity) vazou++
    expect(vazou).toBe(0)
    // do lado da ignição o fogo anda como antes
    expect(chegada[em(12, 12)]).toBeCloseTo(livre[em(12, 12)], 9)
  })

  it('uma linha inclinada que atravessa a janela também segura o fogo', () => {
    const ignicao = { col: 5, lin: 20 }
    // de fora a fora, inclinada: corta a janela em duas partes
    const linha = [[janela.oeste + 17.3 * G, janela.norte + 5 * G], [janela.oeste + 26.8 * G, janela.norte - 50 * G]]
    const { grade: comAceiro, marcadas } = aplicarAceiro(grade(), linha, janela)
    expect(marcadas).toBeGreaterThan(N)
    const { chegada } = simular(comAceiro, { ...clima, ventoDe: 270 }, ignicao)
    expect(chegada[em(10, 20)]).toBeLessThan(Infinity)
    for (let lin = 0; lin < N; lin++) expect(chegada[em(N - 1, lin)]).toBe(Infinity)
  })
})

describe('comparação com e sem o aceiro', () => {
  // célula de 100 m = 1 ha; chegada em minutos
  const sem = { provavel: [0, 60, 170, 200, 400, Infinity], piorCaso: [0, 30, 60, 100, 300, 700] }
  const com = { provavel: [0, 60, Infinity, Infinity, 400, Infinity], piorCaso: [0, 30, 60, Infinity, Infinity, 700] }

  it('área em hectares por horizonte, sem contar o que já queimava', () => {
    const [h3, h6, h12] = compararAceiro(sem, com, 100)
    expect(h3.horas).toBe(3)
    expect(h3.referencia).toEqual({ semHa: 2, comHa: 1, diferencaHa: 1 })
    expect(h3.adversos).toEqual({ semHa: 3, comHa: 2, diferencaHa: 1 })
    expect(h6.referencia).toEqual({ semHa: 3, comHa: 1, diferencaHa: 2 })
    expect(h6.adversos).toEqual({ semHa: 4, comHa: 2, diferencaHa: 2 })
    expect(h12.horas).toBe(12)
    expect(h12.referencia).toEqual({ semHa: 4, comHa: 2, diferencaHa: 2 })
    expect(h12.adversos).toEqual({ semHa: 5, comHa: 3, diferencaHa: 2 })
  })

  it('sem aceiro, a diferença é zero', () => {
    for (const { referencia, adversos } of compararAceiro(sem, sem, 100)) {
      expect(referencia.diferencaHa).toBe(0)
      expect(adversos.diferencaHa).toBe(0)
    }
  })

  it('aceita outros horizontes', () => {
    expect(compararAceiro(sem, com, 100, [3]).map((l) => l.horas)).toEqual([3])
  })
})
