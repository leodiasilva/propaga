import { describe, expect, it } from 'vitest'
import { textoDoAviso } from './aviso_texto.js'

// 26/11/2026, 21h30 em Boa Vista (UTC-4)
const INICIO = Date.UTC(2026, 10, 27, 1, 30)
const base = {
  titulo: 'A 15 km de Tezão (Bonfim)',
  detalhe: 'Evento 7215602, ativo · 14,6 km² em 8 dias · última detecção há 12 h',
  inicio: INICIO,
  areas: [342, 911, 2025],
  piorCasoHa: 5157,
  itens: [
    { nome: 'Muriru', tipo: 'Terra indígena', minutos: 660, minutosLivre: 550 },
    { nome: 'Vila Nova', tipo: 'Localidade', minutos: 700, minutosLivre: 700, soNoPiorCaso: true },
  ],
  pessoas: { provavel: [0, 0, 120], piorCaso: 900 },
  clima: { ventoKmh: 11, ventoDe: 90, temperatura: 33, umidadeRelativa: 51 },
}

describe('texto do aviso para copiar', () => {
  const texto = textoDoAviso(base)

  it('abre dizendo o que é e de qual fogo, com a hora da projeção em Boa Vista', () => {
    const linhas = texto.split('\n')
    expect(linhas[0]).toBe('PROPAGA · simulação de fogo (experimental: apoio à decisão, não previsão exata)')
    expect(linhas[1]).toBe('A 15 km de Tezão (Bonfim)')
    expect(linhas[2]).toBe('Evento 7215602, ativo · 14,6 km² em 8 dias · última detecção há 12 h')
    expect(texto).toContain('Projeção feita em 26/11/2026, às 21h30 (hora de Boa Vista).')
  })

  it('dá o avanço em 3 h e trata 6 e 12 h como alcance possível, com os cenários adversos', () => {
    expect(texto).toContain('Avanço no cenário de referência: +342 ha em 3 h.')
    expect(texto).toContain('Alcance possível: +911 ha em 6 h e +2.025 ha em 12 h.')
    expect(texto).toContain('Cenários adversos em 12 h: +5.157 ha.')
  })

  it('lista o que está no caminho pela hora mais cedo, com a janela', () => {
    expect(texto).toContain('No caminho, pela hora mais cedo:')
    expect(texto).toContain('1. Muriru (Terra indígena): entre 9 h 10 (nos cenários adversos) e 11 h (referência)')
    expect(texto).toContain('2. Vila Nova (Localidade): a partir de 11 h 40, nos cenários adversos; fora do cenário de referência em 12 h')
  })

  it('diz as pessoas na área, o tempo de agora e fecha com o aviso de segurança', () => {
    expect(texto).toContain('Moradores recenseados na área em 12 h (Censo 2022): 120 no cenário de referência; até 900 nos cenários adversos.')
    expect(texto).toContain('Vento de 11 km/h do leste, 33 °C, umidade do ar de 51%.')
    expect(texto.trim().split('\n').at(-1)).toBe('Não use para posicionar equipe nem rota de fuga: o vento pode virar, e o fogo pode passar dos cenários adversos. Direção, área e horários de chegada não foram validados para uso operacional: leia como alcance possível.')
  })

  it('sem nada no caminho, diz isso; com muitos itens, mostra os cinco primeiros e conta o resto', () => {
    expect(textoDoAviso({ ...base, itens: [] })).toContain('Nada mapeado no caminho em 12 h.')
    const muitos = Array.from({ length: 8 }, (_, i) => ({ nome: `Lugar ${i + 1}`, tipo: 'Localidade', minutos: 60 * (i + 1) }))
    const longo = textoDoAviso({ ...base, itens: muitos })
    expect(longo).toContain('5. Lugar 5 (Localidade)')
    expect(longo).not.toContain('6. Lugar 6')
    expect(longo).toContain('e mais 3.')
  })

  it('quando o cenário de referência não avança, diz isso e dá os cenários adversos', () => {
    const parado = textoDoAviso({ ...base, areas: null, itens: [] })
    expect(parado).toContain('No cenário de referência o fogo não avança a partir daqui.')
    expect(parado).toContain('Cenários adversos em 12 h: +5.157 ha.')
    expect(parado).not.toContain('Avanço no cenário de referência')
  })

  it('leva o alerta de frente antiga para a mensagem, logo abaixo do detalhe', () => {
    const alerta = 'Sem frente de fogo nas últimas 24 horas: este fogo pode já estar apagado.'
    const linhas = textoDoAviso({ ...base, alerta }).split('\n')
    expect(linhas[3]).toBe(`ATENÇÃO: ${alerta}`)
    expect(textoDoAviso(base)).not.toContain('ATENÇÃO')
  })

  it('sem previsão do tempo nem população, as linhas correspondentes não aparecem', () => {
    const curto = textoDoAviso({ ...base, clima: null, pessoas: null })
    expect(curto).not.toContain('Vento de')
    expect(curto).not.toContain('Moradores recenseados')
  })
})
