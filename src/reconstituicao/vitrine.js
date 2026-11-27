// Os eventos de vitrine da reconstituição: os que passaram na regra da ADR 0006
// (imagem de satélite limpa antes e depois do fogo) e têm a cicatriz derivada
// publicada em `public/dados/reconstituicao/cicatrizes/` (scripts/reconstituicao/montar_vitrine.py).

const PASTA = 'dados/reconstituicao/'

async function lerJson(url, buscar, quando) {
  const resposta = await buscar(url)
  if (!resposta.ok) throw new Error(`Não foi possível carregar ${quando} (${resposta.status})`)
  return resposta.json()
}

/**
 * @param {string} base prefixo do site, com barra no fim (`import.meta.env.BASE_URL`)
 * @param {typeof fetch} [buscar] para teste
 * @returns {Promise<{eventos: object[], ids: Set<number>}>}
 */
export async function buscarVitrine(base, buscar = fetch) {
  const vitrine = await lerJson(`${base}${PASTA}vitrine.json`, buscar, 'a vitrine de eventos')
  if (!Array.isArray(vitrine?.eventos)) throw new Error('O arquivo não é uma vitrine de eventos')
  return { eventos: vitrine.eventos, ids: new Set(vitrine.eventos.map((e) => e.id)) }
}

/**
 * Os dados guardados de um evento da vitrine (passagens, vento e chuva), para
 * reconstituir sem o Censipam nem o Open-Meteo. Formato em `pacote.js`.
 * @returns {Promise<object>} o pacote, como gravado por scripts/reconstituicao/montar_pacotes.mjs
 */
export async function buscarPacote(base, id, buscar = fetch) {
  if (!/^\d{1,12}$/.test(String(id))) throw new Error('ID de evento inválido')
  const pacote = await lerJson(`${base}${PASTA}pacotes/${id}.json`, buscar, 'os dados guardados do evento')
  if (Number(pacote?.id) !== Number(id)) throw new Error('O arquivo não é o pacote deste evento')
  return pacote
}

/**
 * A cicatriz de um evento da vitrine.
 * @returns {Promise<{geometrias: object[], propriedades: object}>}
 */
export async function buscarCicatriz(base, id, buscar = fetch) {
  if (!/^\d{1,12}$/.test(String(id))) throw new Error('ID de evento inválido')
  const geojson = await lerJson(`${base}${PASTA}cicatrizes/${id}.geojson`, buscar, 'a cicatriz do evento')
  const feicoes = (geojson?.features ?? []).filter((f) => f.geometry)
  if (feicoes.length === 0) throw new Error('O pacote não traz a cicatriz do evento')
  return { geometrias: feicoes.map((f) => f.geometry), propriedades: feicoes[0].properties ?? {} }
}

/**
 * A imagem de satélite de depois do fogo de cada evento da vitrine: um recorte do
 * Sentinel-2 em falsa cor (scripts/reconstituicao/montar_imagens.py), para o mapa
 * mostrar a área queimada como o satélite a viu.
 * @returns {Promise<Map<number, {url: string, data: string, cantos: number[][]}>>} por id do evento
 */
export async function buscarImagens(base, buscar = fetch) {
  const indice = await lerJson(`${base}${PASTA}imagens/indice.json`, buscar, 'as imagens de satélite da vitrine')
  const imagens = new Map()
  for (const [id, imagem] of Object.entries(indice?.imagens ?? {})) {
    // só arquivo da própria pasta e recorte com os quatro cantos
    if (!/^\d{1,12}\.jpg$/.test(imagem?.arquivo ?? '') || imagem.cantos?.length !== 4) continue
    imagens.set(Number(id), { url: `${base}${PASTA}imagens/${imagem.arquivo}`, data: imagem.data, cantos: imagem.cantos })
  }
  return imagens
}

/**
 * A ordem em que a vitrine aparece na tela: os incêndios do ano mais recente
 * primeiro e, dentro de cada ano, do maior para o menor.
 * @param {{id: number, inicio: string, ha: number}[]} eventos `inicio` em 'AAAA-MM-DD'
 */
export function ordenarVitrine(eventos) {
  const ano = (e) => Number(String(e.inicio).slice(0, 4))
  return [...eventos].sort((a, b) => ano(b) - ano(a) || b.ha - a.ha)
}
