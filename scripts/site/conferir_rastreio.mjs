// Confere se o site publicado pode ser lido por um rastreador: lê as URLs de
// public/sitemap.xml e, para cada uma, pede ao Firecrawl o conteúdo da página
// em markdown e os metadados. Depois confere: resposta 200, título e descrição
// presentes, texto com tamanho mínimo e as palavras "Propaga" e "Roraima".
//
// Imprime uma tabela e sai com código 1 se algo faltar.
//
// API usada: POST https://api.firecrawl.dev/v2/scrape, com a chave no
// cabeçalho "Authorization: Bearer ...". Formato conferido na documentação
// (https://docs.firecrawl.dev/api-reference/endpoint/scrape) em 12/12/2026.
//
// A chave vem da variável de ambiente FIRECRAWL_API_KEY, que também pode
// ficar num arquivo .env na raiz (modelo em .env.example). Sem a chave, o
// script explica como rodar e termina sem falhar.
//
// Uso: npm run conferir:rastreio
//
// As contas ficam em funções puras, testadas sem rede em conferir_rastreio.test.mjs.

import { readFileSync, realpathSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

export const ENDERECO_DO_FIRECRAWL = 'https://api.firecrawl.dev/v2/scrape'

// menos que isto é página vazia ou só o esqueleto, sem o texto que explica o projeto
export const TAMANHO_MINIMO = 500

export const PALAVRAS_ESPERADAS = ['Propaga', 'Roraima']

// tempo que o Firecrawl tem para abrir a página, em milissegundos
const PRAZO_DA_PAGINA_MS = 60000
// tempo de espera pela resposta do Firecrawl: o prazo da página e uma folga
const PRAZO_DO_PEDIDO_MS = PRAZO_DA_PAGINA_MS + 30000

const ENTIDADES = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&apos;': "'" }

// Lista as URLs de um sitemap (o texto de cada <loc>), sem repetir.
export function lerSitemap(xml) {
  const urls = []
  for (const [, bruto] of String(xml ?? '').matchAll(/<loc>([\s\S]*?)<\/loc>/g)) {
    const url = bruto.trim().replace(/&(?:amp|lt|gt|quot|apos);/g, (e) => ENTIDADES[e])
    if (url && !urls.includes(url)) urls.push(url)
  }
  return urls
}

// O corpo do pedido ao Firecrawl para uma página.
export function montarPedido(url) {
  return {
    url,
    formats: ['markdown'],
    // só o conteúdo principal, sem menu nem rodapé
    onlyMainContent: true,
    // 0 pede a página de agora, e não uma cópia guardada pelo Firecrawl
    maxAge: 0,
    timeout: PRAZO_DA_PAGINA_MS,
  }
}

// O título e a descrição vêm como texto ou como lista de textos.
function texto(valor) {
  const primeiro = Array.isArray(valor) ? valor.find((v) => typeof v === 'string' && v.trim()) : valor
  return typeof primeiro === 'string' ? primeiro.trim() : ''
}

// Avalia a resposta do Firecrawl para uma página.
//   statusDoPedido: o status HTTP da chamada ao Firecrawl (0 se não houve resposta)
//   corpo: o JSON devolvido ({ success, data: { markdown, metadata } }) ou null
// Devolve o que foi lido e a lista do que faltou; "ok" vale quando a lista está vazia.
export function avaliarResposta(url, { statusDoPedido = 0, corpo = null, erro = '' } = {}) {
  const base = { url, status: null, titulo: '', descricao: '', tamanho: 0 }
  if (erro) return { ...base, faltas: [`o Firecrawl não respondeu (${erro})`], ok: false }
  if (statusDoPedido !== 200 || corpo?.success !== true || !corpo?.data) {
    const motivo = texto(corpo?.error) || 'resposta fora do formato esperado'
    return { ...base, faltas: [`o Firecrawl recusou o pedido (status ${statusDoPedido}: ${motivo})`], ok: false }
  }

  const { markdown, metadata = {} } = corpo.data
  const conteudo = typeof markdown === 'string' ? markdown.trim() : ''
  const lido = {
    url,
    status: Number.isInteger(metadata.statusCode) ? metadata.statusCode : null,
    titulo: texto(metadata.title),
    descricao: texto(metadata.description),
    tamanho: conteudo.length,
  }

  const faltas = []
  if (lido.status !== 200) faltas.push(`a página respondeu ${lido.status ?? 'sem status'}, e não 200`)
  if (!lido.titulo) faltas.push('sem título')
  if (!lido.descricao) faltas.push('sem descrição')
  if (lido.tamanho < TAMANHO_MINIMO) faltas.push(`texto curto (${lido.tamanho} caracteres; o mínimo é ${TAMANHO_MINIMO})`)
  const minusculo = conteudo.toLowerCase()
  for (const palavra of PALAVRAS_ESPERADAS) {
    if (!minusculo.includes(palavra.toLowerCase())) faltas.push(`o texto não cita "${palavra}"`)
  }
  return { ...lido, faltas, ok: faltas.length === 0 }
}

// Pede uma página ao Firecrawl e avalia a resposta. "buscar" é o fetch (nos testes, um falso).
export async function conferirPagina(url, { chave, buscar }) {
  try {
    const resposta = await buscar(ENDERECO_DO_FIRECRAWL, {
      method: 'POST',
      headers: { Authorization: `Bearer ${chave}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(montarPedido(url)),
      signal: AbortSignal.timeout(PRAZO_DO_PEDIDO_MS),
    })
    const corpo = await resposta.json().catch(() => null)
    return avaliarResposta(url, { statusDoPedido: resposta.status, corpo })
  } catch (falha) {
    return avaliarResposta(url, { erro: falha?.message || 'falha de rede' })
  }
}

// Confere as páginas uma por vez, para não esbarrar no limite de pedidos do Firecrawl.
export async function conferirSite(urls, { chave, buscar }) {
  const resultados = []
  for (const url of urls) resultados.push(await conferirPagina(url, { chave, buscar }))
  return resultados
}

const cortar = (valor, largura) => (valor.length > largura ? `${valor.slice(0, largura - 1)}…` : valor)

// A última linha impressa: quantas páginas passaram.
export function resumir(resultados) {
  const total = resultados.length
  const paginas = total === 1 ? 'página' : 'páginas'
  const comFalta = resultados.filter((r) => !r.ok).length
  return comFalta === 0 ? `Tudo certo em ${total} ${paginas}.` : `Falta algo em ${comFalta} de ${total} ${paginas}.`
}

// A tabela impressa: uma linha por página e, abaixo, o que faltou em cada uma.
export function montarTabela(resultados) {
  const cabecalho = ['Página', 'Resposta', 'Título', 'Descrição', 'Texto', 'Situação']
  const linhas = resultados.map((r) => [
    cortar(r.url, 60),
    r.status === null ? '-' : String(r.status),
    r.titulo ? cortar(r.titulo, 40) : 'falta',
    r.descricao ? 'presente' : 'falta',
    `${r.tamanho} caracteres`,
    r.ok ? 'certo' : 'falta algo',
  ])
  const larguras = cabecalho.map((titulo, i) => Math.max(titulo.length, ...linhas.map((l) => l[i].length)))
  const alinhar = (celulas) => celulas.map((c, i) => c.padEnd(larguras[i])).join('  ').trimEnd()
  const saida = [alinhar(cabecalho), larguras.map((n) => '-'.repeat(n)).join('  '), ...linhas.map(alinhar)]
  for (const r of resultados) {
    if (r.ok) continue
    saida.push('', `${r.url}:`, ...r.faltas.map((falta) => `  - ${falta}`))
  }
  return saida.join('\n')
}

export const COMO_RODAR = [
  'Conferência do rastreio não rodou: falta a chave do Firecrawl.',
  '',
  'Como rodar:',
  '  1. Crie uma chave de API no Firecrawl (https://www.firecrawl.dev).',
  '  2. Copie .env.example para .env e preencha FIRECRAWL_API_KEY (o .env não entra no git).',
  '     Também serve definir a variável de ambiente FIRECRAWL_API_KEY no terminal.',
  '  3. Rode: npm run conferir:rastreio',
].join('\n')

async function principal() {
  const raiz = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
  // o .env é opcional; a variável já definida no ambiente vale mais que a do arquivo
  try {
    process.loadEnvFile(join(raiz, '.env'))
  } catch {
    // sem arquivo .env: vale só a variável de ambiente
  }
  const chave = (process.env.FIRECRAWL_API_KEY || '').trim()
  if (!chave) {
    console.log(COMO_RODAR)
    return
  }

  const urls = lerSitemap(readFileSync(join(raiz, 'public', 'sitemap.xml'), 'utf8'))
  if (urls.length === 0) {
    console.error('Nenhuma URL em public/sitemap.xml.')
    process.exitCode = 1
    return
  }

  const resultados = await conferirSite(urls, { chave, buscar: fetch })
  console.log(montarTabela(resultados))
  console.log(`\n${resumir(resultados)}`)
  if (resultados.some((r) => !r.ok)) process.exitCode = 1
}

// Só roda quando chamado direto (node scripts/site/conferir_rastreio.mjs), não
// quando importado pelo teste. Compara os caminhos reais: com um atalho (link)
// no caminho da pasta, a comparação simples falharia e o script terminaria
// calado, com cara de conferência aprovada.
function chamadoDireto() {
  if (!process.argv[1]) return false
  try {
    return realpathSync.native(process.argv[1]) === realpathSync.native(fileURLToPath(import.meta.url))
  } catch {
    return false
  }
}

if (chamadoDireto()) await principal()
