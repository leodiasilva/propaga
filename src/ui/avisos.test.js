import { describe, expect, it } from 'vitest'
import { textoElNino, textoMeiaVida } from './avisos.js'

describe('textoElNino', () => {
  const texto = textoElNino()

  it('diz a fonte e a data do boletim, para ninguém ler como dado ao vivo', () => {
    expect(texto).toContain('El Niño')
    expect(texto).toContain('NOAA')
    expect(texto).toContain('12/11/2026')
  })

  it('manda olhar o pior caso e diz que a floresta fechada também queima', () => {
    expect(texto).toContain('pior caso')
    expect(texto).toMatch(/floresta fechada também queima/)
    expect(texto).toMatch(/não apagar à noite/)
  })

  it('fecha com a orientação: planeje pela hora mais cedo', () => {
    expect(texto).toContain('planeje pela hora mais cedo')
  })

  it('nunca diz que a floresta primária não queima', () => {
    expect(texto).not.toMatch(/não queima/)
  })
})

describe('textoMeiaVida', () => {
  it('lê a meia-vida dos ajustes, com vírgula decimal', () => {
    expect(textoMeiaVida(1.2)).toContain('a cada 1,2 h')
    expect(textoMeiaVida(4)).toContain('a cada 4 h')
    expect(textoMeiaVida(4)).toContain('O pior caso não tem esse enfraquecimento')
  })

  it('sem meia-vida nos ajustes, não escreve nada', () => {
    expect(textoMeiaVida(undefined)).toBe('')
    expect(textoMeiaVida(null)).toBe('')
    expect(textoMeiaVida(0)).toBe('')
  })
})
