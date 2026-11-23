// Regra de exibição da camada de imagem de satélite recente (src/ui/imagem_satelite.js):
// na projeção ela vale sempre que ligada; em Incêndios passados, só quando a
// imagem é posterior ao início do evento e não é de muito depois do fim dele.

import { DIAS_DE_VALIDADE_DA_IMAGEM, imagemDoEvento, imagemPosteriorA, textoDaLegenda } from './imagem_satelite.js'

/**
 * @param {object} estado o que `criarImagemDeSatelite` informa
 * @param {{passado: boolean, evento?: {inicio: number, fim: number}|null}} modo `evento`: instantes (ms)
 *   da primeira e da última observação do evento aberto em Incêndios passados
 * @returns {{visivel: boolean, texto: string}}
 */
export function regraDaImagem(estado, { passado, evento = null }, agora = Date.now()) {
  const texto = textoDaLegenda(estado, agora)
  if (!passado || !evento || !estado.ligada || !estado.passagem) return { visivel: true, texto }
  if (imagemDoEvento(estado.passagem, evento)) return { visivel: true, texto }
  const motivo = imagemPosteriorA(estado.passagem, evento.inicio)
    ? `é de muito depois do evento (mais de ${DIAS_DE_VALIDADE_DA_IMAGEM} dias depois do fim)`
    : 'é anterior ao início do evento'
  return { visivel: false, texto: `${texto} Escondida em Incêndios passados: ${motivo}.` }
}
