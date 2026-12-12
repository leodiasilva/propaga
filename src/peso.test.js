// Orçamento de peso do que o site publica em public/.
//
// A demo roda no navegador de quem abre o site, muitas vezes no celular e com
// rede fraca. Este teste segura três coisas:
//   1. nenhum arquivo de public/ passa de um teto;
//   2. o que a página baixa de public/ ao abrir (a primeira carga) cabe num teto;
//   3. todo .json e .geojson de public/dados vai sem espaços nem quebras de linha.
// Se ele falhar, o arquivo novo ou maior tem de ser reduzido, dividido ou passar
// a ser baixado só quando for usado. Subir o teto é decisão para o
// docs/arquitetura.md, com a medida nova e o motivo.
//
// Os tetos foram medidos em 12/12/2026. "Na rede" é o que o GitHub Pages manda:
// ele comprime texto (json, geojson, svg, js, css, html) com gzip e não comprime
// imagem (png, jpg). O gzip daqui é o do Node, uma aproximação boa do servidor.
//
// O pacote do Vite (dist/) não entra na conta do teste, porque dist/ não existe
// quando os testes rodam. Medido em 12/12/2026 com `vite build`, ele soma cerca
// de 1.953 kB (550 kB na rede): o MapLibre (1.075 kB, 294 kB na rede) e o seu
// worker (551 kB, 158 kB na rede), o código do Propaga (158 kB, 58 kB na rede),
// os dois workers do simulador (23 kB), o CSS (101 kB) e o index.html (46 kB).

import { readdirSync, readFileSync, statSync } from 'node:fs'
import { extname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'

const PUBLICO = fileURLToPath(new URL('../public/', import.meta.url))

/** Nenhum arquivo de public/ passa disto. O maior hoje: reconstituicao/pacotes/4313013.json, com 1.152.594 bytes (112 kB na rede). */
const TETO_POR_ARQUIVO = 1_200_000

/**
 * O que a página pede de public/ ao abrir, antes de qualquer clique, e por quê.
 * A lista saiu da leitura do código e foi conferida no navegador em 12/12/2026
 * (aba de rede, com o Painel do Fogo respondendo). Quem mudar o que o
 * src/main.js busca ao abrir muda esta lista.
 */
const PRIMEIRA_CARGA = [
  // index.html
  'logo.svg', // a marca no cabeçalho
  'favicon.svg', // o ícone da aba
  // src/main.js, em 'style.load': o contorno recorta tudo o que o mapa mostra
  'dados/roraima.geojson',
  // carregarTerritorio(): as camadas de território começam ligadas, dão o lugar mais perto de
  // cada fogo da lista e entram na conta do que está no caminho
  'dados/territorio/terras_indigenas.geojson',
  'dados/territorio/unidades_conservacao.geojson',
  'dados/territorio/localidades.geojson',
  'dados/territorio/rodovias.geojson',
  // carregarInfraestrutura(): escolas, saúde e linhas começam ligadas; a população marca os
  // fogos pequenos em área urbana (camada ligada) e conta as pessoas na área do fogo
  'dados/infraestrutura/escolas.geojson',
  'dados/infraestrutura/saude.geojson',
  'dados/infraestrutura/linhas_transmissao.geojson',
  'dados/infraestrutura/populacao.json',
  // a descrição das grades: sem ela a página não sabe que bloco pedir quando a pessoa clica
  'dados/combustivel/meta.json',
  'dados/relevo/meta.json',
  // a imagem do uso do solo, camada ligada ao abrir; é PNG de paleta (scripts/compactar_visao.mjs)
  'dados/combustivel/visao.png',
  // src/ui/passado.js pede o resumo da amostra assim que a página monta o modo Incêndios passados
  'dados/reconstituicao/medida_agregada.json',
]
// O que NÃO entra na primeira carga, e quando é baixado:
//   dados/combustivel/c*_l*.png e dados/relevo/c*_l*.png  ao simular num ponto ou abrir um incêndio passado:
//       só os 4 a 9 blocos em volta do ponto. O relevo desses blocos pesa de 0,4 a 2,1 MB por lugar novo
//       (perto de 1 MB no caso mais comum, de 6 blocos); o combustível, de 4 a 290 kB
//   dados/painel_reserva.json                             só se o Painel do Fogo (Censipam) não responder
//   dados/risco_fogo/*                                    ao ligar a camada Risco de Fogo
//   dados/reconstituicao/vitrine.json e catalogo.json     ao abrir Incêndios passados
//   dados/reconstituicao/pacotes, cicatrizes e imagens    ao abrir um incêndio da vitrine
//   imagem-social.jpg                                     nunca pela página: é a imagem dos links compartilhados
//   404.html, as páginas de política, llms.txt, robots.txt e sitemap.xml: só para quem vai até elas

/** Soma medida em 12/12/2026: 1.976.345 bytes. */
const TETO_DA_PRIMEIRA_CARGA = 2_030_000
/** Soma medida em 12/12/2026: 590.657 bytes na rede. */
const TETO_DA_PRIMEIRA_CARGA_NA_REDE = 610_000

const TEXTO = new Set(['.json', '.geojson', '.svg', '.html', '.css', '.js', '.txt', '.xml', '.md'])

function listar(pasta) {
  return readdirSync(pasta).flatMap((nome) => {
    const caminho = join(pasta, nome)
    return statSync(caminho).isDirectory() ? listar(caminho) : [caminho]
  })
}
const nomeDe = (caminho) => relative(PUBLICO, caminho).split('\\').join('/')

/** Os bytes como o site publica: no Windows o git pode pôr CRLF nos arquivos de texto; o repositório guarda LF. */
function ler(caminho) {
  const bytes = readFileSync(caminho)
  return TEXTO.has(extname(caminho)) ? Buffer.from(bytes.toString('latin1').replaceAll('\r\n', '\n'), 'latin1') : bytes
}
const naRede = (caminho, bytes) => (TEXTO.has(extname(caminho)) ? gzipSync(bytes).length : bytes.length)

/** Quantos espaços, tabulações e quebras de linha o JSON tem fora das strings. */
function espacosForaDasStrings(texto) {
  let espacos = 0
  let naString = false
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i]
    if (naString) {
      if (c === '\\') i++
      else if (c === '"') naString = false
    } else if (c === '"') naString = true
    else if (c === ' ' || c === '\n' || c === '\r' || c === '\t') espacos++
  }
  return espacos
}

