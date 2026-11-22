import { describe, expect, it } from 'vitest'
import { dominioDoEvento } from './dominio.js'
import { intervaloDaObservacao, observacaoDeCadaCelula } from './observado.js'

const janela = { oeste: 0, norte: 10, celulaGraus: 1, n: 10 }
const quadrado = (x0, y0, x1, y1) => ({
  type: 'Polygon',
  coordinates: [[[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]]],
})
const HORA = 3600000
// quadrados aninhados em torno do centro (lon 5, lat 5): 1, 3 e 5 células de lado
const obs = (geometria, h) => ({ tempo: h * HORA, areaHa: 1, focos: 1, geometria })
const aninhados = [
  obs(quadrado(4.4, 4.4, 5.6, 5.6), 0),
  obs(quadrado(3.4, 3.4, 6.6, 6.6), 3),
  obs(quadrado(2.4, 2.4, 7.6, 7.6), 6),
]
const cel = (col, lin) => lin * 10 + col

describe('observacaoDeCadaCelula', () => {
  it('dá o índice da primeira observação que contém a célula', () => {
    const dominio = dominioDoEvento({ observacoes: aninhados, janela })
    const obsDe = observacaoDeCadaCelula(aninhados, janela, dominio)
    expect(obsDe[cel(4, 5)]).toBe(0) // centro: lon 4,5 e lat 4,5
    expect(obsDe[cel(3, 6)]).toBe(1) // primeira coroa
    expect(obsDe[cel(2, 7)]).toBe(2) // segunda coroa
    expect(obsDe[cel(0, 0)]).toBe(-1) // fora do domínio
  })

  it('mantém o índice da primeira quando o perímetro encolhe', () => {
    const encolhe = [aninhados[0], aninhados[2], obs(quadrado(3.4, 3.4, 6.6, 6.6), 9)]
    const dominio = dominioDoEvento({ observacoes: encolhe, janela })
    const obsDe = observacaoDeCadaCelula(encolhe, janela, dominio)
    expect(obsDe[cel(2, 7)]).toBe(1)
  })

  it('ignora observação sem geometria', () => {
    const comNula = [aninhados[0], { tempo: 1 * HORA, areaHa: 1, focos: 1, geometria: null }, aninhados[1]]
    const dominio = dominioDoEvento({ observacoes: comNula, janela })
    const obsDe = observacaoDeCadaCelula(comNula, janela, dominio)
    expect(obsDe[cel(3, 6)]).toBe(2)
  })
})

describe('intervaloDaObservacao', () => {
  it('vai da observação anterior à própria; a primeira não tem intervalo', () => {
    expect(intervaloDaObservacao(aninhados, 2)).toEqual({ de: 3 * HORA, ate: 6 * HORA })
    expect(intervaloDaObservacao(aninhados, 0)).toEqual({ de: 0, ate: 0 })
  })
})
