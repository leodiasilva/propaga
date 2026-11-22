// Por onde o fogo pode andar na reconstituição, e de que fonte vem essa forma.

import { CLASSE } from '../motor/parametros.js'
import { celulasDasGeometrias } from '../rasterizar.js'

export const FONTES = Object.freeze({
  AREA_INFLUENCIA: { id: 'area-de-influencia', rotulo: 'Área de influência (Censipam)' },
  SENTINEL2: { id: 'sentinel-2', rotulo: 'Cicatriz de satélite (Sentinel-2)' },
  MAPBIOMAS: { id: 'mapbiomas', rotulo: 'Cicatriz mensal (MapBiomas)' },
})

const indices = (geometrias, janela) =>
  new Set(celulasDasGeometrias(geometrias, janela).map(({ col, lin }) => lin * janela.n + col))

/** Dilata um conjunto de células por um disco de `raio` células. */
function dilatar(celulas, n, raio) {
  const saida = new Set()
  for (const i of celulas) {
    const c = i % n
    const l = (i - c) / n
    for (let dl = -raio; dl <= raio; dl++) {
      for (let dc = -raio; dc <= raio; dc++) {
        if (dc * dc + dl * dl > raio * raio) continue
        const c2 = c + dc
        const l2 = l + dl
        if (c2 >= 0 && c2 < n && l2 >= 0 && l2 < n) saida.add(l2 * n + c2)
      }
    }
  }
  return saida
}

/**
 * @param {object} p
 * @param {{geometria: object|null}[]} p.observacoes em ordem de tempo
 *   (a área de influência é a união delas)
 * @param {{oeste: number, norte: number, celulaGraus: number, n: number}} p.janela
 * @param {object[]|null} [p.cicatriz] geometrias da cicatriz de imagem
 * @param {{id: string, rotulo: string}|null} [p.fonteDaCicatriz]
 * @param {number} [p.folgaCelulas] até onde a cicatriz vale além da área de influência
 * @returns {{celulas: Set<number>, fonte: {id: string, rotulo: string}}}
 */
export function dominioDoEvento({ observacoes, janela, cicatriz = null, fonteDaCicatriz = null, folgaCelulas = 4 }) {
  // união de todas as observações: o perímetro acumulado só cresce, mas se o
  // serviço devolver um que encolhe, o que já queimou continua no domínio
  const influencia = indices(observacoes.map((o) => o.geometria).filter(Boolean), janela)
  let celulas = influencia
  let fonte = FONTES.AREA_INFLUENCIA
  if (cicatriz?.length) {
    const perto = dilatar(influencia, janela.n, folgaCelulas)
    celulas = new Set([...indices(cicatriz, janela)].filter((i) => perto.has(i)))
    fonte = fonteDaCicatriz ?? FONTES.SENTINEL2
  }
  if (celulas.size === 0) throw new Error('Domínio vazio')
  return { celulas, fonte }
}

/** Cópia das classes com `NAO_QUEIMA` em tudo o que está fora do domínio. */
export function aplicarDominio(classes, dominio, n) {
  const saida = new Uint8Array(n * n).fill(CLASSE.NAO_QUEIMA)
  for (const i of dominio.celulas) saida[i] = classes[i]
  return saida
}
