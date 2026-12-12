import { describe, expect, it, vi } from 'vitest'

// o estilo não interessa aos testes
vi.mock('./aceiro.css', () => ({}))

const { AVISO_DO_ACEIRO, geojsonDoAceiro, hectares, htmlComparacao, textoDaDiferenca } = await import('./aceiro_tela.js')

const lado = (semHa, comHa) => ({ semHa, comHa, diferencaHa: semHa - comHa })
const comparacao = [
  { horas: 3, referencia: lado(120, 80), adversos: lado(400, 310.4) },
  { horas: 6, referencia: lado(300, 150), adversos: lado(900, 900) },
  { horas: 12, referencia: lado(800, 420), adversos: lado(2500, 2100) },
]

describe('textos do aceiro', () => {
  it('hectares: inteiro a partir de 10, uma casa abaixo', () => {
    expect(hectares(1234.6)).toBe('1.235 ha')
    expect(hectares(4.56)).toBe('4,6 ha')
    expect(hectares(0)).toBe('0 ha')
  })

  it('diferença em palavras', () => {
    expect(textoDaDiferenca(40)).toBe('40 ha a menos')
    expect(textoDaDiferenca(0)).toBe('sem diferença')
    expect(textoDaDiferenca(0.01)).toBe('sem diferença')
    expect(textoDaDiferenca(-2)).toBe('2 ha a mais')
  })

  it('a comparação traz os dois cenários e os três horizontes', () => {
    const html = htmlComparacao(comparacao)
    expect(html).toContain('Cenário de referência')
    expect(html).toContain('Cenários adversos')
    expect(html).toContain('<td>120 ha</td><td>80 ha</td><td>40 ha a menos</td>')
    expect(html).toContain('<td>900 ha</td><td>900 ha</td><td>sem diferença</td>')
    expect(html.match(/alcance possível/g)).toHaveLength(4) // 6 e 12 horas, nos dois cenários
    expect(html).not.toContain('não mudou')
  })

  it('diz quando o aceiro não mudou nada', () => {
    const igual = comparacao.map((l) => ({ horas: l.horas, referencia: lado(10, 10), adversos: lado(20, 20) }))
    expect(htmlComparacao(igual)).toContain('não mudou a área alcançada')
  })

  it('diz quando a linha ficou fora da área simulada', () => {
    const html = htmlComparacao(comparacao, { marcadas: 0 })
    expect(html).toContain('fora da área simulada')
    expect(html).not.toContain('<table')
  })

  it('o vocabulário da tela e o aviso fixo', () => {
    const html = htmlComparacao(comparacao) + AVISO_DO_ACEIRO
    for (const proibido of ['pior caso', 'cenário provável', 'acerto', 'precisão']) expect(html.toLowerCase()).not.toContain(proibido)
    expect(AVISO_DO_ACEIRO).toContain('Não foi validado contra incêndio real.')
  })
})

describe('aceiro no mapa', () => {
  it('um ponto só não tem linha; dois ou mais têm', () => {
    expect(geojsonDoAceiro([]).features).toHaveLength(0)
    expect(geojsonDoAceiro([[-61, 3]]).features.map((f) => f.geometry.type)).toEqual(['Point'])
    const dois = geojsonDoAceiro([[-61, 3], [-60.9, 3.1]])
    expect(dois.features.map((f) => f.geometry.type)).toEqual(['Point', 'Point', 'LineString'])
    expect(dois.features.at(-1).geometry.coordinates).toEqual([[-61, 3], [-60.9, 3.1]])
  })
})
