import { describe, expect, it } from 'vitest'
import { CLASSE } from '../motor/parametros.js'
import { avisoDaClasse, duracao, escapar, fogoPresoNaOrigem, fundirCenarios, horaDoRelogio, htmlCaminho, htmlDestaque, htmlFaixas, htmlNotasDasFaixas, htmlPopulacao, maisCedo, primeiroNoCaminho, textoDaCabeca, textoDaChegada } from './ficha.js'

// 22/11/2026 14h00 em Boa Vista (UTC-4)
const INICIO = Date.parse('2026-11-22T18:00:00Z')

describe('tempo na ficha', () => {
  it('duração arredondada a 10 minutos', () => {
    expect(duracao(0)).toBe('agora')
    expect(duracao(3)).toBe('10 min')
    expect(duracao(44)).toBe('40 min')
    expect(duracao(60)).toBe('1 h')
    expect(duracao(221)).toBe('3 h 40')
  })

  it('hora do relógio de Boa Vista', () => {
    expect(horaDoRelogio(INICIO)).toBe('14h00')
    expect(horaDoRelogio(INICIO, 220)).toBe('17h40')
    expect(horaDoRelogio(INICIO, 720)).toBe('02h00')
  })
})

describe('destaque', () => {
  const itens = [
    { nome: 'Fazenda já queimando', tipo: 'Localidade', minutos: 0 },
    { nome: 'Escola <Teste>', tipo: 'Escola', minutos: 220 },
    { nome: 'Vila só no pior', tipo: 'Localidade', minutos: 100, soNoPiorCaso: true },
  ]

  it('o primeiro no caminho é o primeiro que o cenário de referência alcança depois de agora', () => {
    expect(primeiroNoCaminho(itens).nome).toBe('Escola <Teste>')
    expect(primeiroNoCaminho([itens[2]])).toBeNull()
  })

  it('mostra nome escapado, duração e hora, quando nada já está na área', () => {
    const html = htmlDestaque({ itens: itens.slice(1, 2), inicio: INICIO, areaHa12: 700 })
    expect(html).toContain('Escola &lt;Teste&gt;')
    expect(html).toContain('3 h 40')
    expect(html).toContain('às 17h40')
  })

  it('sem nada no caminho, mostra a área; sem propagação, o motivo e os cenários adversos', () => {
    expect(htmlDestaque({ itens: [], inicio: INICIO, areaHa12: 775 })).toContain('+775')
    const parado = htmlDestaque({ itens: [], semPropagacao: 'A mata está úmida demais.', piorCasoHa: 7731 })
    expect(parado).toContain('A mata está úmida demais.')
    expect(parado).toContain('7.731 ha')
    // os cenários adversos supõem uma mata mais seca que a estimada, e a frase diz isso
    expect(parado).toContain('mata mais seca')
  })

  it('o que já está na área do fogo vem primeiro, antes do que chega depois', () => {
    const lista = [
      { nome: 'Escola Estadual A', tipo: 'Escola', minutos: 0 },
      { nome: 'Vicinal B', tipo: 'Rodovia', minutos: 40 },
    ]
    const html = htmlDestaque({ itens: lista, inicio: INICIO, areaHa12: 100 })
    expect(html).toContain('Já na área do fogo')
    expect(html).toContain('Escola Estadual A')
    expect(html).not.toContain('Vicinal B')
  })

  it('sem nada no cenário de referência, mostra o primeiro dos cenários adversos com a janela aberta para cima', () => {
    const lista = [{ nome: 'Terra Indígena X', tipo: 'Terra indígena', minutos: 200, minutosLivre: 200, soNoPiorCaso: true }]
    const html = htmlDestaque({ itens: lista, inicio: INICIO, areaHa12: 100 })
    expect(html).toContain('Terra Indígena X')
    expect(html).toContain('pode chegar a partir de 3 h 20')
    expect(html).toContain('só nos cenários adversos')
    expect(html).toContain('no cenário de referência, o fogo não chega em 12 h')
    expect(html).not.toContain('Nada mapeado')
  })

  it('o destaque é o item de chegada mais cedo, mesmo que só o fogo livre o alcance primeiro', () => {
    const lista = [
      { nome: 'Escola Tardia', tipo: 'Escola', minutos: 300, minutosLivre: 300 },
      { nome: 'Vila Cedo', tipo: 'Localidade', minutos: 400, minutosLivre: 120 },
    ]
    const html = htmlDestaque({ itens: lista, inicio: INICIO, areaHa12: 100 })
    expect(html).toContain('Vila Cedo')
    expect(html).toContain('pode chegar entre 2 h')
    expect(html).toContain('6 h 40')
    expect(html).not.toContain('Escola Tardia')
  })
})

