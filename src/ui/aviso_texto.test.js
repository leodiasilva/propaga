import { describe, expect, it } from 'vitest'
import { O_QUE_SAO_OS_CENARIOS, chegadaNoAviso, textoDoAviso } from './aviso_texto.js'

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

  it('abre dizendo o que é e de qual fogo, com a hora da simulação em Boa Vista', () => {
    const linhas = texto.split('\n')
    expect(linhas[0]).toBe('PROPAGA · simulação de fogo em Roraima. É experimental: ajuda a decidir, não é previsão exata.')
    expect(linhas[1]).toBe('A 15 km de Tezão (Bonfim)')
    expect(linhas[2]).toBe('Evento 7215602, ativo · 14,6 km² em 8 dias · última detecção há 12 h')
    expect(linhas[3]).toBe('Simulação feita em 26/11/2026, às 21h30 (hora de Boa Vista).')
  })

  it('diz primeiro o que o fogo pode alcançar e quando, antes de quanto ele cresce', () => {
    expect(texto.indexOf('O que o fogo pode alcançar primeiro:')).toBeGreaterThan(0)
    expect(texto.indexOf('O que o fogo pode alcançar primeiro:')).toBeLessThan(texto.indexOf('Quanto o fogo pode crescer'))
  })

  it('dá a chegada como janela, com a hora do relógio de Boa Vista e o dia', () => {
    expect(texto).toContain('1. Muriru (Terra indígena): pode chegar entre 06h40 e 08h30 de 27/11\n')
    expect(texto).toContain('2. Vila Nova (Localidade): pode chegar a partir de 09h10 de 27/11, só nos cenários adversos\n')
  })

  it('explica os dois cenários onde aparecem primeiro e mantém a incerteza das chegadas', () => {
    expect(texto).toContain('A hora mais cedo é a dos cenários adversos (vento diferente do previsto, ar mais seco ou fogo mais rápido).')
    expect(texto).toContain('A mais tarde é a do cenário de referência (a previsão do tempo como está).')
    expect(texto).toContain('O fogo pode chegar antes.')
    expect(texto).toContain('Depois de 00h30 de 27/11, que são 3 horas de simulação, as chegadas são alcance possível, não projeção.')
    // explicados na lista, os cenários não são explicados de novo
    expect(texto).not.toContain(O_QUE_SAO_OS_CENARIOS)
  })

  it('só a faixa de 3 horas é projeção: 6 e 12 horas saem como alcance possível, com o hectare explicado', () => {
    expect(texto).toContain('Quanto o fogo pode crescer no cenário de referência (1 ha, ou hectare, é um quadrado de 100 m de lado):')
    expect(texto).toContain('Em 3 horas, mais 342 ha (projeção).')
    expect(texto).toContain('Em 6 horas, mais 911 ha, e em 12 horas, mais 2.025 ha (alcance possível, não projeção).')
    expect(texto).toContain('Nos cenários adversos, mais 5.157 ha em 12 horas.')
  })

  it('diz os moradores da área, o tempo na hora da simulação e fecha com o aviso de segurança', () => {
    expect(texto).toContain('Moradores na área que o fogo pode alcançar em 12 horas: 120 no cenário de referência; até 900 nos cenários adversos. São moradores contados no Censo 2022 (IBGE), não pessoas atingidas.')
    expect(texto).toContain('Tempo na hora da simulação: vento de 11 km/h vindo do leste, 33 °C, umidade do ar de 51%.')
    expect(texto.trim().split('\n').at(-1)).toBe('Não use para posicionar equipe nem rota de fuga: o vento pode virar, e o fogo pode passar dos cenários adversos. Direção, área e horários de chegada não foram validados para uso operacional: leia como alcance possível.')
  })

  it('a tela descreve e não manda: nenhuma instrução de evacuação no texto', () => {
    expect(texto).not.toMatch(/evacu|saia d|deixe a área|fuja/i)
  })

  it('sem nada no caminho, diz isso; com muitos itens, mostra os cinco primeiros e conta o resto', () => {
    expect(textoDoAviso({ ...base, itens: [] })).toContain('Nada mapeado no caminho do fogo em 12 horas. Isso não quer dizer que a área esteja segura.')
    const muitos = Array.from({ length: 8 }, (_, i) => ({ nome: `Lugar ${i + 1}`, tipo: 'Localidade', minutos: 60 * (i + 1) }))
    const longo = textoDoAviso({ ...base, itens: muitos })
    expect(longo).toContain('5. Lugar 5 (Localidade)')
    expect(longo).not.toContain('6. Lugar 6')
    expect(longo).toContain('e mais 3.')
  })

  it('quando o cenário de referência não avança, diz isso, dá os cenários adversos e explica os termos ali', () => {
    const parado = textoDoAviso({ ...base, areas: null, itens: [] })
    // a frase diz de que cenário fala: lida sozinha, não pode parecer que o fogo está parado
    expect(parado).toContain('Quanto o fogo pode crescer (1 ha, ou hectare, é um quadrado de 100 m de lado):\nNo cenário de referência, o fogo não avança a partir deste ponto.')
    expect(parado).not.toMatch(/^O fogo não avança/m)
    expect(parado).toContain('Nos cenários adversos, mais 5.157 ha em 12 horas.')
    expect(parado).toContain(O_QUE_SAO_OS_CENARIOS)
    expect(O_QUE_SAO_OS_CENARIOS).toBe('O cenário de referência usa a previsão do tempo como está. Os cenários adversos supõem vento diferente do previsto, ar mais seco ou fogo mais rápido.')
    expect(parado).not.toContain('(projeção)')
  })

  it('quando só os cenários adversos alcançam algo, não fala em hora mais tarde do cenário de referência', () => {
    const soAdversos = textoDoAviso({ ...base, areas: null, itens: [{ nome: 'Vila Nova', tipo: 'Localidade', minutos: 700, minutosLivre: 700, soNoPiorCaso: true }] })
    expect(soAdversos).toContain('1. Vila Nova (Localidade): pode chegar a partir de 09h10 de 27/11, só nos cenários adversos\n')
    expect(soAdversos).not.toContain('A mais tarde é a do cenário de referência')
    // os dois termos são explicados junto da lista, uma vez só
    expect(soAdversos.split(O_QUE_SAO_OS_CENARIOS)).toHaveLength(2)
    expect(soAdversos.indexOf(O_QUE_SAO_OS_CENARIOS)).toBeLessThan(soAdversos.indexOf('Quanto o fogo pode crescer'))
    expect(soAdversos).toContain('O fogo pode chegar antes.')
    expect(soAdversos).toContain('Depois de 00h30 de 27/11, que são 3 horas de simulação, as chegadas são alcance possível, não projeção.')
  })

  it('leva o alerta de frente antiga para a mensagem, logo abaixo do detalhe', () => {
    const alerta = 'Sem frente de fogo nas últimas 24 horas: este fogo pode já estar apagado.'
    const linhas = textoDoAviso({ ...base, alerta }).split('\n')
    expect(linhas[3]).toBe(`ATENÇÃO: ${alerta}`)
    expect(textoDoAviso(base)).not.toContain('ATENÇÃO')
  })

  it('sem previsão do tempo nem população, as linhas correspondentes não aparecem nem sobra linha em branco dobrada', () => {
    const curto = textoDoAviso({ ...base, clima: null, pessoas: null })
    expect(curto).not.toContain('vento de')
    expect(curto).not.toContain('Moradores')
    expect(curto).not.toContain('\n\n\n')
  })
})

describe('chegada no aviso', () => {
  it('janela no mesmo dia da simulação: sem o dia', () => {
    expect(chegadaNoAviso({ minutos: 120, minutosLivre: 60 }, INICIO)).toBe('pode chegar entre 22h30 e 23h30')
  })

  it('janela que atravessa a meia-noite: o dia vai na hora mais tarde', () => {
    expect(chegadaNoAviso({ minutos: 240, minutosLivre: 60 }, INICIO)).toBe('pode chegar entre 22h30 e 01h30 de 27/11')
  })

  it('as duas horas iguais: uma hora só, dita como possibilidade', () => {
    expect(chegadaNoAviso({ minutos: 60, minutosLivre: 62 }, INICIO)).toBe('pode chegar por volta de 22h30')
  })

  it('o que já está na área do fogo não leva hora', () => {
    expect(chegadaNoAviso({ minutos: 0 }, INICIO)).toBe('já está na área do fogo')
  })

  it('só os cenários adversos alcançam: diz a partir de quando e que é só neles', () => {
    expect(chegadaNoAviso({ minutos: 700, minutosLivre: 700, soNoPiorCaso: true }, INICIO)).toBe('pode chegar a partir de 09h10 de 27/11, só nos cenários adversos')
  })
})
