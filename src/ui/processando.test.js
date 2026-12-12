import { describe, expect, it } from 'vitest'
import {
  ATRASO_MS,
  MS_POR_CELULA,
  PASSOS,
  TETO_MS,
  celulasDaMarca,
  comecarPedido,
  criarControle,
  criarIndicador,
  dizerNoPedido,
  fraseDoClima,
  fraseDoTerreno,
  htmlDaMarca,
  oQueMostrar,
  terminarPedido,
} from './processando.js'

describe('pedidos do indicador', () => {
  it('não mostra nada sem pedido', () => {
    expect(oQueMostrar({}, 1000)).toEqual({ visivel: false, texto: '', proximaEmMs: null })
  })

  it('só mostra depois do atraso', () => {
    const pedidos = comecarPedido({}, 'projecao', { vez: 1, texto: PASSOS.clima, agora: 1000 })
    expect(oQueMostrar(pedidos, 1000)).toEqual({ visivel: false, texto: '', proximaEmMs: ATRASO_MS })
    expect(oQueMostrar(pedidos, 1000 + ATRASO_MS - 1).visivel).toBe(false)
    expect(oQueMostrar(pedidos, 1000 + ATRASO_MS)).toEqual({ visivel: true, texto: PASSOS.clima, proximaEmMs: TETO_MS - ATRASO_MS })
  })

  it('some sozinho quando o passo passa do teto', () => {
    const pedidos = comecarPedido({}, 'projecao', { vez: 1, texto: PASSOS.clima, agora: 0 })
    expect(oQueMostrar(pedidos, TETO_MS - 1).visivel).toBe(true)
    expect(oQueMostrar(pedidos, TETO_MS)).toEqual({ visivel: false, texto: '', proximaEmMs: null })
  })

  it('a frase nova recomeça a contagem do teto, sem esperar o atraso de novo', () => {
    let pedidos = comecarPedido({}, 'projecao', { vez: 1, texto: PASSOS.clima, agora: 0 })
    pedidos = dizerNoPedido(pedidos, 'projecao', { vez: 1, texto: PASSOS.terreno, agora: TETO_MS - 10 })
    expect(oQueMostrar(pedidos, TETO_MS + 5)).toMatchObject({ visivel: true, texto: PASSOS.terreno })
    expect(oQueMostrar(pedidos, 2 * TETO_MS - 10).visivel).toBe(false)
  })

  it('a frase trocada antes do atraso é a que aparece', () => {
    let pedidos = comecarPedido({}, 'projecao', { vez: 1, texto: PASSOS.clima, agora: 0 })
    pedidos = dizerNoPedido(pedidos, 'projecao', { vez: 1, texto: PASSOS.terreno, agora: 100 })
    expect(oQueMostrar(pedidos, 100).visivel).toBe(false)
    expect(oQueMostrar(pedidos, ATRASO_MS)).toMatchObject({ visivel: true, texto: PASSOS.terreno })
  })

  it('a simulação que perdeu a vez não muda nem apaga o indicador da nova', () => {
    let pedidos = comecarPedido({}, 'projecao', { vez: 1, texto: PASSOS.clima, agora: 0 })
    pedidos = comecarPedido(pedidos, 'projecao', { vez: 2, texto: PASSOS.clima, agora: 400 })
    const depois = terminarPedido(dizerNoPedido(pedidos, 'projecao', { vez: 1, texto: PASSOS.cenarios, agora: 500 }), 'projecao', 1)
    expect(depois).toBe(pedidos)
    expect(oQueMostrar(depois, 500)).toMatchObject({ visivel: true, texto: PASSOS.clima })
    expect(terminarPedido(depois, 'projecao', 2)).toEqual({})
  })

  it('quando outra simulação toma a frente, o indicador não some e volta', () => {
    let pedidos = comecarPedido({}, 'projecao', { vez: 1, texto: PASSOS.cenarios, agora: 0 })
    expect(oQueMostrar(pedidos, 400).visivel).toBe(true)
    pedidos = comecarPedido(pedidos, 'projecao', { vez: 2, texto: PASSOS.clima, agora: 400 })
    expect(oQueMostrar(pedidos, 400)).toMatchObject({ visivel: true, texto: PASSOS.clima })
    // o teto conta do começo da simulação nova
    expect(oQueMostrar(pedidos, 400 + TETO_MS - 1).visivel).toBe(true)
    expect(oQueMostrar(pedidos, 400 + TETO_MS).visivel).toBe(false)
  })

  it('um pedido vencido não dispensa o atraso do seguinte', () => {
    let pedidos = comecarPedido({}, 'projecao', { vez: 1, texto: PASSOS.clima, agora: 0 })
    pedidos = comecarPedido(pedidos, 'projecao', { vez: 2, texto: PASSOS.clima, agora: TETO_MS + 50 })
    expect(oQueMostrar(pedidos, TETO_MS + 50).visivel).toBe(false)
    expect(oQueMostrar(pedidos, TETO_MS + 50 + ATRASO_MS).visivel).toBe(true)
  })

  it('terminar sem dizer a vez fecha o pedido do dono, e só o dele', () => {
    let pedidos = comecarPedido({}, 'painel', { texto: PASSOS.painel, agora: 0 })
    pedidos = comecarPedido(pedidos, 'projecao', { vez: 7, texto: PASSOS.clima, agora: 0 })
    pedidos = terminarPedido(pedidos, 'projecao')
    expect(Object.keys(pedidos)).toEqual(['painel'])
    expect(terminarPedido(pedidos, 'passado')).toBe(pedidos)
  })

  it('com dois donos, vale a frase do pedido mais novo', () => {
    let pedidos = comecarPedido({}, 'painel', { texto: PASSOS.painel, agora: 0 })
    pedidos = comecarPedido(pedidos, 'projecao', { vez: 1, texto: PASSOS.clima, agora: 1000 })
    expect(oQueMostrar(pedidos, 1100)).toMatchObject({ visivel: true, texto: PASSOS.painel, proximaEmMs: ATRASO_MS - 100 })
    expect(oQueMostrar(pedidos, 1000 + ATRASO_MS).texto).toBe(PASSOS.clima)
    expect(oQueMostrar(terminarPedido(pedidos, 'projecao', 1), 1300).texto).toBe(PASSOS.painel)
  })
})

