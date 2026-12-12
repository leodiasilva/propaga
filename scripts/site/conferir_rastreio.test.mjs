import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  COMO_RODAR,
  ENDERECO_DO_FIRECRAWL,
  TAMANHO_MINIMO,
  avaliarResposta,
  conferirPagina,
  conferirSite,
  lerSitemap,
  montarPedido,
  montarTabela,
  resumir,
} from './conferir_rastreio.mjs'

const PAGINA = 'https://exemplo.test/propaga/'
const TEXTO = `# Propaga\n\nSimulador de propagação de incêndios em Roraima.\n\n${'Mais uma frase de exemplo. '.repeat(30)}`.trim()

// uma resposta do Firecrawl no formato da documentação: { success, data: { markdown, metadata } }
const corpoBom = (metadados = {}, markdown = TEXTO) => ({
  success: true,
  data: {
    markdown,
    metadata: {
      title: 'Propaga: simulador de propagação de incêndios em Roraima',
      description: 'Projeta o avanço do fogo em 3 horas.',
      statusCode: 200,
      sourceURL: PAGINA,
      url: PAGINA,
      ...metadados,
    },
  },
})
const avaliar = (corpo, statusDoPedido = 200) => avaliarResposta(PAGINA, { statusDoPedido, corpo })

// fetch falso: devolve as respostas na ordem e guarda os pedidos recebidos
function buscarFalso(respostas) {
  const pedidos = []
  const buscar = async (endereco, opcoes) => {
    pedidos.push({ endereco, opcoes })
    const resposta = respostas[pedidos.length - 1]
    if (resposta instanceof Error) throw resposta
    return { status: resposta.status, json: async () => resposta.corpo }
  }
  return { buscar, pedidos }
}

