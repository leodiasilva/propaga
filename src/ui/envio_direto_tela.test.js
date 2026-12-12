import { describe, expect, it } from 'vitest'
import { CAMPOS_DO_CANAL, ligarEnvioDireto, mensagemDoEnvio } from './envio_direto_tela.js'

describe('envio direto na tela', () => {
  it('tem um campo para cada canal do serviço', () => {
    expect(Object.keys(CAMPOS_DO_CANAL)).toEqual(['whatsapp', 'email'])
    expect(CAMPOS_DO_CANAL.whatsapp.tipo).toBe('tel')
    expect(CAMPOS_DO_CANAL.email.tipo).toBe('email')
  })

  it('os exemplos não trazem contato de ninguém', () => {
    expect(CAMPOS_DO_CANAL.whatsapp.exemplo).toContain('X')
    expect(CAMPOS_DO_CANAL.email.exemplo).toBe('nome@exemplo.com')
  })

  it('diz por onde o aviso foi enviado', () => {
    expect(mensagemDoEnvio({ ok: true }, 'email')).toBe('Aviso enviado por e-mail.')
    expect(mensagemDoEnvio({ ok: true }, 'whatsapp')).toBe('Aviso enviado por WhatsApp.')
  })

  it('repete a mensagem do serviço quando o envio falha', () => {
    expect(mensagemDoEnvio({ ok: false, motivo: 'limite', mensagem: 'Muitos pedidos.' }, 'email')).toBe('Muitos pedidos.')
    expect(mensagemDoEnvio({ ok: false }, 'email')).toMatch(/Copie o aviso/)
  })

  it('não monta nada sem serviço configurado', () => {
    expect(ligarEnvioDireto({ depoisDe: {}, referencia: {}, aviso: () => null, configurado: false })).toBeNull()
  })
})
