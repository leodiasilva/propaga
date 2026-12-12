/**
 * Regrava a imagem do uso do solo que o mapa mostra ao abrir a página
 * (public/dados/combustivel/visao.png) como PNG de paleta, sem mudar nenhum pixel.
 *
 * Por quê: a imagem tem 1800 x 1800 pontos e só 7 cores. O preparar_combustivel.py
 * grava 4 bytes por ponto (RGBA); com paleta, cada ponto ocupa 4 bits e o arquivo
 * cai pela metade. Ela é baixada na primeira carga da página e o servidor não
 * comprime PNG, então cada byte dela conta (src/peso.test.js guarda o teto).
 *
 * O que NÃO muda: as cores. O script decodifica o arquivo novo e compara com o
 * antigo ponto a ponto antes de gravar; se algo diferir, ou se a imagem tiver
 * mais de 256 cores, ele para e o arquivo fica como estava.
 *
 * Os blocos de dados (c*_l*.png do combustível e do relevo) não passam por aqui:
 * a página lê os números deles nos pixels, e eles já saem do Pillow no menor
 * tamanho que o zlib alcança (medido em 12/12/2026: menos de 2% de ganho no relevo).
 *
 * Uso (a partir da raiz do projeto, depois de rodar o preparar_combustivel.py):
 *   node scripts/compactar_visao.mjs [arquivo.png]
 *
 * Só módulos nativos do Node. Lê PNG de 8 bits sem entrelaçamento (cinza, RGB,
 * RGBA) e PNG de paleta; rodar duas vezes dá o mesmo arquivo.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { deflateSync, inflateSync, constants } from 'node:zlib'

const ASSINATURA = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
// pedaços que dizem como interpretar as cores: se existirem, seguem para o arquivo novo
const PEDACOS_DE_COR = new Set(['gAMA', 'sRGB', 'iCCP', 'cHRM'])

const TABELA_CRC = Uint32Array.from({ length: 256 }, (_, n) => {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c >>> 0
})
function crc32(dados) {
  let c = 0xffffffff
  for (const byte of dados) c = TABELA_CRC[(c ^ byte) & 255] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

function pedaco(tipo, dados) {
  const saida = Buffer.alloc(12 + dados.length)
  saida.writeUInt32BE(dados.length, 0)
  saida.write(tipo, 4, 'latin1')
  dados.copy(saida, 8)
  saida.writeUInt32BE(crc32(saida.subarray(4, 8 + dados.length)), 8 + dados.length)
  return saida
}

/** Desfaz o filtro de cada linha (PNG, seção 9: nenhum, esquerda, acima, média e Paeth). */
function desfiltrar(filtrado, altura, bytesPorLinha, bytesPorPonto) {
  const saida = Buffer.alloc(bytesPorLinha * altura)
  for (let y = 0; y < altura; y++) {
    const filtro = filtrado[y * (bytesPorLinha + 1)]
    const entrada = y * (bytesPorLinha + 1) + 1
    const linha = y * bytesPorLinha
    for (let x = 0; x < bytesPorLinha; x++) {
      const a = x >= bytesPorPonto ? saida[linha + x - bytesPorPonto] : 0
      const b = y > 0 ? saida[linha + x - bytesPorLinha] : 0
      const c = x >= bytesPorPonto && y > 0 ? saida[linha + x - bytesPorLinha - bytesPorPonto] : 0
      let previsto = 0
      if (filtro === 1) previsto = a
      else if (filtro === 2) previsto = b
      else if (filtro === 3) previsto = (a + b) >> 1
      else if (filtro === 4) {
        const p = a + b - c
        const pa = Math.abs(p - a)
        const pb = Math.abs(p - b)
        const pc = Math.abs(p - c)
        previsto = pa <= pb && pa <= pc ? a : pb <= pc ? b : c
      } else if (filtro !== 0) throw new Error(`Filtro de linha desconhecido: ${filtro}`)
      saida[linha + x] = (filtrado[entrada + x] + previsto) & 255
    }
  }
  return saida
}