/** Relógio de mentira: o tempo só anda quando o teste manda. */
function relogioFalso() {
  let agora = 0
  let proximo = 1
  const marcados = new Map()
  return {
    agora: () => agora,
    agendar: (f, ms) => {
      marcados.set(proximo, { f, em: agora + ms })
      return proximo++
    },
    cancelar: (id) => marcados.delete(id),
    pendentes: () => marcados.size,
    avancar(ms) {
      const fim = agora + ms
      for (;;) {
        const vez = [...marcados].filter(([, m]) => m.em <= fim).sort((a, b) => a[1].em - b[1].em)[0]
        if (!vez) break
        marcados.delete(vez[0])
        agora = vez[1].em
        vez[1].f()
      }
      agora = fim
    },
  }
}

function controleDeTeste() {
  const relogio = relogioFalso()
  const desenhos = []
  const controle = criarControle({ desenhar: (estado) => desenhos.push(estado), agora: relogio.agora, agendar: relogio.agendar, cancelar: relogio.cancelar })
  return { relogio, desenhos, controle }
}

describe('controle do indicador', () => {
  it('um cálculo rápido não chega a aparecer nem deixa relógio marcado', () => {
    const { relogio, desenhos, controle } = controleDeTeste()
    controle.comecar('projecao', PASSOS.clima, 1)
    relogio.avancar(ATRASO_MS - 50)
    controle.terminar('projecao', 1)
    relogio.avancar(TETO_MS)
    expect(desenhos).toEqual([])
    expect(relogio.pendentes()).toBe(0)
  })

  it('aparece depois do atraso, acompanha os passos e some no fim', () => {
    const { relogio, desenhos, controle } = controleDeTeste()
    controle.comecar('projecao', PASSOS.clima, 1)
    relogio.avancar(ATRASO_MS)
    controle.dizer('projecao', PASSOS.terreno, 1)
    controle.dizer('projecao', PASSOS.cenarios, 1)
    relogio.avancar(2000)
    controle.terminar('projecao', 1)
    expect(desenhos).toEqual([
      { visivel: true, texto: PASSOS.clima },
      { visivel: true, texto: PASSOS.terreno },
      { visivel: true, texto: PASSOS.cenarios },
      { visivel: false, texto: '' },
    ])
    expect(relogio.pendentes()).toBe(0)
  })

  it('some sozinho no teto, mesmo que ninguém avise o fim', () => {
    const { relogio, desenhos, controle } = controleDeTeste()
    controle.comecar('passado', PASSOS.passado, 1)
    relogio.avancar(TETO_MS)
    expect(desenhos).toEqual([
      { visivel: true, texto: PASSOS.passado },
      { visivel: false, texto: '' },
    ])
    expect(relogio.pendentes()).toBe(0)
  })

  it('a simulação abandonada não esconde a que tomou a frente', () => {
    const { relogio, desenhos, controle } = controleDeTeste()
    controle.comecar('projecao', PASSOS.clima, 1)
    relogio.avancar(600)
    controle.comecar('projecao', PASSOS.clima, 2)
    controle.dizer('projecao', PASSOS.cenarios, 1) // a antiga ainda fala, mas já não tem a vez
    controle.terminar('projecao', 1)
    relogio.avancar(300)
    expect(desenhos).toEqual([{ visivel: true, texto: PASSOS.clima }])
    controle.terminar('projecao', 2)
    expect(desenhos.at(-1)).toEqual({ visivel: false, texto: '' })
  })

  it('o abandono sem simulação nova esconde na hora', () => {
    const { relogio, desenhos, controle } = controleDeTeste()
    controle.comecar('projecao', PASSOS.clima, 1)
    relogio.avancar(600)
    controle.terminar('projecao') // a pessoa voltou à lista: não há vez nova
    controle.terminar('projecao', 1) // a simulação abandonada termina depois, sem efeito
    expect(desenhos).toEqual([
      { visivel: true, texto: PASSOS.clima },
      { visivel: false, texto: '' },
    ])
  })
})