describe('chegada como janela', () => {
  const item = (minutos, minutosLivre, extra = {}) => ({ nome: 'X', tipo: 'Escola', minutos, minutosLivre, ...extra })

  it('dá a hora mais cedo primeiro, com os cenários adversos e o de referência', () => {
    const t = textoDaChegada(item(300, 120), INICIO)
    expect(t).toBe('pode chegar entre 2 h (nos cenários adversos) e 5 h (no cenário de referência)')
    expect(t.indexOf('2 h')).toBeLessThan(t.indexOf('5 h'))
  })

  it('na lista abreviada, a legenda vem uma vez no topo', () => {
    expect(textoDaChegada(item(300, 120), INICIO, { curto: true })).toBe('pode chegar entre 2 h (adversos) e 5 h (referência)')
  })

  it('se as duas horas coincidem, mostra uma só, com o relógio', () => {
    expect(textoDaChegada(item(300, 300), INICIO)).toBe('em 5 h, às 19h00')
    expect(textoDaChegada(item(300, 303), INICIO)).toBe('em 5 h, às 19h00')
  })

  it('se o de referência não alcança em 12 h, diz a partir de quando, nos cenários adversos', () => {
    const t = textoDaChegada(item(120, 120, { soNoPiorCaso: true }), INICIO)
    expect(t).toBe('pode chegar a partir de 2 h, só nos cenários adversos; no cenário de referência, o fogo não chega em 12 h')
    expect(textoDaChegada(item(120, 120, { soNoPiorCaso: true }), INICIO, { curto: true })).toBe('pode chegar a partir de 2 h (adversos); não chega na referência em 12 h')
  })

  it('o que já está na área do fogo continua assim', () => {
    expect(textoDaChegada(item(0, 0), INICIO)).toBe('já na área do fogo')
  })

  it('a hora mais cedo é a menor entre os dois cenários', () => {
    expect(maisCedo(item(300, 120))).toBe(120)
    expect(maisCedo(item(0, 0))).toBe(0)
    expect(maisCedo(item(120, 120, { soNoPiorCaso: true }))).toBe(120)
  })
})

describe('fundirCenarios', () => {
  const dado = (nome, minutos, tipo = 'Escola') => ({ nome, tipo, minutos })

  it('junta o de referência e o fogo livre, e ordena pela chegada mais cedo, sem deixar o que só o fogo livre alcança no fim', () => {
    const provavel = [dado('A', 300), dado('B', 500)]
    const livre = [dado('A', 120), dado('B', 480), dado('C', 90)] // C só o fogo livre alcança
    const itens = fundirCenarios(provavel, livre)
    expect(itens.map((i) => i.nome)).toEqual(['C', 'A', 'B'])
    const a = itens.find((i) => i.nome === 'A')
    expect(a).toMatchObject({ minutos: 300, minutosLivre: 120 })
    expect(a.soNoPiorCaso).toBeUndefined()
    const c = itens.find((i) => i.nome === 'C')
    expect(c).toMatchObject({ minutos: 90, minutosLivre: 90, soNoPiorCaso: true })
  })

  it('o que já está na área vem antes de todos', () => {
    const itens = fundirCenarios([dado('Já', 0), dado('Cedo', 60)], [dado('Já', 0), dado('Cedo', 30), dado('Pior', 10)])
    expect(itens.map((i) => i.nome)).toEqual(['Já', 'Pior', 'Cedo'])
  })

  it('o mesmo nome em tipos diferentes não se confunde', () => {
    const itens = fundirCenarios([dado('Santa Rosa', 100, 'Localidade')], [dado('Santa Rosa', 50, 'Escola'), dado('Santa Rosa', 80, 'Localidade')])
    expect(itens).toHaveLength(2)
    expect(itens.find((i) => i.tipo === 'Escola').soNoPiorCaso).toBe(true)
    expect(itens.find((i) => i.tipo === 'Localidade').minutosLivre).toBe(80)
  })
})

