// Regra de exibição da camada de imagem de satélite recente (src/ui/imagem_satelite.js):
// na projeção ela vale sempre que ligada; em Incêndios passados, só quando a
// imagem é posterior ao início do evento e não é de muito depois do fim dele.

import { DIAS_DE_VALIDADE_DA_IMAGEM, imagemDoEvento, imagemPosteriorA, textoDaLegenda } from './imagem_satelite.js'

/**
 * @param {object} estado o que `criarImagemDeSatelite` informa
 * @param {{passado: boolean, evento?: {inicio: number, fim: number}|null}} modo `evento`: instantes (ms)
 *   da primeira e da última observação do evento aberto em Incêndios passados
 * @returns {{visivel: boolean, texto: string, aviso: string}} `aviso`: o que dizer em cima do mapa (e não só no painel de camadas)
 *   quando a camada está ligada mas o mapa está longe demais para ela aparecer
 */
export function regraDaImagem(estado, { passado, evento = null }, agora = Date.now()) {
  const regra = regraSemAviso(estado, { passado, evento }, agora)
  const aviso = estado.ligada && estado.longe && regra.visivel && !estado.indisponivel ? AVISO_DE_APROXIMAR : ''
  return { ...regra, aviso }
}

/** Ligada, mas o estado inteiro está na tela: sem aviso no mapa, ninguém sabe por que não aparece nada. */
export const AVISO_DE_APROXIMAR = 'Imagem de satélite ligada: aproxime o mapa para vê-la.'

function regraSemAviso(estado, { passado, evento }, agora) {
  const texto = textoDaLegenda(estado, agora)
  if (!passado || !evento || !estado.ligada || !estado.passagem) return { visivel: true, texto }
  if (imagemDoEvento(estado.passagem, evento)) return { visivel: true, texto }
  const motivo = imagemPosteriorA(estado.passagem, evento.inicio)
    ? `é de muito depois do evento (mais de ${DIAS_DE_VALIDADE_DA_IMAGEM} dias depois do fim)`
    : 'é anterior ao início do evento'
  return { visivel: false, texto: `${texto} Escondida em Incêndios passados: ${motivo}.` }
}