/**
 * Lê um PNG e devolve os pontos em RGBA (4 bytes por ponto, linha a linha).
 * @param {Buffer} arquivo
 * @returns {{largura: number, altura: number, tipoDeCor: number, bits: number, rgba: Buffer, pedacosDeCor: {tipo: string, dados: Buffer}[]}}
 */
export function lerPng(arquivo) {
  if (!arquivo.subarray(0, 8).equals(ASSINATURA)) throw new Error('O arquivo não é um PNG')
  let cabeca = null
  let paleta = null
  let transparencia = null
  const comprimido = []
  const pedacosDeCor = []
  for (let p = 8; p < arquivo.length; ) {
    const tamanho = arquivo.readUInt32BE(p)
    const tipo = arquivo.toString('latin1', p + 4, p + 8)
    const dados = arquivo.subarray(p + 8, p + 8 + tamanho)
    if (tipo === 'IHDR') cabeca = dados
    else if (tipo === 'PLTE') paleta = dados
    else if (tipo === 'tRNS') transparencia = dados
    else if (tipo === 'IDAT') comprimido.push(dados)
    else if (PEDACOS_DE_COR.has(tipo)) pedacosDeCor.push({ tipo, dados: Buffer.from(dados) })
    p += 12 + tamanho
  }
  if (!cabeca) throw new Error('PNG sem cabeçalho')
  const largura = cabeca.readUInt32BE(0)
  const altura = cabeca.readUInt32BE(4)
  const bits = cabeca[8]
  const tipoDeCor = cabeca[9]
  if (cabeca[12] !== 0) throw new Error('PNG entrelaçado: este script não lê')
  const canais = { 0: 1, 2: 3, 3: 1, 6: 4 }[tipoDeCor]
  if (!canais || (tipoDeCor !== 3 && bits !== 8) || ![1, 2, 4, 8].includes(bits)) {
    throw new Error(`PNG de tipo ${tipoDeCor} com ${bits} bits: este script não lê`)
  }
  if (transparencia && tipoDeCor !== 3) throw new Error('PNG com cor transparente fora da paleta: este script não lê')
  if (tipoDeCor === 3 && !paleta) throw new Error('PNG de paleta sem a paleta')
  const bytesPorLinha = Math.ceil((largura * canais * bits) / 8)
  const pontos = desfiltrar(inflateSync(Buffer.concat(comprimido)), altura, bytesPorLinha, Math.max(1, (canais * bits) >> 3))

  const rgba = Buffer.alloc(largura * altura * 4)
  for (let y = 0; y < altura; y++) {
    for (let x = 0; x < largura; x++) {
      const destino = (y * largura + x) * 4
      if (tipoDeCor === 3) {
        const byte = pontos[y * bytesPorLinha + ((x * bits) >> 3)]
        const indice = bits === 8 ? byte : (byte >> (8 - bits - ((x * bits) & 7))) & ((1 << bits) - 1)
        if (indice * 3 + 2 >= paleta.length) throw new Error('PNG de paleta com índice fora da paleta')
        rgba[destino] = paleta[indice * 3]
        rgba[destino + 1] = paleta[indice * 3 + 1]
        rgba[destino + 2] = paleta[indice * 3 + 2]
        rgba[destino + 3] = transparencia && indice < transparencia.length ? transparencia[indice] : 255
        continue
      }
      const origem = y * bytesPorLinha + x * canais
      rgba[destino] = pontos[origem]
      rgba[destino + 1] = tipoDeCor === 0 ? pontos[origem] : pontos[origem + 1]
      rgba[destino + 2] = tipoDeCor === 0 ? pontos[origem] : pontos[origem + 2]
      rgba[destino + 3] = tipoDeCor === 6 ? pontos[origem + 3] : 255
    }
  }
  return { largura, altura, tipoDeCor, bits, rgba, pedacosDeCor }
}

/**
 * Grava os pontos RGBA como PNG de paleta, com 1, 2, 4 ou 8 bits por ponto conforme o número de cores.
 * @returns {Buffer | null} o arquivo, ou null se a imagem tem mais de 256 cores
 */