describe('lista com janela e pessoas em dupla', () => {
  it('a lista mostra a janela abreviada e a legenda uma vez', () => {
    const html = htmlCaminho({ itens: [{ nome: 'Vila', tipo: 'Localidade', minutos: 300, minutosLivre: 120 }], vegetacao: { lavradoHa: 0, florestaHa: 0 }, pessoas: null }, INICIO)
    expect(html).toContain('pode chegar entre 2 h (adversos) e 5 h (referência)')
    expect(html.match(/adversos: cenários adversos/g)).toHaveLength(1)
  })

  it('o item que só o fogo livre alcança aparece pela hora dele, não como nota no fim', () => {
    const html = htmlCaminho(
      {
        itens: [
          { nome: 'Pior', tipo: 'Escola', minutos: 60, minutosLivre: 60, soNoPiorCaso: true },
          { nome: 'Tipico', tipo: 'Escola', minutos: 120, minutosLivre: 100 },
        ],
        vegetacao: { lavradoHa: 0, florestaHa: 0 },
        pessoas: null,
      },
      INICIO,
    )
    expect(html).toContain('pode chegar a partir de 1 h (adversos); não chega na referência em 12 h')
  })

  it('pessoas: cenário de referência e cenários adversos, sem zeros repetidos', () => {
    const html = htmlPopulacao({ provavel: [0, 0, 120], piorCaso: 900 })
    expect(html).toContain('120')
    expect(html).toContain('cenário de referência')
    expect(html).toContain('Nos cenários adversos')
    expect(html).toContain('900')
    expect(html).not.toMatch(/0 em 3 h|0 em 6 h/)
  })

  it('pessoas: se só o total de 12 h existe, não repete o número entre parênteses', () => {
    const html = htmlPopulacao({ provavel: [0, 0, 60], piorCaso: 120 })
    expect(html).not.toContain('(60 em 12 h)')
    expect(html).toContain('Nos cenários adversos, até 120')
  })

  it('pessoas: com mais de uma faixa, mostra onde o número muda', () => {
    expect(htmlPopulacao({ provavel: [10, 10, 60], piorCaso: 60 })).toContain('(10 em 3 h, 60 em 12 h)')
  })

  it('pessoas: nenhuma nos dois cenários', () => {
    expect(htmlPopulacao({ provavel: [0, 0, 0], piorCaso: 0 })).toContain('Nenhuma pessoa')
  })
})

describe('faixas e caminho', () => {
  it('três faixas e os cenários adversos', () => {
    const html = htmlFaixas([49, 198, 775], 4483)
    expect(html.match(/<li/g)).toHaveLength(4)
    expect(html).toContain('+4.483')
  })

  it('a lista leva a hora de chegada para acender na reprodução', () => {
    const html = htmlCaminho(
      { itens: [{ nome: 'Escola', tipo: 'Escola', minutos: 90 }], vegetacao: { lavradoHa: 0, florestaHa: 0 }, pessoas: null },
      INICIO,
    )
    expect(html).toContain('data-minutos="90"')
    expect(html).toContain('às 15h30')
  })

  it('escapa nomes', () => {
    expect(escapar('<b>"x"</b>')).toBe('&lt;b&gt;&quot;x&quot;&lt;/b&gt;')
  })
})

