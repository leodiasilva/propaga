// "Usar minha localização": pede a posição ao navegador, uma vez, e só quando a
// pessoa toca no botão. A posição não é guardada (nem localStorage, nem cookie,
// nem log) e não vai para servidor nosso, porque não existe: ela vira a origem
// de uma simulação, pelo mesmo caminho de um clique no mapa.

import { dentroDaCaixa } from './regiao.js'

export const TEMPO_LIMITE_MS = 15_000

export const MENSAGENS = Object.freeze({
  'sem-suporte': 'Este navegador não informa a localização. Toque no mapa para escolher o ponto.',
  negada: 'A localização não foi autorizada. Libere nas permissões do navegador ou toque no mapa para escolher o ponto.',
  indisponivel: 'O aparelho não conseguiu descobrir onde você está. Toque no mapa para escolher o ponto.',
  tempo: 'A localização demorou demais para responder. Tente de novo ou toque no mapa para escolher o ponto.',
  fora: 'Você está fora de Roraima, e o Propaga só simula dentro do estado. Toque no mapa para escolher um ponto.',
})

// os códigos de GeolocationPositionError
const MOTIVO_DO_CODIGO = { 1: 'negada', 2: 'indisponivel', 3: 'tempo' }

function falha(motivo) {
  const erro = new Error(MENSAGENS[motivo])
  erro.motivo = motivo
  return erro
}

/**
 * A posição do aparelho, numa Promise com tempo-limite próprio (há navegador
 * que espera para sempre enquanto a pergunta da permissão fica aberta).
 * @param {object} [p]
 * @param {Geolocation} [p.geo] para os testes; por padrão, a do navegador
 * @param {number} [p.tempoLimiteMs]
 * @returns {Promise<{lon: number, lat: number}>} rejeita com um erro com `motivo` e mensagem pronta
 */
export function pedirPosicao({ geo = globalThis.navigator?.geolocation, tempoLimiteMs = TEMPO_LIMITE_MS } = {}) {
  return new Promise((resolver, rejeitar) => {
    if (!geo?.getCurrentPosition) return rejeitar(falha('sem-suporte'))
    const relogio = setTimeout(() => rejeitar(falha('tempo')), tempoLimiteMs)
    geo.getCurrentPosition(
      (posicao) => {
        clearTimeout(relogio)
        const { longitude: lon, latitude: lat } = posicao?.coords ?? {}
        if (Number.isFinite(lon) && Number.isFinite(lat)) resolver({ lon, lat })
        else rejeitar(falha('indisponivel'))
      },
      (erro) => {
        clearTimeout(relogio)
        rejeitar(falha(MOTIVO_DO_CODIGO[erro?.code] ?? 'indisponivel'))
      },
      { enableHighAccuracy: true, timeout: tempoLimiteMs, maximumAge: 0 },
    )
  })
}

/**
 * Pede a posição e confere se ela cai dentro de Roraima. Nunca lança.
 * @param {object} [p]
 * @param {((lon: number, lat: number) => boolean)|null} [p.dentro] o teste pelo contorno do estado
 *   (criarDentroDoEstado, em src/regiao.js); sem ele, vale a caixa envolvente
 * @returns {Promise<{ok: true, ponto: {lon: number, lat: number}} | {ok: false, motivo: string, mensagem: string}>}
 */
export async function localizarEmRoraima({ dentro = null, ...opcoes } = {}) {
  try {
    const ponto = await pedirPosicao(opcoes)
    const cai = dentro ? dentro(ponto.lon, ponto.lat) : dentroDaCaixa(ponto.lon, ponto.lat)
    if (!cai) return { ok: false, motivo: 'fora', mensagem: MENSAGENS.fora }
    return { ok: true, ponto }
  } catch (erro) {
    const motivo = erro?.motivo ?? 'indisponivel'
    return { ok: false, motivo, mensagem: MENSAGENS[motivo] }
  }
}
