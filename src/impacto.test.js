import { describe, expect, it } from 'vitest'
import {
  arredondarPessoas,
  carbonoDoLavrado,
  impactoDasLinhas,
  impactoDosPoligonos,
  impactoDosPontos,
  noCaminhoDoFogo,
  pessoasNaArea,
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

describe('escolas, saúde e linhas de transmissão no caminho do fogo', () => {
  const ponto = (lon, lat, nome, tipo) => ({ geometry: { type: 'Point', coordinates: [lon, lat] }, properties: { nome, tipo } })
  const linha = (coords, nome) => ({
    geometry: { type: 'LineString', coordinates: coords },
    properties: { nome, tipo: 'Linha de transmissão 500 kV' },
  })

  it('conta escolas e unidades de saúde pelo raio de 500 m, como as localidades', () => {
    // células de 1 km: 500 m arredondam para 1 célula de raio
    const itens = noCaminhoDoFogo(simulacao(), {
      escolas: [ponto(0.105, 0.105, 'Escola Estadual Teste', 'Escola')],
      saude: [ponto(0.065, 0.105, 'UBS Teste', 'Unidade básica de saúde'), ponto(3, 3, 'Longe', 'Hospital geral')],
    })
    expect(itens).toEqual([
      { nome: 'UBS Teste', tipo: 'Unidade básica de saúde', minutos: 50, ponto: [0.065, 0.105] },
      { nome: 'Escola Estadual Teste', tipo: 'Escola', minutos: 90, ponto: [0.105, 0.105] },
    ])
  })

  it('conta a linha de transmissão pela primeira célula do traçado alcançada', () => {
    const itens = noCaminhoDoFogo(simulacao(), {
      linhasTransmissao: [
        linha([[0.175, 0.15], [0.135, 0.05]], 'LT 500 kV Teste'),
        linha([[0.185, 0.15], [0.195, 0.05]], 'LT 500 kV Teste'),
      ],
    })
    expect(itens).toEqual([{ nome: 'LT 500 kV Teste', tipo: 'Linha de transmissão 500 kV', minutos: 130 }])
  })

  it('respeita o horizonte', () => {
    expect(noCaminhoDoFogo(simulacao(100), { linhasTransmissao: [linha([[0.175, 0.15], [0.135, 0.05]], 'LT')] })).toEqual([])
  })
})

describe('população na área projetada', () => {
  // células de 0,01 grau; uma célula do IBGE de 1 km cobre só a célula da simulação em que cai
  it('soma as pessoas das células alcançadas em cada horizonte', () => {
    const celulas = [0.055, 0.105, 1000, 100, 0.155, 0.105, 1000, 40, 5, 5, 1000, 999]
    const [em60, em120, em720] = pessoasNaArea(simulacao(), celulas, [60, 120, 720])
    expect(em60).toBe(100) // coluna 5, atingida aos 50 min
    expect(em120).toBe(100)
    expect(em720).toBe(140) // coluna 15, aos 150 min; a terceira está fora da janela
  })

  it('reparte a célula do IBGE pela fração alcançada', () => {
    // célula de 4,45 km (0,04 grau) centrada na divisa entre as colunas 4 e 5: 4 x 4 células da simulação
    const celulas = [0.05, 0.1, 0.04 * 111320, 160]
    const [em40, em50, em60, em70] = pessoasNaArea(simulacao(), celulas, [40, 50, 60, 70])
    expect(em40).toBe(80) // colunas 3 e 4 de 3 a 6
    expect(em50).toBe(120)
    expect(em60).toBe(160)
    expect(em70).toBe(160)
  })

  it('conta como não alcançada a parte da célula fora da janela', () => {
    // centro na borda oeste: metade da célula fica fora
    const [total] = pessoasNaArea(simulacao(), [0, 0.1, 0.04 * 111320, 160], [720])
    expect(total).toBe(80)
  })

  it('usa a célula da simulação que contém o centro quando a do IBGE é menor', () => {
    const [total] = pessoasNaArea(simulacao(), [0.0525, 0.1025, 200, 7], [50])
    expect(total).toBe(7)
  })

  it('arredonda para não sugerir precisão que o dado não tem', () => {
    expect(arredondarPessoas(0.4)).toBe(0)
    expect(arredondarPessoas(7.6)).toBe(8)
    expect(arredondarPessoas(347)).toBe(350)
    expect(arredondarPessoas(12_345)).toBe(12_300)
  })
})
