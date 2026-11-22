import { describe, expect, it } from 'vitest'
import { textoDaValidacao, textoDosCenarios } from './validacao.js'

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
