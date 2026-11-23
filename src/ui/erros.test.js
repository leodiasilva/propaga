import { describe, expect, it } from 'vitest'
import { mensagemDeErro, pluralizar } from './erros.js'

describe('mensagemDeErro', () => {
  it('erro de rede vira texto simples', () => {
    expect(mensagemDeErro(new TypeError('Failed to fetch'))).toContain('Confira a internet')
  })

  it('resposta de erro do Painel do Fogo diz qual serviço e o código, sem jargão', () => {
    const t = mensagemDeErro(new Error('Painel do Fogo respondeu 503'))
    expect(t).toContain('O Painel do Fogo')
    expect(t).toContain('503')
    expect(t).not.toContain('respondeu')
  })

  it('o clima e o Censipam também têm o nome do serviço', () => {
    expect(mensagemDeErro(new Error('Open-Meteo respondeu 429'))).toContain('serviço de clima')
    expect(mensagemDeErro(new Error('Censipam respondeu 500'))).toContain('Painel do Fogo')
  })

  it('mensagem nossa, já em português, passa como veio', () => {
    expect(mensagemDeErro(new Error('O evento 5 tem menos de 3 observações (2); não dá para reconstituir.'))).toContain('menos de 3 observações')
    expect(mensagemDeErro(new Error('O Painel do Fogo demorou demais para responder. Tente de novo.'))).toContain('demorou demais')
  })
})

describe('pluralizar', () => {
  it('um no singular, o resto no plural', () => {
    expect(pluralizar(1, 'detecção', 'detecções')).toBe('1 detecção')
    expect(pluralizar(0, 'detecção', 'detecções')).toBe('0 detecções')
    expect(pluralizar(3, 'detecção', 'detecções')).toBe('3 detecções')
  })
})
