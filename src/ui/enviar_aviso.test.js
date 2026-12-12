import { describe, expect, it, vi } from 'vitest'
import { AVISO_DE_SEGURANCA, textoDoAviso } from './aviso_texto.js'
import { LIMITE_CODIFICADO, LIMITE_DO_ASSUNTO, LIMITE_DO_WHATSAPP, assuntoDoAviso, encurtarParaEndereco, enviar, urlDoCanal, urlDoEmail, urlDoWhatsApp } from './enviar_aviso.js'

const TEXTO = 'Fogo a 3 km de São João & arredores\nAvanço: +120 ha em 3 h?\n\nNão use para posicionar equipe.'

describe('endereço do WhatsApp', () => {
  it('abre o wa.me sem destinatário, com o texto inteiro de volta ao decodificar', () => {
    const url = new URL(urlDoWhatsApp(TEXTO))
    expect(url.origin + url.pathname).toBe('https://wa.me/')
    expect([...url.searchParams.keys()]).toEqual(['text'])
    expect(url.searchParams.get('text')).toBe(TEXTO)
  })

  it('corta só o texto que passa do teto do wa.me', () => {
    const longo = `${'ação é coração. '.repeat(600)}\n\nAviso final.`
    const codificado = urlDoWhatsApp(longo).split('?text=')[1]
    expect(codificado.length).toBeLessThanOrEqual(LIMITE_DO_WHATSAPP)
    expect(decodeURIComponent(codificado).endsWith('…\n\nAviso final.')).toBe(true)
  })

  it('codifica acentos, quebras de linha, "&", "?" e "#"', () => {
    const url = urlDoWhatsApp('ção\nA & B? #1')
    expect(url).toBe('https://wa.me/?text=%C3%A7%C3%A3o%0AA%20%26%20B%3F%20%231')
  })
})

describe('endereço do e-mail', () => {
  it('não tem destinatário e leva assunto e corpo codificados', () => {
    const url = urlDoEmail(TEXTO, 'Fogo: São João & cia')
    expect(url.startsWith('mailto:?subject=')).toBe(true)
    const [assunto, corpo] = url.slice('mailto:?'.length).split('&')
    expect(decodeURIComponent(assunto)).toBe('subject=Fogo: São João & cia')
    expect(decodeURIComponent(corpo)).toBe(`body=${TEXTO.replace(/\n/g, '\r\n')}`)
  })

  it('usa %20 nos espaços (e não "+") e CR LF nas quebras de linha', () => {
    const url = urlDoEmail('a b\nc', 'x y')
    expect(url).toBe('mailto:?subject=x%20y&body=a%20b%0D%0Ac')
  })

  it('fica dentro do limite mesmo com muitas quebras de linha', () => {
    const longo = `${Array.from({ length: 300 }, (_, i) => `linha ${i} com acentuação`).join('\n')}\n\nAviso final.`
    const corpo = urlDoEmail(longo, 'x').split('&body=')[1]
    expect(corpo.length).toBeLessThanOrEqual(LIMITE_CODIFICADO)
    expect(decodeURIComponent(corpo).endsWith('…\r\n\r\nAviso final.')).toBe(true)
  })
})