describe('depois de 3 h é alcance possível, não previsão', () => {
  const impacto = (minutos) => ({ itens: [{ nome: 'Vila', tipo: 'Localidade', minutos }], vegetacao: { lavradoHa: 0, florestaHa: 0 }, pessoas: null })

  it('marca as faixas de 6 e 12 h, não a de 3 h, e diz quanto o teste exagerou', () => {
    const html = htmlFaixas([49, 198, 775], 4483, { razaoLonga: 6.651 })
    expect(html.match(/class="alcance"/g)).toHaveLength(2)
    expect(html.slice(0, html.indexOf('em 6 h'))).not.toContain('class="alcance"')
    expect(html).toContain('alcance possível')
    expect(html).toContain('6,7 vezes')
  })

  it('sem as notas, fica só a tabela, com a marca na linha; as notas saem à parte, iguais', () => {
    const opcoes = { razaoLonga: 6.651, mataPct: 0.91 }
    const tabela = htmlFaixas([49, 198, 775], 4483, { ...opcoes, notas: false })
    expect(tabela.match(/class="alcance"/g)).toHaveLength(2)
    expect(tabela).not.toContain('<p')
    const notas = htmlNotasDasFaixas(4483, opcoes)
    expect(notas).toContain('6,7 vezes')
    expect(notas).toContain('91% dessa área é mata queimando')
    expect(htmlFaixas([49, 198, 775], 4483, opcoes)).toBe(tabela + notas)
  })

  it('sem exagero medido, ou só com os cenários adversos, não marca nada', () => {
    const semMarca = [
      htmlFaixas([49, 198, 775], 4483),
      htmlFaixas([49, 198, 775], 4483, { razaoLonga: 1.2 }),
      htmlFaixas([], 4483, { soPiorCaso: true, razaoLonga: 6.651 }),
    ]
    for (const html of semMarca) expect(html).not.toContain('alcance')
  })

  it('na lista do caminho, avisa quando alguma chegada passa de 3 h', () => {
    expect(htmlCaminho(impacto(300), INICIO, { razaoLonga: 6.651 })).toContain('Chegadas depois de 3 h')
    expect(htmlCaminho(impacto(120), INICIO, { razaoLonga: 6.651 })).not.toContain('Chegadas depois de 3 h')
    expect(htmlCaminho(impacto(300), INICIO)).not.toContain('Chegadas depois de 3 h')
  })
})

