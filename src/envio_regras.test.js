import { describe, expect, it } from 'vitest'
import { AVISO_DE_SEGURANCA } from './ui/aviso_texto.js'
import { TAMANHO_MAXIMO_DO_TEXTO, TRECHO_DE_USO, telefoneDoBrasil, validarDestino, validarTexto } from './envio_regras.js'

describe('telefoneDoBrasil', () => {
  it('aceita com 55, sem 55 e com pontuação', () => {
    expect(telefoneDoBrasil('5595900000000')).toBe('5595900000000')
    expect(telefoneDoBrasil('+55 (95) 90000-0000')).toBe('5595900000000')
    expect(telefoneDoBrasil('(95) 90000-0000')).toBe('5595900000000')
    expect(telefoneDoBrasil('95 3000-0000')).toBe('559530000000')
  })

  it('trata DDD 55 sem DDI como número do Brasil', () => {
    expect(telefoneDoBrasil('55 90000-0000')).toBe('5555900000000')
  })

  it('recusa outro país, DDD impossível, tamanho errado e letras', () => {
    expect(telefoneDoBrasil('+1 202 555 0100')).toBeNull()
    expect(telefoneDoBrasil('+351 910 000 000')).toBeNull()
    expect(telefoneDoBrasil('5505900000000')).toBeNull()
    expect(telefoneDoBrasil('559590000000')).toBeNull() // 8 dígitos começando com 9
    expect(telefoneDoBrasil('55959000000000')).toBeNull()
    expect(telefoneDoBrasil('95 9000A-0000')).toBeNull()
    expect(telefoneDoBrasil('')).toBeNull()
    expect(telefoneDoBrasil(5595900000000)).toBeNull()
  })
})

describe('validarDestino', () => {
  it('aceita um e-mail bem formado e tira os espaços das pontas', () => {
    expect(validarDestino('email', ' pessoa@example.com ')).toEqual({ ok: true, destino: 'pessoa@example.com' })
  })

  it('recusa e-mail malformado ou mais de um endereço', () => {
    for (const ruim of ['pessoa', 'pessoa@', '@example.com', 'pessoa@example', 'a@example.com, b@example.com', 'a@example.com;b@example.com', 'Nome <a@example.com>', 'a b@example.com', `${'a'.repeat(250)}@example.com`]) {
      expect(validarDestino('email', ruim).ok, ruim).toBe(false)
    }
  })

  it('devolve o telefone em dígitos com 55', () => {
    expect(validarDestino('whatsapp', '(95) 90000-0000')).toEqual({ ok: true, destino: '5595900000000' })
    expect(validarDestino('whatsapp', 'pessoa@example.com').ok).toBe(false)
  })

  it('recusa canal desconhecido e destino que não é texto', () => {
    expect(validarDestino('sms', '5595900000000').ok).toBe(false)
    expect(validarDestino('email', ['a@example.com']).ok).toBe(false)
    expect(validarDestino('whatsapp', undefined).ok).toBe(false)
  })
})

describe('validarTexto', () => {
  it('o trecho exigido faz parte do aviso de segurança do Propaga', () => {
    expect(AVISO_DE_SEGURANCA).toContain(TRECHO_DE_USO)
  })

  it('aceita o aviso e recusa texto qualquer, vazio ou grande demais', () => {
    expect(validarTexto(`PROPAGA\n\n${AVISO_DE_SEGURANCA}`)).toEqual({ ok: true })
    expect(validarTexto('Promoção imperdível').ok).toBe(false)
    expect(validarTexto('   ').ok).toBe(false)
    expect(validarTexto(42).ok).toBe(false)
    expect(validarTexto(AVISO_DE_SEGURANCA + 'x'.repeat(TAMANHO_MAXIMO_DO_TEXTO)).ok).toBe(false)
  })
})
