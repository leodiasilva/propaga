import { describe, expect, it } from 'vitest'
import {
  carbonoDoLavrado,
  impactoDasLinhas,
  impactoDosPoligonos,
  impactoDosPontos,
  noCaminhoDoFogo,
} from './impacto.js'

// Janela de 20 x 20 células de 0,01 grau, com o canto noroeste em (0, 0,2).
// O fogo começa na coluna 0 e avança para leste 10 minutos por coluna.
const N = 20
function simulacao(horizonte = 720) {
  const chegada = new Float64Array(N * N)
  for (let lin = 0; lin < N; lin++) for (let col = 0; col < N; col++) chegada[lin * N + col] = col * 10
  return { chegada, n: N, oeste: 0, norte: 0.2, celulaGraus: 0.01, celula: 1000, horizonte }
}

const quadrado = (x0, y0, x1, y1) => ({
  type: 'Polygon',
  coordinates: [
    [
      [x0, y0],
      [x1, y0],
      [x1, y1],
      [x0, y1],
      [x0, y0],
    ],
  ],
})

describe('polígonos no caminho do fogo', () => {
  const feicoes = [
    { geometry: quadrado(0.05, 0.05, 0.08, 0.08), properties: { nome: 'TI Teste', tipo: 'Terra indígena' } },
    { geometry: quadrado(5, 5, 6, 6), properties: { nome: 'Longe', tipo: 'Terra indígena' } },
  ]

  it('diz quando o fogo entra e quanta área atinge', () => {
    const [item, ...resto] = impactoDosPoligonos(simulacao(), feicoes)
    expect(resto).toEqual([])
    expect(item.nome).toBe('TI Teste')
    // colunas 5, 6 e 7 (3 x 3 células de 100 ha); a primeira é atingida aos 50 min
    expect(item.minutos).toBe(50)
    expect(item.areaHa).toBe(900)
  })

  it('respeita o horizonte', () => {
    expect(impactoDosPoligonos(simulacao(40), feicoes)).toEqual([])
    const [item] = impactoDosPoligonos(simulacao(60), feicoes)
    expect(item.areaHa).toBe(600) // só as colunas 5 e 6
  })
})

describe('localidades no caminho do fogo', () => {
  const vila = (lon, lat, nome) => ({ geometry: { type: 'Point', coordinates: [lon, lat] }, properties: { nome } })

  it('conta a chegada na vizinhança da localidade', () => {
    // a vila está na coluna 10; com raio de 2 km (2 células) o fogo chega aos 80 min
    const [item] = impactoDosPontos(simulacao(), [vila(0.105, 0.105, 'Vila')], 2000)
    expect(item).toMatchObject({ nome: 'Vila', minutos: 80 })
  })

  it('ignora localidades fora da janela ou além do horizonte', () => {
    expect(impactoDosPontos(simulacao(), [vila(3, 3, 'Longe')])).toEqual([])
    expect(impactoDosPontos(simulacao(60), [vila(0.195, 0.1, 'Tarde')], 0)).toEqual([])
  })
})

describe('rodovias no caminho do fogo', () => {
  const estrada = (coords, nome) => ({ geometry: { type: 'LineString', coordinates: coords }, properties: { nome, tipo: 'Rodovia federal' } })

  it('usa o ponto da rodovia a que o fogo chega primeiro', () => {
    const itens = impactoDasLinhas(simulacao(), [
      estrada(
        [
          [0.155, 0.19],
          [0.085, 0.01],
        ],
        'BR-TESTE',
      ),
    ])
    expect(itens).toHaveLength(1)
    expect(itens[0].minutos).toBe(80) // o trecho mais a oeste fica na coluna 8
  })

  it('junta os trechos de mesmo nome', () => {
    const itens = impactoDasLinhas(simulacao(), [
      estrada([[0.155, 0.1], [0.165, 0.1]], 'VIC-1'),
      estrada([[0.035, 0.1], [0.045, 0.1]], 'VIC-1'),
    ])
    expect(itens).toHaveLength(1)
    expect(itens[0].minutos).toBe(30)
  })
})

describe('resumo e carbono', () => {
  it('ordena tudo pela hora de chegada', () => {
    const itens = noCaminhoDoFogo(simulacao(), {
      localidades: [{ geometry: { type: 'Point', coordinates: [0.125, 0.1] }, properties: { nome: 'Vila' } }],
      terrasIndigenas: [{ geometry: quadrado(0.05, 0.05, 0.08, 0.08), properties: { nome: 'TI' } }],
    })
    expect(itens.map((i) => i.nome)).toEqual(['TI', 'Vila'])
  })

  it('estima o carbono do lavrado pela faixa medida em Roraima', () => {
    const { minimo, maximo } = carbonoDoLavrado(1000)
    expect(minimo).toBe(551)
    expect(maximo).toBe(1474)
  })
})
