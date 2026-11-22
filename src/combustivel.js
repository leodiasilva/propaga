// Leitura da grade de combustível, publicada em blocos PNG em tons de cinza
// (ver scripts/preparar_combustivel.py). Cada pixel vale classe * passoCinza.

/** Blocos que uma janela de n x n células, a partir de (col0, lin0), toca. */
export function blocosDaJanela(meta, col0, lin0, n) {
  const b = meta.bloco
  const blocos = []
  const bc0 = Math.max(0, Math.floor(col0 / b))
  const bl0 = Math.max(0, Math.floor(lin0 / b))
  const bc1 = Math.min(Math.ceil(meta.colunas / b) - 1, Math.floor((col0 + n - 1) / b))
  const bl1 = Math.min(Math.ceil(meta.linhas / b) - 1, Math.floor((lin0 + n - 1) / b))
  for (let bl = bl0; bl <= bl1; bl++) for (let bc = bc0; bc <= bc1; bc++) blocos.push({ bc, bl })
  return blocos
}

export const chaveDoBloco = ({ bc, bl }) => `c${bc}_l${bl}`

/**
 * Monta as classes de uma janela a partir dos blocos já carregados.
 * O que cai fora da grade, ou num bloco ausente, fica como "não queima" (0).
 * @param {Map<string, Uint8Array>} blocos chave -> classes do bloco
 */
export function montarJanela(meta, col0, lin0, n, blocos) {
  const b = meta.bloco
  const classes = new Uint8Array(n * n)
  for (const bloco of blocosDaJanela(meta, col0, lin0, n)) {
    const dados = blocos.get(chaveDoBloco(bloco))
    if (!dados) continue
    const colBloco = bloco.bc * b
    const linBloco = bloco.bl * b
    const c0 = Math.max(col0, colBloco)
    const c1 = Math.min(col0 + n, colBloco + b)
    const l0 = Math.max(lin0, linBloco)
    const l1 = Math.min(lin0 + n, linBloco + b)
    for (let lin = l0; lin < l1; lin++) {
      const origem = (lin - linBloco) * b + (c0 - colBloco)
      classes.set(dados.subarray(origem, origem + (c1 - c0)), (lin - lin0) * n + (c0 - col0))
    }
  }
  return classes
}

// sem resposta nesse tempo, a busca do bloco desiste (e não fica guardada)
const TEMPO_LIMITE_MS = 20_000
const cache = new Map()

async function carregarBloco(meta, base, bloco) {
  const chave = chaveDoBloco(bloco)
  if (!cache.has(chave)) {
    cache.set(
      chave,
      (async () => {
        const resposta = await fetch(`${base}${chave}.png`, { signal: AbortSignal.timeout(TEMPO_LIMITE_MS) })
        // bloco ausente: 404, ou o index.html que alguns servidores devolvem com status 200
        if (resposta.status === 404) return null
        // outro status de erro (5xx, 429) é falha de rede: lança e não fica guardado
        if (!resposta.ok) throw new Error(`O servidor respondeu ${resposta.status} ao bloco ${chave} do combustível`)
        if (!(resposta.headers.get('content-type') ?? '').startsWith('image/')) return null
        const imagem = await createImageBitmap(await resposta.blob(), { colorSpaceConversion: 'none' }).catch(() => null)
        if (!imagem) return null // não decodificou: também conta como ausente
        const canvas = document.createElement('canvas')
        canvas.width = imagem.width
        canvas.height = imagem.height
        const ctx = canvas.getContext('2d', { willReadFrequently: true })
        ctx.drawImage(imagem, 0, 0)
        const px = ctx.getImageData(0, 0, imagem.width, imagem.height).data
        const classes = new Uint8Array(imagem.width * imagem.height)
        for (let i = 0; i < classes.length; i++) classes[i] = Math.round(px[i * 4] / meta.passoCinza)
        return classes
      })().catch((erro) => {
        // estouro do tempo-limite: a tela dos incêndios passados mostra a mensagem do erro, então ela vai em português
        throw erro?.name === 'TimeoutError' ? new Error('O mapa de combustível demorou demais para carregar. Tente de novo.') : erro
      }),
    )
    // erro de rede não fica guardado: a próxima simulação busca o bloco de novo
    cache.get(chave).catch(() => cache.delete(chave))
  }
  return cache.get(chave)
}

/** Carrega do servidor os blocos necessários e devolve as classes da janela. */
export async function carregarJanela(meta, base, col0, lin0, n) {
  const lista = blocosDaJanela(meta, col0, lin0, n)
  const dados = await Promise.all(lista.map((bloco) => carregarBloco(meta, base, bloco)))
  const blocos = new Map()
  lista.forEach((bloco, i) => dados[i] && blocos.set(chaveDoBloco(bloco), dados[i]))
  return montarJanela(meta, col0, lin0, n, blocos)
}
