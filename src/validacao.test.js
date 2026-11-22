import { describe, expect, it } from 'vitest'
import { textoDaValidacao, textoDosCenarios, textoDosHorizontes } from './validacao.js'

describe('textoDaValidacao', () => {
  it('descreve o teste com o número de casos e o acerto antes e depois', () => {
    const texto = textoDaValidacao({
      validacao: { desde: '2025-07-01', maxHoras: 3, casos: 871, dentroDoDobro: 0.637, dentroDoDobroSemAjuste: 0.284 },
    })
    expect(texto).toContain('871 avanços')
    expect(texto).toContain('desde 07/2025')
    expect(texto).toContain('até 3 h')
    expect(texto).toContain('Em 64%')
    expect(texto).toContain('sem calibração: 28%')
    expect(texto).toMatch(/28%\)\.$/)
    const comMata = textoDaValidacao({
      validacao: { desde: '2025-07-01', maxHoras: 3, casos: 871, dentroDoDobro: 0.6, dentroDoDobroSemAjuste: 0.3, condicaoDaMata: 'seca' },
    })
    expect(comMata).toContain('com a mata em condição de queimar.')
  })

  it('a nota dos cenários diz quanto o pior caso cobriu nos testes', () => {
    expect(textoDosCenarios({ validacao: { piorCasoCobre: 0.878 } })).toContain('em 88% dos casos')
    expect(textoDosCenarios({})).toMatch(/^6 cenários/)
    expect(textoDosCenarios({})).not.toContain('Nos testes')
  })

  it('não mostra nada enquanto o motor não foi calibrado', () => {
    expect(textoDaValidacao({ ajustes: {} })).toBeNull()
    expect(textoDaValidacao(undefined)).toBeNull()
  })
})

describe('acerto por horizonte', () => {
  const base = { casos: 871, maxHoras: 3, dentroDoDobro: 0.615 }
  it('mostra o acerto até 3 h e de 6 a 12 h, e diz quando a projeção longa exagera', () => {
    const texto = textoDosHorizontes({ validacao: { ...base, longos: { horas: '6 a 12', casos: 1870, dentroDoDobro: 0.075, razaoMediana: 6.65 } } })
    expect(texto).toContain('Até 3 h: 62%')
    expect(texto).toContain('De 6 a 12 h: 8% (1.870 casos)')
    expect(texto).toContain('6,7 vezes')
  })

  it('sem exagero na mediana, não fala em exagerar; sem os longos, não mostra nada', () => {
    const texto = textoDosHorizontes({ validacao: { ...base, longos: { horas: '6 a 12', casos: 1870, dentroDoDobro: 0.5, razaoMediana: 1.2 } } })
    expect(texto).not.toContain('exagerar')
    expect(textoDosHorizontes({ validacao: base })).toBeNull()
  })
})
