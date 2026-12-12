// Camada opcional "Risco de Fogo (INPE)": o Risco de Fogo observado do Programa
// Queimadas, recortado para Roraima por scripts/preparar_risco_fogo.py e
// publicado em public/dados/risco_fogo/ (uma imagem e um JSON com a data).
// É dado do INPE, não é modelo do Propaga, e é de um dia fixo: a tela sempre
// diz a data. Desligada por padrão; nada é baixado enquanto estiver desligada,
// e se o arquivo faltar o mapa segue sem ela.

import { escapar } from './ficha.js'

export const CREDITO_DO_RISCO = 'Risco de Fogo: Programa Queimadas, INPE'
const ID = 'risco-fogo'
const COR = /^#[0-9a-f]{6}$/i

/**
 * Confere o JSON publicado com a imagem; devolve null se faltar algo, para a
 * tela não mostrar uma camada sem data ou fora do lugar.
 * @returns {{data: string, imagem: string, cantos: number[][], classes: {nome: string, faixa: string, cor: string}[]}|null}
 */
export function lerInfoDoRisco(info) {
  if (!info || typeof info !== 'object') return null
  const { data, imagem, cantos, classes } = info
  if (typeof data !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(data) || Number.isNaN(Date.parse(data))) return null
  if (typeof imagem !== 'string' || !/^[\w.-]+\.png$/.test(imagem)) return null
  if (!Array.isArray(cantos) || cantos.length !== 4 || !cantos.every((c) => Array.isArray(c) && c.length === 2 && c.every(Number.isFinite))) return null
  if (!Array.isArray(classes) || classes.length === 0) return null
  if (!classes.every((c) => typeof c?.nome === 'string' && typeof c.faixa === 'string' && COR.test(c.cor))) return null
  return { data, imagem, cantos, classes }
}

/** "11/12/2026", a partir de "2026-12-11" (sem passar por fuso: é a data do produto do INPE). */
export function dataDoRisco(data) {
  const [ano, mes, dia] = data.split('-')
  return `${dia}/${mes}/${ano}`
}

/** Quantos dias inteiros separam a data do dado de hoje (0 = hoje, 1 = ontem). */
export function idadeDoRiscoEmDias(data, agora = new Date()) {
  const hoje = Date.UTC(agora.getFullYear(), agora.getMonth(), agora.getDate())
  return Math.round((hoje - Date.parse(`${data}T00:00:00Z`)) / 86_400_000)
}

/** A nota sob a chave da camada: de quem é o dado, de que dia é e que não é ao vivo. */
export function textoDoRisco(info, agora = new Date()) {
  const dias = idadeDoRiscoEmDias(info.data, agora)
  const idade = dias <= 0 ? 'de hoje' : dias === 1 ? 'de ontem' : `de ${dias} dias atrás`
  return `${CREDITO_DO_RISCO}. Risco observado em ${dataDoRisco(info.data)} (${idade}), calculado pelo INPE. Não é modelo do Propaga nem entra na projeção. É um retrato desse dia, não se atualiza sozinho.`
}

/** As classes do INPE, para a legenda do painel de camadas. */
export function htmlLegendaDoRisco(info) {
  return info.classes
    .map((c) => `<li><span class="amostra" style="background: ${escapar(c.cor)}"></span>${escapar(c.nome)} <span class="nota">(${escapar(c.faixa)})</span></li>`)
    .join('')
}

/**
 * Liga a caixa do painel de camadas à imagem no mapa.
 * @param {object} p
 * @param {import('maplibre-gl').Map} p.mapa
 * @param {HTMLInputElement|null} p.caixa
 * @param {HTMLElement|null} p.nota onde vai o texto com a data
 * @param {HTMLElement|null} p.legenda `<ul>` das classes
 * @param {string} p.base endereço da pasta public/dados/risco_fogo/
 * @param {() => string|undefined} [p.antesDe] id da camada acima da qual a imagem não deve ficar
 * @param {(url: string) => Promise<Response>} [p.buscar]
 */
export function criarCamadaDoRisco({ mapa, caixa, nota, legenda, base, antesDe = () => undefined, buscar = fetch }) {
  if (!caixa) return
  let pedido = null

  async function carregar() {
    const resposta = await buscar(`${base}risco_fogo.json`)
    if (!resposta.ok) throw new Error(`risco_fogo.json: ${resposta.status}`)
    const info = lerInfoDoRisco(await resposta.json())
    if (!info) throw new Error('risco_fogo.json fora do formato')
    mapa.addSource(ID, { type: 'image', url: `${base}${info.imagem}`, coordinates: info.cantos })
    const acima = antesDe()
    mapa.addLayer(
      { id: ID, type: 'raster', source: ID, paint: { 'raster-opacity': 0.6, 'raster-resampling': 'nearest', 'raster-fade-duration': 0 } },
      acima && mapa.getLayer(acima) ? acima : undefined,
    )
    // o MapLibre avisa de fonte ou camada recusada por evento, sem lançar erro: confere se entrou
    if (!mapa.getLayer(ID)) throw new Error('a camada do Risco de Fogo não entrou no mapa')
    if (nota) nota.textContent = textoDoRisco(info)
    if (legenda) {
      legenda.innerHTML = htmlLegendaDoRisco(info)
      legenda.hidden = false
    }
  }

  caixa.addEventListener('change', async () => {
    if (caixa.checked && !pedido) {
      if (nota) nota.textContent = 'Carregando o Risco de Fogo do INPE…'
      pedido = carregar().catch((erro) => {
        console.warn(erro)
        pedido = null // deixa tentar de novo
        caixa.checked = false
        if (nota) nota.textContent = 'Não foi possível carregar o Risco de Fogo do INPE agora. O resto do mapa segue igual.'
      })
    }
    await pedido
    if (mapa.getLayer(ID)) mapa.setLayoutProperty(ID, 'visibility', caixa.checked ? 'visible' : 'none')
    if (legenda && mapa.getLayer(ID)) legenda.hidden = !caixa.checked
  })
}