describe('cenário de referência e cenários adversos contando a mesma história', () => {
  it('o de referência preso perto da origem: abaixo de 5% dos cenários adversos em 12 h', () => {
    expect(fogoPresoNaOrigem(0, 8527)).toBe(true) // evento 7211817
    expect(fogoPresoNaOrigem(284, 7386)).toBe(true) // pasto cercado de mata
    expect(fogoPresoNaOrigem(775, 4483)).toBe(false)
    expect(fogoPresoNaOrigem(0, 0)).toBe(false) // sem cenários adversos, não há contraste
  })

  it('caso normal: diz onde o fogo começa e explica o que é a cabeça do fogo', () => {
    expect(textoDaCabeca({ classe: 'pasto ou lavoura', taxa: '11', preso: false })).toBe('O fogo começa em pasto ou lavoura. A cabeça do fogo, que é a parte que avança mais rápido, chega a 11 metros por minuto.')
  })

  it('preso, com dado de chuva: o fato, a incerteza e a orientação, nesta ordem (o 7211817)', () => {
    const t = textoDaCabeca({ classe: 'derrubada recente', taxa: '147', preso: true, mataPct: 0.92, piorCasoHa: 8527, diasSemChuva: 2 })
    const ordem = [
      'Choveu há 2 dias aqui; com a mata ainda úmida, o cenário de referência mantém o fogo em derrubada recente, onde a cabeça do fogo (a parte que avança mais rápido) chega a 147 metros por minuto.',
      'Se a mata estiver mais seca do que a chuva recente indica, o fogo entra nela:'.replace(':', ''),
      'Nos cenários adversos, +8.527 ha em 12 h, 92% em mata.',
      'Em ano de El Niño forte, olhe também os cenários adversos',
    ].map((trecho) => t.indexOf(trecho))
    expect(ordem.every((i) => i >= 0)).toBe(true)
    expect([...ordem].sort((x, y) => x - y)).toEqual(ordem)
  })

  it('preso, sem dado de chuva: diz que não há dado, em vez de afirmar que a mata está úmida', () => {
    const t = textoDaCabeca({ classe: 'pasto ou lavoura', taxa: '11', preso: true, mataPct: 0.7, piorCasoHa: 7181, diasSemChuva: null })
    expect(t).toContain('Sem dado de chuva recente, o cenário de referência mantém o fogo em pasto ou lavoura')
    expect(t).toContain('Se a mata estiver seca, o fogo entra nela.')
    expect(t).not.toContain('ainda úmida')
    expect(t).not.toContain('Choveu')
  })

  it('nunca diz que a mata não queima nem que o fogo fica preso, e não tranquiliza', () => {
    for (const diasSemChuva of [null, 0, 1, 2, 40]) {
      const t = textoDaCabeca({ classe: 'derrubada recente', taxa: '147', preso: true, mataPct: 0.9, piorCasoHa: 8000, diasSemChuva })
      expect(t).not.toMatch(/não queima|fica preso|preso|não se espalha|em segurança/i)
      expect(t).toContain('cenários adversos')
    }
  })

  it('preso sem mata nos cenários adversos, não fala da mata', () => {
    const t = textoDaCabeca({ classe: 'lavrado', taxa: '11', preso: true, mataPct: 0.1, piorCasoHa: 500, diasSemChuva: 3 })
    // diz o que se sabe, sem afirmar que não há combustível em volta: o bloqueio pode ser só na direção do vento
    expect(t).toContain('o fogo quase não avança a partir daqui')
    expect(t).toContain('Pode haver, na direção do vento, algo que não queima no mapa de vegetação')
    expect(t).toContain('para os lados e para trás o fogo anda muito devagar')
    expect(t).not.toContain('não há combustível')
    expect(t).toContain('Nos cenários adversos, +500 ha em 12 h')
    expect(t).not.toContain('mata')
  })

  it('os cenários adversos que são quase todo mata dizem isso logo abaixo dos números', () => {
    expect(htmlFaixas([0, 0, 0], 8527, { mataPct: 0.91 })).toContain('91% dessa área é mata queimando')
    expect(htmlFaixas([49, 198, 775], 4483, { mataPct: 0.2 })).not.toContain('mata queimando')
    expect(htmlFaixas([49, 198, 775], 4483)).not.toContain('mata queimando')
  })

  it('origem em mata que o de referência mantém parada, cenários adversos grandes: o título fala dos cenários adversos', () => {
    const html = htmlDestaque({
      itens: [],
      semPropagacao: 'Choveu há 2 dias aqui; com a mata ainda úmida, o cenário de referência mantém o fogo parado aqui.',
      soNoCenarioProvavel: true,
      seAMataEstiverSeca: 'Se a mata estiver mais seca do que a chuva recente indica, o fogo entra nela.',
      piorCasoHa: 7731,
    })
    expect(html).toContain('Nos cenários adversos, +7.731 ha em 12 h')
    expect(html).not.toContain('O modelo não projeta avanço aqui')
    expect(html).toContain('Choveu há 2 dias aqui')
    expect(html).toContain('Se a mata estiver mais seca')
    expect(html).toContain('Em ano de El Niño forte')
  })

  it('sem combustível de verdade (água, cidade), o título antigo fica', () => {
    expect(htmlDestaque({ itens: [], semPropagacao: 'Aqui não há combustível.' })).toContain('O modelo não projeta avanço aqui')
  })
})

describe('aviso da classe de origem', () => {
  it('na derrubada recente, diz que o modelo exagerou e em quantos casos foi medido', () => {
    const aviso = avisoDaClasse(CLASSE.DERRUBADA)
    expect(aviso).toContain('derrubada recente')
    expect(aviso).toContain('cerca de 4 vezes o observado')
    expect(aviso).toContain('só 8 casos')
  })

  it('nas outras classes não há aviso', () => {
    for (const classe of [CLASSE.LAVRADO, CLASSE.FLORESTA, CLASSE.PASTO, CLASSE.CAMPO_UMIDO, CLASSE.NAO_QUEIMA]) {
      expect(avisoDaClasse(classe)).toBe('')
    }
  })
})
