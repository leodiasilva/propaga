import { describe, expect, it } from 'vitest'
import { CLASSE } from '../motor/parametros.js'
import { aplicarDominio, dominioDoEvento, FONTES } from './dominio.js'

// janela de 10 x 10 células de 1 grau; a linha 0 é a mais ao norte
const janela = { oeste: 0, norte: 10, celulaGraus: 1, n: 10 }
const quadrado = (x0, y0, x1, y1) => ({
  type: 'Polygon',
  coordinates: [[[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]]],
})
// lon 2 a 5 e lat 6 a 9: colunas 2 a 4, linhas 1 a 3 (9 células)
const observacoes = [{ tempo: 0, areaHa: 1, focos: 1, geometria: quadrado(2, 6, 5, 9) }]

describe('dominioDoEvento', () => {
  it('sem cicatriz, o domínio é a área de influência da última observação', () => {
    const d = dominioDoEvento({ observacoes, janela })
    expect(d.celulas.size).toBe(9)
    expect(d.fonte).toBe(FONTES.AREA_INFLUENCIA)
  })

  it('com cicatriz, é a cicatriz dentro da área de influência, com a fonte dela', () => {
    const d = dominioDoEvento({
      observacoes,
      janela,
      cicatriz: [quadrado(3, 6, 5, 9)],
      fonteDaCicatriz: FONTES.SENTINEL2,
    })
    expect(d.celulas.size).toBe(6)
    expect(d.fonte).toBe(FONTES.SENTINEL2)
  })

  it('descarta pedaço da cicatriz a mais de 4 células da observação', () => {
    const d = dominioDoEvento({
      observacoes,
      janela,
      cicatriz: [quadrado(3, 6, 5, 9), quadrado(9, 6, 10, 9)],
      fonteDaCicatriz: FONTES.SENTINEL2,
    })
    expect(d.celulas.size).toBe(6)
  })

  it('lança erro quando o domínio fica vazio', () => {
    expect(() =>
      dominioDoEvento({ observacoes, janela, cicatriz: [quadrado(8, 1, 9, 2)], fonteDaCicatriz: FONTES.SENTINEL2 }),
    ).toThrow('Domínio vazio')
  })

  it('é a união das observações, e ignora observação sem geometria', () => {
    const d = dominioDoEvento({
      observacoes: [...observacoes, { tempo: 1, areaHa: 2, focos: 1, geometria: null }],
      janela,
    })
    expect(d.celulas.size).toBe(9)
  })
})

describe('aplicarDominio', () => {
  it('põe NAO_QUEIMA fora do domínio, mantém dentro e não altera o original', () => {
    const classes = new Uint8Array(100).fill(CLASSE.LAVRADO)
    const d = dominioDoEvento({ observacoes, janela })
    const saida = aplicarDominio(classes, d, 10)
    expect(saida[1 * 10 + 2]).toBe(CLASSE.LAVRADO)
    expect(saida[0]).toBe(CLASSE.NAO_QUEIMA)
    expect(saida.filter((c) => c === CLASSE.LAVRADO)).toHaveLength(9)
    expect(classes.every((c) => c === CLASSE.LAVRADO)).toBe(true)
  })
})
