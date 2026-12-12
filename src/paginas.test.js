// As páginas de texto do site (privacidade, termos, para quem serve, perguntas
// e a 404), o sitemap, o robots.txt e o llms.txt têm de bater uns com os outros
// e com as regras do projeto (specs/12-paginas-e-politicas.md): todo endereço do
// sitemap existe, toda página se apresenta a quem busca, os dados estruturados
// dizem o mesmo que o texto visível, e nada fica escondido de quem lê.
// O teste lê os arquivos do repositório; não usa a rede.

import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const RAIZ = new URL('../', import.meta.url)
const SITE = 'https://leodiasilva.github.io/propaga/'
const REPOSITORIO = 'https://github.com/leodiasilva/propaga'
const PAGINAS_NOVAS = ['para-quem', 'perguntas', 'privacidade', 'termos']
const PALAVRAS_PROIBIDAS = ['acerto', 'pior caso', 'cenário provável', 'precisão']

const ler = (caminho) => readFileSync(new URL(caminho, RAIZ), 'utf8')
const existe = (caminho) => existsSync(new URL(caminho, RAIZ))
const arquivoDaPagina = (nome) => `public/${nome}/index.html`

/** Os endereços (<loc>) e as datas (<lastmod>) do sitemap. */
function entradasDoSitemap(xml) {
  return [...xml.matchAll(/<url>\s*<loc>([^<]+)<\/loc>\s*<lastmod>([^<]+)<\/lastmod>\s*<\/url>/g)].map(([, loc, lastmod]) => ({ loc, lastmod }))
}

/** O arquivo do repositório que responde por um endereço do site, ou null se o endereço for de fora. */
function arquivoDoEndereco(endereco) {
  if (!endereco.startsWith(SITE)) return null
  const caminho = endereco.slice(SITE.length)
  if (caminho === '') return 'index.html' // a página principal, que o Vite monta a partir da raiz
  return `public/${caminho}${caminho.endsWith('/') ? 'index.html' : ''}`
}

/** O arquivo a que leva um link relativo de uma página nova (public/NOME/index.html). */
function arquivoDoLinkRelativo(href) {
  const semAncora = href.split('#')[0]
  if (!semAncora.startsWith('../')) return null
  return arquivoDoEndereco(SITE + semAncora.slice(3))
}

const primeiro = (texto, padrao) => texto.match(padrao)?.[1]?.trim() ?? null
const idioma = (html) => primeiro(html, /<html[^>]*\slang="([^"]+)"/)
const titulo = (html) => primeiro(html, /<title>([^<]*)<\/title>/)
const descricao = (html) => primeiro(html, /<meta\s+name="description"\s+content="([^"]*)"/)
const canonico = (html) => primeiro(html, /<link\s+rel="canonical"\s+href="([^"]*)"/)
const enderecos = (html) => [...html.matchAll(/\s(?:href|src)="([^"]*)"/g)].map(([, endereco]) => endereco)