describe('corte para caber no endereço', () => {
  it('não mexe no texto que cabe', () => {
    expect(encurtarParaEndereco(TEXTO)).toBe(TEXTO)
  })

  it('corta o meio, marca com reticências e mantém o último parágrafo', () => {
    const longo = `${'ação é coração. '.repeat(200)}\n\nAviso final.`
    const curto = encurtarParaEndereco(longo, 400)
    expect(encodeURIComponent(curto).length).toBeLessThanOrEqual(400)
    expect(curto.endsWith('\n…\n\nAviso final.')).toBe(true)
    expect(longo.startsWith(curto.split('\n…')[0])).toBe(true)
  })

  it('com várias linhas, corta em linha inteira: não deixa frase pela metade', () => {
    const longo = `Primeira linha.\nSegunda linha, bem mais comprida do que a primeira.\nTerceira linha.\n\nAviso final.`
    const curto = encurtarParaEndereco(longo, 100)
    expect(encodeURIComponent(curto).length).toBeLessThanOrEqual(100)
    expect(curto).toBe('Primeira linha.\n…\n\nAviso final.')
  })

  it('nunca parte uma letra codificada nem um emoji', () => {
    const longo = '🔥ção'.repeat(300)
    for (const limite of [50, 51, 52, 53, 54, 55, 56, 57, 58, 59]) {
      const curto = encurtarParaEndereco(longo, limite)
      expect(() => decodeURIComponent(encodeURIComponent(curto))).not.toThrow()
      expect(encodeURIComponent(curto).length).toBeLessThanOrEqual(limite)
      expect(curto.endsWith('…')).toBe(true)
      expect(longo.startsWith(curto.slice(0, -1))).toBe(true)
    }
  })

  it('sem parágrafo final que caiba, corta do fim', () => {
    const curto = encurtarParaEndereco('a'.repeat(500), 100)
    expect(curto).toBe(`${'a'.repeat(91)}…`)
  })
})

describe('assunto do e-mail', () => {
  it('leva o lugar do fogo', () => {
    expect(assuntoDoAviso('Fogo a 4 km de Mucajaí')).toBe('Simulação de fogo do Propaga: Fogo a 4 km de Mucajaí')
  })

  it('fica numa linha só e dentro do limite', () => {
    const assunto = assuntoDoAviso(`Fogo\nperto de ${'Caracaraí '.repeat(20)}`)
    expect(assunto).not.toMatch(/\n/)
    expect(Array.from(assunto).length).toBeLessThanOrEqual(LIMITE_DO_ASSUNTO)
    expect(assunto.endsWith('…')).toBe(true)
  })

  it('sem lugar, fica só o nome', () => {
    expect(assuntoDoAviso('  ')).toBe('Simulação de fogo do Propaga')
  })
})

describe('o aviso de verdade', () => {
  const aviso = textoDoAviso({
    titulo: 'E se pegar fogo aqui?',
    detalhe: 'Lavrado, a 12 km de Boa Vista',
    inicio: Date.UTC(2026, 10, 26, 18, 0),
    areas: [120, 480, 1500],
    piorCasoHa: 4200,
    itens: [],
    clima: { ventoKmh: 18, ventoDe: 90, temperatura: 33, umidadeRelativa: 41 },
  })

  it('vai inteiro, com o aviso de uso e de incerteza, pelos dois canais', () => {
    expect(new URL(urlDoWhatsApp(aviso)).searchParams.get('text')).toBe(aviso)
    expect(decodeURIComponent(urlDoEmail(aviso).split('&body=')[1])).toBe(aviso.replace(/\n/g, '\r\n'))
    expect(aviso.endsWith(AVISO_DE_SEGURANCA)).toBe(true)
  })

  it('cortado, ainda termina com o aviso de uso e de incerteza', () => {
    const cortado = new URL(urlDoWhatsApp(aviso, 1000)).searchParams.get('text')
    expect(cortado).not.toBe(aviso)
    expect(cortado.endsWith(`…\n\n${AVISO_DE_SEGURANCA}`)).toBe(true)
  })
})

describe('enviar(canal, texto)', () => {
  it('abre o endereço do canal', () => {
    const abrir = vi.fn()
    expect(enviar('whatsapp', TEXTO, { abrir })).toBe(true)
    expect(abrir).toHaveBeenCalledWith(urlDoWhatsApp(TEXTO))
    expect(enviar('email', TEXTO, { assunto: 'x', abrir })).toBe(true)
    expect(abrir).toHaveBeenLastCalledWith(urlDoEmail(TEXTO, 'x'))
  })

  it('não abre nada sem texto ou com canal desconhecido', () => {
    const abrir = vi.fn()
    expect(enviar('whatsapp', '', { abrir })).toBe(false)
    expect(enviar('pombo', TEXTO, { abrir })).toBe(false)
    expect(urlDoCanal('pombo', TEXTO)).toBeNull()
    expect(abrir).not.toHaveBeenCalled()
  })
})