describe('indicador na tela', () => {
  /** Uma tela de mentira, só com o que o indicador usa do navegador. */
  function telaFalsa() {
    const frase = { textContent: '' }
    const cartao = { hidden: true, querySelector: (seletor) => (seletor === '.processando-texto' ? frase : null) }
    const atributos = {}
    const raiz = { className: '', innerHTML: '', firstElementChild: cartao, setAttribute: (nome, valor) => (atributos[nome] = valor) }
    const postos = []
    return { frase, cartao, atributos, raiz, postos, onde: { append: (no) => postos.push(no) } }
  }

  it('entra no mapa como região de aviso, com o cartão escondido e sem texto', () => {
    const tela = telaFalsa()
    globalThis.document = { createElement: () => tela.raiz }
    try {
      criarIndicador(tela.onde, relogioFalso())
    } finally {
      delete globalThis.document
    }
    expect(tela.postos).toEqual([tela.raiz])
    expect(tela.raiz.className).toBe('processando')
    expect(tela.atributos).toEqual({ role: 'status', 'aria-live': 'polite' })
    expect(tela.raiz.innerHTML).toContain('<div class="processando-cartao" hidden>')
    expect(tela.raiz.innerHTML).toContain('<p class="processando-texto"></p>')
  })

  it('mostra a frase quando aparece e fica sem texto nenhum quando some', () => {
    const tela = telaFalsa()
    const relogio = relogioFalso()
    globalThis.document = { createElement: () => tela.raiz }
    let indicador
    try {
      indicador = criarIndicador(tela.onde, relogio)
    } finally {
      delete globalThis.document
    }
    indicador.comecar('projecao', PASSOS.terreno, 1)
    expect(tela.cartao.hidden).toBe(true)
    relogio.avancar(ATRASO_MS)
    expect(tela.cartao.hidden).toBe(false)
    expect(tela.frase.textContent).toBe(PASSOS.terreno)
    indicador.terminar('projecao', 1)
    expect(tela.cartao.hidden).toBe(true)
    expect(tela.frase.textContent).toBe('')
  })
})

describe('marca do indicador', () => {
  const celulas = celulasDaMarca()

  it('tem as 23 células do logo, sem repetir nenhuma', () => {
    expect(celulas).toHaveLength(23)
    expect(new Set(celulas.map(({ col, lin }) => `${col},${lin}`)).size).toBe(23)
    expect(celulas.filter((c) => c.faixa === 'ignicao')).toEqual([{ col: 0, lin: 2, faixa: 'ignicao', atrasoMs: 0 }])
  })

  it('acende da ignição para fora: cada faixa começa depois da anterior', () => {
    const atrasos = (faixa) => celulas.filter((c) => c.faixa === faixa).map((c) => c.atrasoMs)
    expect(Math.min(...atrasos('h3'))).toBe(MS_POR_CELULA)
    expect(Math.min(...atrasos('h6'))).toBeGreaterThan(Math.min(...atrasos('h3')))
    expect(Math.min(...atrasos('h12'))).toBeGreaterThan(Math.min(...atrasos('h6')))
    expect(Math.max(...atrasos('h12'))).toBe(6 * MS_POR_CELULA)
  })

  it('desenha um retângulo por célula, nas posições do logo, e é só enfeite', () => {
    const html = htmlDaMarca()
    expect(html.match(/<rect /g)).toHaveLength(23)
    expect(html).toContain('aria-hidden="true"')
    expect(html).toContain('<rect class="celula ignicao" x="6" y="57"')
    expect(html).toContain('<rect class="celula h12" x="108" y="57"')
  })
})

describe('frases dos passos', () => {
  it('a frase do clima diz só o que a tela vai buscar', () => {
    expect(fraseDoClima({ previsao: true, diasSemChuva: true })).toBe(PASSOS.clima)
    expect(fraseDoClima({ previsao: true, diasSemChuva: false })).toBe(PASSOS.soPrevisao)
    expect(fraseDoClima({ previsao: false, diasSemChuva: true })).toBe(PASSOS.soChuva)
    expect(fraseDoClima({ previsao: false, diasSemChuva: false })).toBe(PASSOS.climaEscolhido)
  })

  it('a frase do terreno só fala do relevo quando ele vai ser lido', () => {
    expect(fraseDoTerreno(true)).toBe(PASSOS.terreno)
    expect(fraseDoTerreno(false)).toBe(PASSOS.soVegetacao)
    expect(PASSOS.soVegetacao).not.toMatch(/relevo/i)
  })

  it('são curtas e não usam o vocabulário vetado', () => {
    for (const texto of Object.values(PASSOS)) {
      expect(texto.length).toBeLessThanOrEqual(60)
      expect(texto).not.toMatch(/acerto|precisão|provável|pior caso/i)
    }
  })
})
