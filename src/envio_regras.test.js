import { describe, expect, it } from 'vitest'
import { AVISO_DE_SEGURANCA, textoDoAviso } from './ui/aviso_texto.js'
import { LIMITE_DO_ASSUNTO, TAMANHO_MAXIMO_DO_TEXTO, TRECHO_DE_USO, assuntoDoAviso, assuntoDoTexto, telefoneDoBrasil, validarDestino, validarTexto } from './envio_regras.js'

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

describe('assunto do e-mail', () => {
  it('diz que é simulação e onde fica o fogo', () => {
    expect(assuntoDoAviso('A 15 km de Tezão (Bonfim)')).toBe('Simulação de fogo do Propaga: A 15 km de Tezão (Bonfim)')
    expect(assuntoDoAviso()).toBe('Simulação de fogo do Propaga')
  })

  it('sai do aviso de verdade: o lugar é a segunda linha do texto', () => {
    const aviso = textoDoAviso({ titulo: 'A 15 km de Tezão (Bonfim)', inicio: Date.UTC(2026, 10, 27, 1, 30), areas: [342, 911, 2025], piorCasoHa: 5157, itens: [] })
    expect(assuntoDoTexto(aviso)).toBe('Simulação de fogo do Propaga: A 15 km de Tezão (Bonfim)')
  })

  it('fica numa linha só, dentro do limite, e sem lugar quando o texto não abre como o aviso', () => {
    const assunto = assuntoDoTexto(`PROPAGA\r\n${'Caracaraí '.repeat(20)}\r\n${AVISO_DE_SEGURANCA}`)
    expect(assunto).not.toMatch(/[\r\n]/)
    expect(Array.from(assunto).length).toBeLessThanOrEqual(LIMITE_DO_ASSUNTO)
    expect(assunto.endsWith('…')).toBe(true)
    expect(assuntoDoTexto(`Outra coisa\nlinha qualquer\n${AVISO_DE_SEGURANCA}`)).toBe('Simulação de fogo do Propaga')
    expect(assuntoDoTexto(undefined)).toBe('Simulação de fogo do Propaga')
  })
})