describe('lerSitemap', () => {
  it('lista as URLs de cada <loc>', () => {
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>https://exemplo.test/</loc><lastmod>2026-12-12</lastmod></url>
  <url><loc>https://exemplo.test/sobre/</loc></url>
</urlset>`
    expect(lerSitemap(xml)).toEqual(['https://exemplo.test/', 'https://exemplo.test/sobre/'])
  })

  it('tira os espaços, troca &amp; por & e não repete URL', () => {
    const xml = '<urlset><url><loc>\n  https://exemplo.test/?a=1&amp;b=2\n</loc></url><url><loc>https://exemplo.test/?a=1&amp;b=2</loc></url></urlset>'
    expect(lerSitemap(xml)).toEqual(['https://exemplo.test/?a=1&b=2'])
  })

  it('sem <loc>, a lista sai vazia', () => {
    expect(lerSitemap('')).toEqual([])
    expect(lerSitemap(undefined)).toEqual([])
    expect(lerSitemap('<urlset></urlset>')).toEqual([])
  })

  it('o sitemap publicado tem pelo menos a página da demo', () => {
    const ler = (caminho) => readFileSync(new URL(caminho, import.meta.url), 'utf8')
    // o endereço da demo é o "homepage" do package.json
    const demo = JSON.parse(ler('../../package.json')).homepage
    const urls = lerSitemap(ler('../../public/sitemap.xml'))
    expect(urls).toContain(demo)
    for (const url of urls) expect(url).toMatch(/^https:\/\//)
  })
})

describe('montarPedido', () => {
  it('pede o markdown da página de agora, e não uma cópia guardada', () => {
    const pedido = montarPedido(PAGINA)
    expect(pedido.url).toBe(PAGINA)
    expect(pedido.formats).toEqual(['markdown'])
    expect(pedido.maxAge).toBe(0)
  })
})

describe('avaliarResposta', () => {
  it('página completa passa, com o que foi lido', () => {
    const r = avaliar(corpoBom())
    expect(r.ok).toBe(true)
    expect(r.faltas).toEqual([])
    expect(r.status).toBe(200)
    expect(r.titulo).toBe('Propaga: simulador de propagação de incêndios em Roraima')
    expect(r.descricao).toBe('Projeta o avanço do fogo em 3 horas.')
    expect(r.tamanho).toBe(TEXTO.length)
  })

  it('título e descrição em lista valem pelo primeiro texto', () => {
    const r = avaliar(corpoBom({ title: ['', 'Propaga'], description: ['Projeta o fogo.'] }))
    expect(r.ok).toBe(true)
    expect(r.titulo).toBe('Propaga')
    expect(r.descricao).toBe('Projeta o fogo.')
  })

  it('página que não respondeu 200 é falta', () => {
    const r = avaliar(corpoBom({ statusCode: 404 }))
    expect(r.ok).toBe(false)
    expect(r.faltas).toEqual(['a página respondeu 404, e não 200'])
  })

  it('sem status nos metadados também é falta', () => {
    const r = avaliar(corpoBom({ statusCode: undefined }))
    expect(r.status).toBeNull()
    expect(r.faltas).toEqual(['a página respondeu sem status, e não 200'])
  })

  it('aponta título e descrição ausentes ou em branco', () => {
    const r = avaliar(corpoBom({ title: '   ', description: undefined }))
    expect(r.faltas).toEqual(['sem título', 'sem descrição'])
  })

  it('texto abaixo do tamanho mínimo é falta', () => {
    const curto = 'Propaga, em Roraima.'
    const r = avaliar(corpoBom({}, curto))
    expect(r.tamanho).toBe(curto.length)
    expect(r.faltas).toEqual([`texto curto (${curto.length} caracteres; o mínimo é ${TAMANHO_MINIMO})`])
  })

  it('cobra as palavras Propaga e Roraima, sem ligar para maiúsculas', () => {
    const semPalavras = avaliar(corpoBom({}, 'Um simulador de fogo. '.repeat(40)))
    expect(semPalavras.faltas).toEqual(['o texto não cita "Propaga"', 'o texto não cita "Roraima"'])
    const emMaiusculas = avaliar(corpoBom({}, `PROPAGA EM RORAIMA. ${'Um simulador de fogo. '.repeat(40)}`))
    expect(emMaiusculas.ok).toBe(true)
  })

  it('sem markdown, o texto conta zero', () => {
    const r = avaliar(corpoBom({}, null))
    expect(r.tamanho).toBe(0)
    expect(r.ok).toBe(false)
  })

  it('pedido recusado pelo Firecrawl vira uma falta só, com o motivo', () => {
    const r = avaliar({ success: false, error: 'Payment required to access this resource.' }, 402)
    expect(r.ok).toBe(false)
    expect(r.status).toBeNull()
    expect(r.faltas).toEqual(['o Firecrawl recusou o pedido (status 402: Payment required to access this resource.)'])
  })

  it('resposta fora do formato é falta, e não erro', () => {
    expect(avaliar(null, 500).faltas).toEqual(['o Firecrawl recusou o pedido (status 500: resposta fora do formato esperado)'])
    expect(avaliar({ success: true }, 200).ok).toBe(false)
    expect(avaliarResposta(PAGINA).ok).toBe(false)
  })

  it('falha de rede é falta, com a mensagem', () => {
    const r = avaliarResposta(PAGINA, { erro: 'tempo esgotado' })
    expect(r.faltas).toEqual(['o Firecrawl não respondeu (tempo esgotado)'])
  })
})

describe('conferirPagina', () => {
  it('manda um POST ao Firecrawl com a chave no cabeçalho e a página no corpo', async () => {
    const { buscar, pedidos } = buscarFalso([{ status: 200, corpo: corpoBom() }])
    const r = await conferirPagina(PAGINA, { chave: 'chave-de-teste', buscar })
    expect(r.ok).toBe(true)
    expect(pedidos).toHaveLength(1)
    expect(pedidos[0].endereco).toBe(ENDERECO_DO_FIRECRAWL)
    expect(pedidos[0].opcoes.method).toBe('POST')
    expect(pedidos[0].opcoes.headers).toEqual({ Authorization: 'Bearer chave-de-teste', 'Content-Type': 'application/json' })
    expect(JSON.parse(pedidos[0].opcoes.body)).toEqual(montarPedido(PAGINA))
  })

  it('falha de rede não derruba a conferência', async () => {
    const { buscar } = buscarFalso([new Error('sem rede')])
    const r = await conferirPagina(PAGINA, { chave: 'chave-de-teste', buscar })
    expect(r.ok).toBe(false)
    expect(r.faltas).toEqual(['o Firecrawl não respondeu (sem rede)'])
  })

  it('resposta que não é JSON conta como recusa', async () => {
    const buscar = async () => ({ status: 502, json: async () => { throw new SyntaxError('não é JSON') } })
    const r = await conferirPagina(PAGINA, { chave: 'chave-de-teste', buscar })
    expect(r.faltas).toEqual(['o Firecrawl recusou o pedido (status 502: resposta fora do formato esperado)'])
  })
})

describe('conferirSite', () => {
  it('confere as páginas na ordem do sitemap, uma por vez', async () => {
    const outra = 'https://exemplo.test/propaga/sobre/'
    const { buscar, pedidos } = buscarFalso([
      { status: 200, corpo: corpoBom() },
      { status: 200, corpo: corpoBom({ statusCode: 404 }) },
    ])
    const resultados = await conferirSite([PAGINA, outra], { chave: 'chave-de-teste', buscar })
    expect(resultados.map((r) => [r.url, r.ok])).toEqual([[PAGINA, true], [outra, false]])
    expect(pedidos.map((p) => JSON.parse(p.opcoes.body).url)).toEqual([PAGINA, outra])
  })
})

describe('montarTabela e resumir', () => {
  const certa = avaliar(corpoBom())
  const comFalta = avaliarResposta('https://exemplo.test/propaga/sobre/', { statusDoPedido: 200, corpo: corpoBom({ title: '' }, 'curto') })

  it('uma linha por página, com a situação', () => {
    const linhas = montarTabela([certa]).split('\n')
    expect(linhas).toHaveLength(3)
    expect(linhas[0]).toMatch(/^Página\s+Resposta\s+Título\s+Descrição\s+Texto\s+Situação$/)
    expect(linhas[2]).toContain(PAGINA)
    expect(linhas[2]).toContain('200')
    expect(linhas[2]).toContain(`${TEXTO.length} caracteres`)
    expect(linhas[2]).toMatch(/certo$/)
  })

  it('abaixo da tabela, lista o que faltou em cada página', () => {
    const tabela = montarTabela([certa, comFalta])
    expect(tabela).toContain('falta algo')
    expect(tabela).toContain('https://exemplo.test/propaga/sobre/:\n  - sem título\n  - texto curto')
  })

  it('o resumo conta as páginas com falta', () => {
    expect(resumir([certa])).toBe('Tudo certo em 1 página.')
    expect(resumir([certa, certa])).toBe('Tudo certo em 2 páginas.')
    expect(resumir([certa, comFalta])).toBe('Falta algo em 1 de 2 páginas.')
  })
})

describe('COMO_RODAR', () => {
  it('explica de onde vem a chave e o comando', () => {
    expect(COMO_RODAR).toContain('FIRECRAWL_API_KEY')
    expect(COMO_RODAR).toContain('.env.example')
    expect(COMO_RODAR).toContain('npm run conferir:rastreio')
  })
})
