import { describe, expect, it } from 'vitest'
import { htmlAgora, htmlAgregada, htmlFonte, htmlListaDeEventos, frasesDeLeitura, htmlMedidas, htmlTitulo, intervaloMedianoEmHoras, marcasDoEvento, rotuloDoDia, rotuloDoInstante } from './ficha_passado.js'

// 16/02/2026, 01h22 em Boa Vista (UTC-4)
const inicio = Date.UTC(2026, 1, 16, 5, 22)
const MIN_ATE_MEIA_NOITE = 22 * 60 + 38 // a meia-noite de Boa Vista chega às 04h UTC de 17/02

describe('rotuloDoDia', () => {
  it('é o dia em Boa Vista, e não o do UTC', () => {
    expect(rotuloDoDia(inicio, 0)).toBe('16/02')
    expect(rotuloDoDia(inicio, MIN_ATE_MEIA_NOITE)).toBe('17/02')
    // 02h UTC de 17/02 ainda é 22h de 16/02 em Boa Vista
    expect(rotuloDoDia(Date.UTC(2026, 1, 17, 2), 0)).toBe('16/02')
  })
})

describe('rotuloDoInstante', () => {
  it('conta os dias do incêndio a partir do primeiro', () => {
    expect(rotuloDoInstante(inicio, 0)).toBe('dia 1 · 16/02')
    expect(rotuloDoInstante(inicio, MIN_ATE_MEIA_NOITE - 1)).toBe('dia 1 · 16/02')
    expect(rotuloDoInstante(inicio, MIN_ATE_MEIA_NOITE)).toBe('dia 2 · 17/02')
    expect(rotuloDoInstante(inicio, MIN_ATE_MEIA_NOITE + 2 * 1440)).toBe('dia 4 · 19/02')
  })
})

describe('marcasDoEvento', () => {
  it('marca o começo, cada meia-noite de Boa Vista e o fim', () => {
    const fim = MIN_ATE_MEIA_NOITE + 1440 + 300
    expect(marcasDoEvento(fim, inicio)).toEqual([0, MIN_ATE_MEIA_NOITE, MIN_ATE_MEIA_NOITE + 1440, fim])
  })

  it('não marca a meia-noite que cai colada no começo ou no fim', () => {
    // a meia-noite chega a 22 h 38 do começo; o fim, 40 min depois dela
    const fim = MIN_ATE_MEIA_NOITE + 40
    expect(marcasDoEvento(fim, inicio)).toEqual([0, fim])
  })

  it('num incêndio curto, só começo e fim', () => {
    expect(marcasDoEvento(300, inicio)).toEqual([0, 300])
  })

  it('as marcas ficam bem espaçadas, sem uma colada na outra', () => {
    const horizonte = 8679 // 6 dias, como o evento 6484309
    const marcas = marcasDoEvento(horizonte, inicio, 4)
    expect(marcas).toHaveLength(4)
    for (let i = 1; i < marcas.length; i++) expect(marcas[i] - marcas[i - 1]).toBeGreaterThan(horizonte * 0.2)
  })

  it('em tela estreita, o máximo de marcas é menor', () => {
    const marcas = marcasDoEvento(10 * 1440, inicio, 5)
    expect(marcas.length).toBeLessThanOrEqual(5)
    expect(marcas.at(0)).toBe(0)
    expect(marcas.at(-1)).toBe(10 * 1440)
  })

  it('num incêndio longo, no máximo 8 marcas', () => {
    expect(marcasDoEvento(40 * 1440, inicio).length).toBeLessThanOrEqual(8)
    expect(marcasDoEvento(40 * 1440, inicio).at(0)).toBe(0)
    expect(marcasDoEvento(40 * 1440, inicio).at(-1)).toBe(40 * 1440)
  })
})

describe('htmlTitulo', () => {
  it('mostra o evento, o período e as passagens', () => {
    const html = htmlTitulo({ id: 6484309, inicio, fim: inicio + 6 * 86400000, observacoes: 23 })
    expect(html).toContain('Evento 6484309')
    expect(html).toContain('16/02/2026')
    expect(html).toContain('22/02/2026')
    expect(html).toContain('23 passagens')
    expect(html).not.toContain('guardados')
  })

  it('com dados guardados no site, diz o dia logo abaixo do evento', () => {
    const html = htmlTitulo({ id: 6484309, inicio, fim: inicio + 6 * 86400000, observacoes: 23, guardadoEm: '2026-11-23' })
    expect(html).toContain('dados guardados em 23/11')
  })
})