export function gravarPngDePaleta({ largura, altura, rgba, pedacosDeCor = [] }) {
  const contagem = new Map()
  for (let p = 0; p < rgba.length; p += 4) {
    const cor = rgba.readUInt32BE(p)
    contagem.set(cor, (contagem.get(cor) ?? 0) + 1)
    if (contagem.size > 256) return null
  }
  // ordem fixa, para o mesmo desenho dar sempre o mesmo arquivo: as cores com transparência primeiro
  // (a lista de transparências pode parar na última delas), depois da mais usada para a menos usada
  const opaca = (cor) => (cor & 255) === 255
  const cores = [...contagem.keys()].sort((a, b) => opaca(a) - opaca(b) || contagem.get(b) - contagem.get(a) || a - b)
  const indiceDaCor = new Map(cores.map((cor, i) => [cor, i]))
  const bits = cores.length <= 2 ? 1 : cores.length <= 4 ? 2 : cores.length <= 16 ? 4 : 8

  const bytesPorLinha = Math.ceil((largura * bits) / 8)
  const linhas = Buffer.alloc((bytesPorLinha + 1) * altura) // o byte do filtro de cada linha fica 0 (sem filtro)
  for (let y = 0; y < altura; y++) {
    const inicio = y * (bytesPorLinha + 1) + 1
    for (let x = 0; x < largura; x++) {
      const indice = indiceDaCor.get(rgba.readUInt32BE((y * largura + x) * 4))
      if (bits === 8) linhas[inicio + x] = indice
      else linhas[inicio + ((x * bits) >> 3)] |= indice << (8 - bits - ((x * bits) & 7))
    }
  }
  // duas estratégias do zlib, fica a menor
  const comprimido = [constants.Z_DEFAULT_STRATEGY, constants.Z_FILTERED]
    .map((strategy) => deflateSync(linhas, { level: 9, memLevel: 9, strategy }))
    .reduce((a, b) => (b.length < a.length ? b : a))

  const cabeca = Buffer.alloc(13)
  cabeca.writeUInt32BE(largura, 0)
  cabeca.writeUInt32BE(altura, 4)
  cabeca[8] = bits
  cabeca[9] = 3 // cor por paleta
  const paleta = Buffer.from(cores.flatMap((cor) => [cor >>> 24, (cor >>> 16) & 255, (cor >>> 8) & 255]))
  const comTransparencia = cores.filter((cor) => !opaca(cor))
  return Buffer.concat([
    ASSINATURA,
    pedaco('IHDR', cabeca),
    ...pedacosDeCor.map(({ tipo, dados }) => pedaco(tipo, dados)),
    pedaco('PLTE', paleta),
    ...(comTransparencia.length ? [pedaco('tRNS', Buffer.from(comTransparencia.map((cor) => cor & 255)))] : []),
    pedaco('IDAT', comprimido),
    pedaco('IEND', Buffer.alloc(0)),
  ])
}

/**
 * O PNG de paleta equivalente, já conferido ponto a ponto contra o original.
 * @returns {Buffer | null} null se a imagem tem mais de 256 cores
 */
export function compactar(arquivo) {
  const original = lerPng(arquivo)
  const novo = gravarPngDePaleta(original)
  if (!novo) return null
  const relido = lerPng(novo)
  if (relido.largura !== original.largura || relido.altura !== original.altura || !relido.rgba.equals(original.rgba)) {
    throw new Error('O arquivo novo não tem os mesmos pontos do original: nada foi gravado')
  }
  return novo
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..')
  const caminho = process.argv[2] ?? join(RAIZ, 'public', 'dados', 'combustivel', 'visao.png')
  const antes = readFileSync(caminho)
  const depois = compactar(antes)
  if (!depois) {
    console.log(`${caminho}: mais de 256 cores, fica como está`)
  } else if (depois.length >= antes.length) {
    console.log(`${caminho}: já está no menor tamanho (${antes.length} bytes)`)
  } else {
    writeFileSync(caminho, depois)
    console.log(`${caminho}: ${antes.length} -> ${depois.length} bytes, os mesmos pontos`)
  }
}
