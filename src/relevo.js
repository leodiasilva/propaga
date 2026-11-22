// Leitura da grade de altitude (TOPODATA), publicada em blocos PNG com a
// altitude codificada em RGB (ver scripts/preparar_relevo.py):
//   altitude = R * 256 + G; B = 255 onde há dado, 0 onde não há.

import { blocosDaJanela, chaveDoBloco } from './combustivel.js'

/** Decodifica os pixels RGBA de um bloco em altitudes (NaN sem dado). */
export function decodificarAltitude(px) {
  const altitudes = new Float32Array(px.length / 4)
  for (let i = 0; i < altitudes.length; i++) {
    const p = i * 4
    altitudes[i] = px[p + 2] >= 128 ? px[p] * 256 + px[p + 1] : Number.NaN
  }
  return altitudes
}

/** Monta a altitude de uma janela a partir dos blocos já carregados. */
export function montarAltitude(meta, col0, lin0, n, blocos) {
  const b = meta.bloco
  const saida = new Float32Array(n * n).fill(Number.NaN)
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
      saida.set(dados.subarray(origem, origem + (c1 - c0)), (lin - lin0) * n + (c0 - col0))
    }
  }
  return saida
}

// sem resposta nesse tempo, a busca do bloco desiste (e não fica guardada)
const TEMPO_LIMITE_MS = 20_000
const cache = new Map()

async function carregarBloco(base, bloco) {
  const chave = chaveDoBloco(bloco)
  if (!cache.has(chave)) {
    cache.set(
      chave,
      (async () => {
        const resposta = await fetch(`${base}${chave}.png`, { signal: AbortSignal.timeout(TEMPO_LIMITE_MS) })
        // bloco fora do Brasil: sem altitude (404, ou o index.html que alguns
        // servidores devolvem com status 200)
        if (resposta.status === 404) return null
        // outro status de erro (5xx, 429) é falha de rede: lança e não fica guardado
        if (!resposta.ok) throw new Error(`O servidor respondeu ${resposta.status} ao bloco ${chave} do relevo`)
        if (!(resposta.headers.get('content-type') ?? '').startsWith('image/')) return null
        const imagem = await createImageBitmap(await resposta.blob(), {
          colorSpaceConversion: 'none',
          premultiplyAlpha: 'none',
        }).catch(() => null)
        if (!imagem) return null // não decodificou: também conta como ausente
        const canvas = document.createElement('canvas')
        canvas.width = imagem.width
        canvas.height = imagem.height
        const ctx = canvas.getContext('2d', { willReadFrequently: true })
        ctx.drawImage(imagem, 0, 0)
        return decodificarAltitude(ctx.getImageData(0, 0, imagem.width, imagem.height).data)
      })().catch((erro) => {
        // estouro do tempo-limite: a tela dos incêndios passados mostra a mensagem do erro, então ela vai em português
        throw erro?.name === 'TimeoutError' ? new Error('O relevo demorou demais para carregar. Tente de novo.') : erro
      }),
    )
    // erro de rede não fica guardado: a próxima simulação busca o bloco de novo
    cache.get(chave).catch(() => cache.delete(chave))
  }
  return cache.get(chave)
}

/** Carrega do servidor os blocos de altitude que a janela toca. */
export async function carregarAltitude(meta, base, col0, lin0, n) {
  const lista = blocosDaJanela(meta, col0, lin0, n)
  const dados = await Promise.all(lista.map((bloco) => carregarBloco(base, bloco)))
  const blocos = new Map()
  lista.forEach((bloco, i) => dados[i] && blocos.set(chaveDoBloco(bloco), dados[i]))
  return montarAltitude(meta, col0, lin0, n, blocos)
}