describe('htmlFonte', () => {
  it('com dados guardados, diz o dia deles; sem, não diz nada', () => {
    expect(htmlFonte('Área de influência (Censipam)', null, '2026-11-23')).toMatch(/guardados em 23\/11/)
    expect(htmlFonte('Área de influência (Censipam)')).not.toMatch(/guardados/)
  })

  it('diz de onde vem a forma do fogo e avisa que a área de influência não é a área queimada', () => {
    const html = htmlFonte('Área de influência (Censipam)')
    expect(html).toContain('Área de influência (Censipam)')
    expect(html).toContain('não é a área queimada')
  })

  it('com cicatriz de imagem, diz as datas das cenas', () => {
    const html = htmlFonte('Cicatriz de satélite (Sentinel-2)', { antes: '2026-02-03', depois: '2026-02-28' })
    expect(html).toContain('03/02')
    expect(html).toContain('28/02')
    expect(html).toContain('Sentinel-2')
  })

  it('com cicatriz de imagem não repete o aviso', () => {
    const html = htmlFonte('Cicatriz de satélite (Sentinel-2)')
    expect(html).toContain('Cicatriz de satélite (Sentinel-2)')
    expect(html).not.toContain('não é a área queimada')
  })
})

describe('htmlMedidas', () => {
  const leituras = {
    tipico: {
      rotulo: 'Fogo típico',
      medidas: { erroDeHoraMedianaHoras: 3.59, acertoDaOrdem: 0.77, razaoDeVelocidade: 0.57, alcance: 0.24, observacoes: 23 },
    },
    livre: {
      rotulo: 'Fogo livre',
      medidas: { erroDeHoraMedianaHoras: 6.54, acertoDaOrdem: 0.69, razaoDeVelocidade: 1, alcance: 0.34, observacoes: 23 },
    },
  }

  it('põe o fogo típico e o fogo livre lado a lado, em português', () => {
    const html = htmlMedidas(leituras)
    for (const texto of ['Fogo típico', 'Fogo livre', '3,6 h', '6,5 h', '0,77', '0,69', '0,57×', '1,00×', '24%', '34%', '23 passagens']) {
      expect(html).toContain(texto)
    }
  })

  it('explica o que são a ordem de chegada e a área coberta a tempo', () => {
    const html = htmlMedidas(leituras)
    expect(html).toContain('Ordem de chegada: 1 quando')
    expect(html).toContain('coberta a tempo: a parte da área')
  })

  it('com uma leitura só, mostra uma coluna e não fala em fogo típico nem em fogo livre', () => {
    const unica = { rotulo: 'Referência', medidas: leituras.tipico.medidas }
    const html = htmlMedidas({ tipico: unica, livre: unica, igual: true })
    expect(html.match(/<td>/g)).toHaveLength(4)
    expect(html).toContain('Referência')
    expect(html).toContain('3,6 h')
    expect(html).not.toMatch(/Fogo típico|Fogo livre/)
  })

  it('não promete que o fogo real fica entre as duas leituras', () => {
    expect(htmlMedidas(leituras)).not.toMatch(/costuma ficar entre/)
  })

  it('o que falta aparece como traço, nunca como NaN ou null', () => {
    const vazia = { rotulo: 'Fogo típico', medidas: { erroDeHoraMedianaHoras: null, acertoDaOrdem: null, razaoDeVelocidade: null, alcance: null, observacoes: 0 } }
    const html = htmlMedidas({ tipico: vazia, livre: { ...vazia, rotulo: 'Fogo livre' } })
    expect(html).toContain('–')
    expect(html).not.toMatch(/NaN|null|undefined/)
  })
})

describe('htmlAgora', () => {
  it('diz o vento e a umidade da hora', () => {
    const html = htmlAgora({ ventoKmh: 18.4, ventoDe: 90, umidadeRelativa: 42, temperatura: 31 })
    expect(html).toContain('18 km/h')
    expect(html).toContain('leste')
    expect(html).toContain('42%')
  })

  it('sem clima, texto vazio', () => {
    expect(htmlAgora(undefined)).toBe('')
  })
})