const arquivos = listar(PUBLICO)

describe('peso do que o site publica', () => {
  it('nenhum arquivo de public/ passa do teto', () => {
    const pesados = arquivos
      .map((caminho) => ({ arquivo: nomeDe(caminho), bytes: ler(caminho).length }))
      .filter(({ bytes }) => bytes > TETO_POR_ARQUIVO)
    expect(pesados, `arquivos acima de ${TETO_POR_ARQUIVO} bytes`).toEqual([])
  })

  it('a primeira carga cabe no teto, em bytes e na rede', () => {
    let bytes = 0
    let rede = 0
    for (const nome of PRIMEIRA_CARGA) {
      const caminho = join(PUBLICO, nome)
      const conteudo = ler(caminho) // se o arquivo mudou de nome ou saiu, o teste falha aqui
      bytes += conteudo.length
      rede += naRede(caminho, conteudo)
    }
    expect(bytes, 'bytes da primeira carga').toBeLessThanOrEqual(TETO_DA_PRIMEIRA_CARGA)
    expect(rede, 'bytes da primeira carga na rede (texto com gzip)').toBeLessThanOrEqual(TETO_DA_PRIMEIRA_CARGA_NA_REDE)
  })

  it('todo .json e .geojson de public/dados vai minificado', () => {
    const comEspacos = arquivos
      .filter((caminho) => nomeDe(caminho).startsWith('dados/') && ['.json', '.geojson'].includes(extname(caminho)))
      .map((caminho) => {
        const texto = readFileSync(caminho, 'utf8')
        JSON.parse(texto) // e continua sendo JSON válido
        return { arquivo: nomeDe(caminho), espacos: espacosForaDasStrings(texto) }
      })
      .filter(({ espacos }) => espacos > 0)
    expect(comEspacos, 'grave com JSON.stringify(dados), ou json.dumps(dados, separators=(",", ":")) no Python').toEqual([])
  })

  it('a conta dos espaços olha só fora das strings', () => {
    expect(espacosForaDasStrings('{"fonte":"IBGE, malha estadual","v":[1,2]}')).toBe(0)
    expect(espacosForaDasStrings('{"a": 1,\n "b":"x \\" y"}')).toBe(3)
  })
})
