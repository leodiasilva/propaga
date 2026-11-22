import { describe, expect, it } from 'vitest'
import { duracao, escapar, horaDoRelogio, htmlCaminho, htmlDestaque, htmlFaixas, primeiroNoCaminho } from './ficha.js'

// 22/11/2026 14h00 em Boa Vista (UTC-4)
const INICIO = Date.parse('2026-11-22T18:00:00Z')

describe('tempo na ficha', () => {
  it('duração arredondada a 10 minutos', () => {
    expect(duracao(0)).toBe('agora')
    expect(duracao(3)).toBe('10 min')
    expect(duracao(44)).toBe('40 min')
    expect(duracao(60)).toBe('1 h')
    expect(duracao(221)).toBe('3 h 40')
  })

  it('hora do relógio de Boa Vista', () => {
    expect(horaDoRelogio(INICIO)).toBe('14h00')
    expect(horaDoRelogio(INICIO, 220)).toBe('17h40')
    expect(horaDoRelogio(INICIO, 720)).toBe('02h00')
  })
})

describe('destaque', () => {
  const itens = [
    { nome: 'Fazenda já queimando', tipo: 'Localidade', minutos: 0 },
    { nome: 'Escola <Teste>', tipo: 'Escola', minutos: 220 },
    { nome: 'Vila só no pior', tipo: 'Localidade', minutos: 100, soNoPiorCaso: true },
  ]

  it('o primeiro no caminho é o primeiro que o cenário provável alcança depois de agora', () => {
    expect(primeiroNoCaminho(itens).nome).toBe('Escola <Teste>')
    expect(primeiroNoCaminho([itens[2]])).toBeNull()
  })

  it('mostra nome escapado, duração e hora, quando nada já está na área', () => {
    const html = htmlDestaque({ itens: itens.slice(1), inicio: INICIO, areaHa12: 700 })
    expect(html).toContain('Escola &lt;Teste&gt;')
    expect(html).toContain('3 h 40')
    expect(html).toContain('às 17h40')
  })

  it('sem nada no caminho, mostra a área; sem propagação, o motivo e o pior caso', () => {
    expect(htmlDestaque({ itens: [], inicio: INICIO, areaHa12: 775 })).toContain('+775')
    const parado = htmlDestaque({ itens: [], semPropagacao: 'A mata está úmida demais.', piorCasoHa: 7731 })
    expect(parado).toContain('A mata está úmida demais.')
    expect(parado).toContain('7.731 ha')
    // o pior caso supõe uma mata mais seca que a estimada, e a frase diz isso
    expect(parado).toContain('mata mais seca')
  })

  it('o que já está na área do fogo vem primeiro, antes do que chega depois', () => {
    const lista = [
      { nome: 'Escola Estadual A', tipo: 'Escola', minutos: 0 },
      { nome: 'Vicinal B', tipo: 'Rodovia', minutos: 40 },
    ]
    const html = htmlDestaque({ itens: lista, inicio: INICIO, areaHa12: 100 })
    expect(html).toContain('Já na área do fogo')
    expect(html).toContain('Escola Estadual A')
    expect(html).not.toContain('Vicinal B')
  })

  it('sem nada no cenário provável, mostra o primeiro do pior caso, dito como tal', () => {
    const lista = [{ nome: 'Terra Indígena X', tipo: 'Terra indígena', minutos: 200, soNoPiorCaso: true }]
    const html = htmlDestaque({ itens: lista, inicio: INICIO, areaHa12: 100 })
    expect(html).toContain('Só no pior caso')
    expect(html).toContain('Terra Indígena X')
    expect(html).toContain('3 h 20')
    expect(html).not.toContain('Nada mapeado')
  })
})

describe('faixas e caminho', () => {
  it('três faixas e o pior caso', () => {
    const html = htmlFaixas([49, 198, 775], 4483)
    expect(html.match(/<li/g)).toHaveLength(4)
    expect(html).toContain('+4.483')
  })

  it('a lista leva a hora de chegada para acender na reprodução', () => {
    const html = htmlCaminho(
      { itens: [{ nome: 'Escola', tipo: 'Escola', minutos: 90 }], vegetacao: { lavradoHa: 0, florestaHa: 0 }, pessoas: null },
      INICIO,
    )
    expect(html).toContain('data-minutos="90"')
    expect(html).toContain('às 15h30')
  })

  it('escapa nomes', () => {
    expect(escapar('<b>"x"</b>')).toBe('&lt;b&gt;&quot;x&quot;&lt;/b&gt;')
  })
})