describe('htmlListaDeEventos', () => {
  const evento = (id, areaHa) => ({ id, inicio, fim: inicio + 6 * 86400000, observacoes: 36, areaHa, lon: -60.2, lat: 2.7 })

  it('cada evento é um botão com o número, a área e as passagens', () => {
    const html = htmlListaDeEventos([evento(6486251, 2579)])
    expect(html).toContain('data-id="6486251"')
    expect(html).toContain('Evento 6486251')
    expect(html).toContain('2.579 ha')
    expect(html).toContain('36 passagens')
    expect(html).toContain('16/02/2026 a 22/02/2026')
  })

  it('com o lugar, a área e o lugar vão no título e o número do evento desce para a segunda linha', () => {
    const html = htmlListaDeEventos([{ ...evento(6497033, 5320), lugar: 'A 12 km de Vila <Nova> (Bonfim)' }])
    expect(html).toContain('<b>5.320 ha · A 12 km de Vila &lt;Nova&gt; (Bonfim)</b>')
    expect(html).toContain('Evento 6497033 · 36 passagens · 16/02/2026 a 22/02/2026')
    expect(html).toContain('data-id="6497033"')
  })

  it('mostra os maiores e conta os que ficaram de fora', () => {
    const muitos = Array.from({ length: 15 }, (_, i) => evento(100 + i, 1000 - i))
    const html = htmlListaDeEventos(muitos, 12)
    expect(html.match(/<button/g)).toHaveLength(12)
    expect(html).toContain('mais 3 eventos menores')
    expect(htmlListaDeEventos(muitos.slice(0, 13), 12)).toContain('mais 1 evento menor')
  })

  it('dia sem eventos: avisa, sem botão', () => {
    const html = htmlListaDeEventos([])
    expect(html).toContain('Nenhum evento')
    expect(html).not.toContain('<button')
  })
})

describe('htmlAgregada', () => {
  const agregada = {
    sorteados: 300,
    semente: 20261122,
    medidas: { tipico: { razaoDeVelocidade: { mediana: 0.32 } }, livre: { razaoDeVelocidade: { mediana: 0.51 } } },
    entreAsDuas: { n: 297, eventos: 33, fracao: 33 / 297 },
  }

  it('conta o que a amostra mostra, sem enfeitar', () => {
    const html = htmlAgregada(agregada)
    expect(html).toContain('300 eventos sorteados')
    expect(html).toContain('0,32×')
    expect(html).toContain('0,51×')
    expect(html).toContain('11%')
    expect(html).toContain('área nova simulada ÷ observada')
    expect(html).not.toMatch(/devagar|lento/)
  })

  it('se as duas medianas são a mesma (uma leitura só), não fala de típico, livre nem de "entre os dois"', () => {
    const igual = { ...agregada, medidas: { tipico: { razaoDeVelocidade: { mediana: 0.4 } }, livre: { razaoDeVelocidade: { mediana: 0.4 } } } }
    const html = htmlAgregada(igual)
    expect(html).toContain('0,40×')
    expect(html).not.toMatch(/fogo típico|fogo livre|entre os dois/)
  })

  it('sem o arquivo da amostra, não escreve nada', () => {
    expect(htmlAgregada(null)).toBe('')
    expect(htmlAgregada({})).toBe('')
  })
})

describe('leitura das medidas que assustam', () => {
  const H = 3600000
  it('o intervalo mediano entre passagens, em horas', () => {
    expect(intervaloMedianoEmHoras([0, 2 * H, 6 * H, 30 * H])).toBe(4)
    expect(intervaloMedianoEmHoras([0, 3 * H, 9 * H])).toBe(4.5)
    expect(intervaloMedianoEmHoras([0])).toBeNull()
  })

  it('erro de hora grande vem com o intervalo entre as passagens (o caso do 7012682: 101,4 h)', () => {
    const f = frasesDeLeitura({ erroDeHoraMedianaHoras: 101.4, razaoDeVelocidade: 1 }, 28)
    expect(f).toHaveLength(1)
    expect(f[0]).toContain('101,4 h')
    expect(f[0]).toContain('28,0 h em mediana')
    expect(f[0]).toContain('3,6 intervalos')
    expect(f[0]).toContain('muito antes ou muito depois')
    expect(f[0]).not.toContain('mais distantes')
  })

  it('razão alta (8,05× no 4273479) diz o que é, sem dizer que é velocidade', () => {
    const f = frasesDeLeitura({ erroDeHoraMedianaHoras: 2, razaoDeVelocidade: 8.05 }, 6)
    expect(f).toHaveLength(1)
    expect(f[0]).toContain('8,05×')
    expect(f[0]).toContain('não é a velocidade da cabeça')
  })

  it('medida comum não ganha frase', () => {
    expect(frasesDeLeitura({ erroDeHoraMedianaHoras: 3.6, razaoDeVelocidade: 0.57 }, 6)).toEqual([])
    expect(frasesDeLeitura({ erroDeHoraMedianaHoras: null, razaoDeVelocidade: null }, null)).toEqual([])
  })

  it('o número continua na tabela e a frase aparece junto', () => {
    const medidas = { erroDeHoraMedianaHoras: 101.4, acertoDaOrdem: 0.4, razaoDeVelocidade: 8.05, alcance: 0.3, observacoes: 51 }
    const html = htmlMedidas({ tipico: { rotulo: 'Referência', medidas }, livre: { rotulo: 'Referência', medidas }, igual: true }, { intervaloH: 28 })
    expect(html).toContain('<td>101,4 h</td>')
    expect(html.match(/class="nota leitura"/g)).toHaveLength(2)
  })
})