/** Os blocos de dados estruturados da página, como texto (ainda sem interpretar). */
function blocosDeDadosEstruturados(html) {
  return [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(([, bloco]) => bloco)
}

/** O texto que a pessoa lê num trecho de HTML: sem as marcas e com os espaços juntados. */
const textoVisivel = (html) => html.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()

/** As perguntas e respostas visíveis da página de perguntas, na ordem. */
function perguntasVisiveis(html) {
  const secao = html.match(/<section class="perguntas"[^>]*>([\s\S]*?)<\/section>/)?.[1] ?? ''
  return [...secao.matchAll(/<h2>([\s\S]*?)<\/h2>\s*<p>([\s\S]*?)<\/p>/g)].map(([, pergunta, resposta]) => ({
    pergunta: textoVisivel(pergunta),
    resposta: textoVisivel(resposta),
  }))
}

/** Os jeitos de esconder texto que as páginas não podem usar. Devolve os que achar. */
function textoEscondido(fonte) {
  const padroes = {
    'display: none': /display\s*:\s*none/i,
    'visibility: hidden': /visibility\s*:\s*hidden/i,
    'fonte de tamanho zero': /font-size\s*:\s*0(?:\.0+)?(?:px|pt|em|rem|%)?\s*(?:[;}"'!]|$)/im,
    'opacity: 0': /opacity\s*:\s*0(?:\.0+)?\s*(?:[;}"'!]|$)/im,
    'atributo hidden': /<[^>]+\shidden(?=[\s>=/])/i,
    'recuo negativo do texto': /text-indent\s*:\s*-/i,
  }
  return Object.entries(padroes)
    .filter(([, padrao]) => padrao.test(fonte))
    .map(([nome]) => nome)
}

const sitemap = entradasDoSitemap(ler('public/sitemap.xml'))
const enderecosDoSitemap = sitemap.map(({ loc }) => ({ loc, arquivo: arquivoDoEndereco(loc) }))
// o sitemap pode listar também arquivo que não é página (um PDF, por exemplo): as conferências de página valem só para o HTML
const paginasDoSitemap = enderecosDoSitemap.filter(({ arquivo }) => arquivo?.endsWith('.html'))
const paginasNovas = PAGINAS_NOVAS.map((nome) => ({ nome, endereco: `${SITE}${nome}/`, html: ler(arquivoDaPagina(nome)) }))

describe('as funções que leem as páginas', () => {
  it('acham o arquivo de cada endereço do site', () => {
    expect(arquivoDoEndereco(SITE)).toBe('index.html')
    expect(arquivoDoEndereco(`${SITE}termos/`)).toBe('public/termos/index.html')
    expect(arquivoDoEndereco(`${SITE}llms.txt`)).toBe('public/llms.txt')
    expect(arquivoDoEndereco('https://exemplo.com/propaga/')).toBeNull()
    expect(arquivoDoLinkRelativo('../')).toBe('index.html')
    expect(arquivoDoLinkRelativo('../#sobre-o-propaga')).toBe('index.html')
    expect(arquivoDoLinkRelativo('../perguntas/')).toBe('public/perguntas/index.html')
    expect(arquivoDoLinkRelativo('/perguntas/')).toBeNull()
  })

  it('reconhecem texto escondido', () => {
    expect(textoEscondido('<p style="display:none">x</p>')).toEqual(['display: none'])
    expect(textoEscondido('.a { visibility: hidden; }')).toEqual(['visibility: hidden'])
    expect(textoEscondido('.a { font-size: 0 }')).toEqual(['fonte de tamanho zero'])
    expect(textoEscondido('.a { font-size: 0px; }')).toEqual(['fonte de tamanho zero'])
    expect(textoEscondido('<p hidden>x</p>')).toEqual(['atributo hidden'])
    expect(textoEscondido('.a { font-size: 0.9rem; opacity: 0.8; }')).toEqual([])
  })
})

describe('sitemap, robots.txt e llms.txt', () => {
  it('o sitemap traz a página principal e as quatro páginas novas, sem repetir endereço', () => {
    const listados = sitemap.map(({ loc }) => loc)
    expect(listados).toEqual(expect.arrayContaining([SITE, ...PAGINAS_NOVAS.map((nome) => `${SITE}${nome}/`)]))
    expect(new Set(listados).size).toBe(listados.length)
  })

  it('nenhuma entrada do sitemap fica fora da conferência', () => {
    // a leitura só pega a entrada com <loc> e <lastmod>, nessa ordem: uma entrada escrita de outro jeito não pode passar sem ser conferida
    expect(sitemap.length).toBe(ler('public/sitemap.xml').match(/<loc>/g)?.length ?? 0)
  })

  it('todo endereço do sitemap corresponde a um arquivo de public/ ou à página principal', () => {
    expect(enderecosDoSitemap.length).toBeGreaterThan(0)
    for (const { loc, arquivo } of enderecosDoSitemap) {
      expect(arquivo, `${loc} é do site`).not.toBeNull()
      expect(existe(arquivo), `${loc} leva a ${arquivo}`).toBe(true)
    }
  })

  it('toda data do sitemap está no formato ano-mês-dia', () => {
    for (const { loc, lastmod } of sitemap) expect(lastmod, loc).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })

  it('o robots.txt aponta para o sitemap', () => {
    expect(ler('public/robots.txt')).toContain(`Sitemap: ${SITE}sitemap.xml`)
  })

  it('o llms.txt lista todas as páginas do sitemap', () => {
    const llms = ler('public/llms.txt')
    for (const { loc } of paginasDoSitemap) expect(llms, loc).toContain(`(${loc})`)
  })
})

describe('toda página do sitemap', () => {
  const paginas = paginasDoSitemap.map(({ loc, arquivo }) => ({ loc, html: ler(arquivo) }))

  it('tem idioma, título, descrição e endereço canônico', () => {
    for (const { loc, html } of paginas) {
      expect(idioma(html), loc).toBe('pt-BR')
      expect(titulo(html)?.length, `título de ${loc}`).toBeGreaterThan(10)
      expect(descricao(html)?.length, `descrição de ${loc}`).toBeGreaterThan(50)
      expect(descricao(html).length, `descrição de ${loc}`).toBeLessThanOrEqual(200)
      expect(canonico(html), loc).toBe(loc)
    }
  })

  it('tem título e descrição só dela', () => {
    expect(new Set(paginas.map(({ html }) => titulo(html))).size).toBe(paginas.length)
    expect(new Set(paginas.map(({ html }) => descricao(html))).size).toBe(paginas.length)
  })

  it('tem dados estruturados em JSON válido', () => {
    for (const { loc, html } of paginas) {
      const blocos = blocosDeDadosEstruturados(html)
      expect(blocos.length, loc).toBeGreaterThan(0)
      for (const bloco of blocos) expect(() => JSON.parse(bloco), loc).not.toThrow()
    }
  })
})

describe('as quatro páginas novas', () => {
  it('descrevem a página e o caminho até ela nos dados estruturados', () => {
    for (const { nome, endereco, html } of paginasNovas) {
      const [dados] = blocosDeDadosEstruturados(html).map((bloco) => JSON.parse(bloco))
      expect(dados['@type'], nome).toBe(nome === 'perguntas' ? 'FAQPage' : 'WebPage')
      expect(dados.url, nome).toBe(endereco)
      expect(dados.inLanguage, nome).toBe('pt-BR')
      expect(dados.breadcrumb['@type'], nome).toBe('BreadcrumbList')
      expect(dados.breadcrumb.itemListElement.map((item) => item.item), nome).toEqual([SITE, endereco])
    }
  })

  it('têm Open Graph com o endereço da própria página', () => {
    for (const { nome, endereco, html } of paginasNovas) {
      expect(html, nome).toContain(`<meta property="og:url" content="${endereco}" />`)
      expect(html, nome).toMatch(/<meta property="og:title" content="[^"]+" \/>/)
      expect(html, nome).toMatch(/<meta property="og:description" content="[^"]+" \/>/)
      expect(html, nome).toContain(`<meta property="og:image" content="${SITE}imagem-social.jpg" />`)
    }
  })

  it('a de perguntas tem de 8 a 12 perguntas, e os dados estruturados repetem as visíveis', () => {
    const { html } = paginasNovas.find(({ nome }) => nome === 'perguntas')
    const visiveis = perguntasVisiveis(html)
    const [dados] = blocosDeDadosEstruturados(html).map((bloco) => JSON.parse(bloco))
    const estruturadas = dados.mainEntity.map((item) => ({ pergunta: item.name, resposta: item.acceptedAnswer.text }))
    expect(visiveis.length).toBeGreaterThanOrEqual(8)
    expect(visiveis.length).toBeLessThanOrEqual(12)
    expect(estruturadas).toEqual(visiveis)
    for (const item of dados.mainEntity) {
      expect(item['@type']).toBe('Question')
      expect(item.acceptedAnswer['@type']).toBe('Answer')
    }
  })

  it('não usam palavra que o projeto proíbe', () => {
    for (const { nome, html } of paginasNovas) {
      const texto = html.toLowerCase()
      for (const palavra of PALAVRAS_PROIBIDAS) expect(texto.includes(palavra), `"${palavra}" em ${nome}`).toBe(false)
    }
  })

  it('não escondem texto, nem nelas nem no estilo comum', () => {
    for (const { nome, html } of paginasNovas) expect(textoEscondido(html), nome).toEqual([])
    expect(textoEscondido(ler('public/paginas.css'))).toEqual([])
  })

  it('não têm JavaScript nem pedido a outro site', () => {
    for (const { nome, html } of paginasNovas) {
      const scripts = [...html.matchAll(/<script\b([^>]*)>/g)].map(([, atributos]) => atributos.trim())
      expect(scripts, nome).toEqual(['type="application/ld+json"'])
      expect(html, nome).not.toMatch(/\son[a-z]+\s*=/i)
      const carregados = [...html.matchAll(/<(?:link\s+rel="(?:stylesheet|icon)"|img|script|iframe)\b[^>]*\s(?:href|src)="([^"]*)"/g)].map(([, endereco]) => endereco)
      expect(carregados.length, nome).toBeGreaterThan(0)
      for (const endereco of carregados) expect(endereco, nome).toMatch(/^\.\.\//)
    }
    expect(ler('public/paginas.css')).not.toMatch(/@import|url\(/)
  })

  it('usam links internos relativos, que levam a arquivos que existem', () => {
    for (const { nome, html } of paginasNovas) {
      const internos = enderecos(html).filter((endereco) => !/^https?:/.test(endereco))
      expect(internos.length, nome).toBeGreaterThan(0)
      for (const endereco of internos) {
        const arquivo = arquivoDoLinkRelativo(endereco)
        expect(arquivo, `${endereco} em ${nome}`).not.toBeNull()
        expect(existe(arquivo), `${endereco} em ${nome} leva a ${arquivo}`).toBe(true)
      }
    }
  })

  it('têm a volta ao simulador, o rodapé completo e a data da atualização', () => {
    for (const { nome, html } of paginasNovas) {
      const rodape = html.match(/<footer class="rodape">([\s\S]*?)<\/footer>/)?.[1] ?? ''
      expect(html, nome).toContain('<a class="botao" href="../">Abrir o simulador</a>')
      expect(html, nome).toContain('<img src="../logo.svg"')
      for (const outra of PAGINAS_NOVAS) expect(rodape, `${outra} no rodapé de ${nome}`).toContain(`href="../${outra}/"`)
      expect(rodape, nome).toContain(`href="${REPOSITORIO}"`)
      expect(rodape, nome).toContain(`href="${REPOSITORIO}/issues"`)
      expect(rodape, nome).toContain('Atualizado em 12/12/2026')
    }
  })

  it('não trazem e-mail nem telefone de ninguém', () => {
    for (const { nome, html } of paginasNovas) {
      expect(html, nome).not.toMatch(/mailto:|tel:|wa\.me/)
      expect(html, nome).not.toMatch(/[\w.+-]+@[\w-]+\.[\w.-]+/)
      expect(textoVisivel(html), nome).not.toMatch(/\(?\d{2}\)?\s?9?\d{4}-?\d{4}/)
    }
  })

  it('dizem, cada uma, o que não pode faltar', () => {
    const texto = Object.fromEntries(paginasNovas.map(({ nome, html }) => [nome, textoVisivel(html.replace(/<script[\s\S]*?<\/script>/g, ''))]))
    expect(texto.privacidade).toContain('Não há cadastro, conta nem login.')
    expect(texto.privacidade).toContain('Não há cookies, anúncios nem ferramenta de medição de audiência.')
    expect(texto.privacidade).toContain('propaga:painel-do-fogo')
    expect(texto.privacidade).toContain('Envie o aviso só para quem pediu ou autorizou receber.')
    expect(texto.termos).toContain('Não é alerta oficial.')
    expect(texto.termos).toContain('Não substitui o Corpo de Bombeiros (193), a Defesa Civil (199) nem os órgãos ambientais.')
    expect(texto.termos).toContain('Não serve para posicionar equipes nem para escolher rota de fuga.')
    expect(texto['para-quem']).toContain('O que o Propaga não faz')
    expect(texto['para-quem'].match(/Exemplo de uso:/g)).toHaveLength(3)
  })
})

describe('a chave da cópia guardada no navegador', () => {
  it('é a mesma no código e na política de privacidade', () => {
    const chave = ler('src/censipam.js').match(/const CHAVE_DO_CACHE = '([^']+)'/)?.[1]
    expect(chave).toBe('propaga:painel-do-fogo')
    expect(ler(arquivoDaPagina('privacidade'))).toContain('<code>' + chave + '</code>')
  })
})

describe('a busca de lugar na política de privacidade', () => {
  const politica = textoVisivel(ler(arquivoDaPagina('privacidade')))

  it('diz os dois casos em que o texto digitado vai ao Nominatim, e que o Propaga não o guarda', () => {
    expect(politica).toContain('Quando não acha, o texto digitado vai ao serviço de busca do OpenStreetMap (Nominatim).')
    expect(politica).toContain('O mesmo acontece se você tocar em "Procurar também no OpenStreetMap".')
    expect(politica).toContain('O Propaga não guarda o texto.')
  })

  // a busca é de outra frente (specs/11): com o código dela no repositório, a política tem de bater com ele
  it.runIf(existe('src/busca_lugar.js'))('bate com o código da busca: o serviço é o Nominatim e o botão existe na tela', () => {
    expect(ler('src/busca_lugar.js')).toContain('https://nominatim.openstreetmap.org/')
    expect(ler('index.html')).toContain('Procurar também no OpenStreetMap')
  })
})

describe('a página principal', () => {
  const html = ler('index.html')
  const sobre = html.slice(html.indexOf('<article id="sobre-o-propaga"'), html.indexOf('</article>'))

  it('tem, no fim do "Sobre", o rodapé com as quatro páginas, o repositório e o contato', () => {
    const rodape = sobre.match(/<footer class="pagina-rodape">([\s\S]*?)<\/footer>/)?.[1] ?? ''
    for (const nome of PAGINAS_NOVAS) expect(rodape, nome).toContain(`href="${nome}/"`)
    expect(rodape).toContain(`href="${REPOSITORIO}"`)
    expect(rodape).toContain(`href="${REPOSITORIO}/issues"`)
  })

  it('lista os serviços que o Propaga usa, os mesmos da política de privacidade', () => {
    const listaDeServicos = (trecho, nivel) => textoVisivel(trecho.match(new RegExp(`<${nivel}>Serviços que o Propaga usa</${nivel}>\\s*<ul>([\\s\\S]*?)</ul>`))?.[1] ?? '')
    const lista = listaDeServicos(sobre, 'h3')
    for (const servico of ['GitHub Pages', 'Cloudflare Workers', 'Resend', 'Evolution API', 'OpenFreeMap', 'OpenStreetMap', 'Open-Meteo', 'Censipam', 'INPE']) {
      expect(lista, servico).toContain(servico)
    }
    expect(listaDeServicos(ler(arquivoDaPagina('privacidade')), 'h2')).toBe(lista)
  })

  it('tem os links das quatro páginas também na janela "Como funciona"', () => {
    const janela = html.slice(html.indexOf('<dialog id="sobre"'), html.indexOf('</dialog>'))
    for (const nome of PAGINAS_NOVAS) expect(janela, nome).toContain(`href="${nome}/"`)
  })
})

describe('a página 404', () => {
  const html = ler('public/404.html')

  it('tem idioma e título, leva ao simulador e fica fora das buscas', () => {
    expect(idioma(html)).toBe('pt-BR')
    expect(titulo(html)).toContain('Página não encontrada')
    expect(html).toContain(`<a href="${SITE}">`)
    expect(html).toContain('<meta name="robots" content="noindex" />')
  })

  it('não tem JavaScript, pedido externo, texto escondido nem palavra proibida', () => {
    expect(html).not.toMatch(/<script\b|<link\s+rel="stylesheet"|<img\b/)
    expect(textoEscondido(html)).toEqual([])
    for (const palavra of PALAVRAS_PROIBIDAS) expect(html.toLowerCase().includes(palavra), palavra).toBe(false)
  })
})
