import { describe, expect, it } from 'vitest'
import { textoDaValidacao } from './validacao.js'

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
  })

  it('não mostra nada enquanto o motor não foi calibrado', () => {
    expect(textoDaValidacao({ ajustes: {} })).toBeNull()
    expect(textoDaValidacao(undefined)).toBeNull()
  })
})
