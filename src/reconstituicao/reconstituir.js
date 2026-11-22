// A reconstituição de um incêndio passado, de ponta a ponta e sem entrada e
// saída: o que a tela e o script de linha de comando chamam. Reúne o domínio,
// a corrida a cada passagem e as medidas.

import { corridaPorPassagem } from './corrida.js'
import { dominioDoEvento } from './dominio.js'
import { medir } from './medidas.js'
import { observacaoDeCadaCelula } from './observado.js'

/** Cura do capim (%) da estação seca; a mesma da tela de projeção (src/main.js). */
export const CURA_DO_CAPIM = 95

/**
 * @param {object} p
 * @param {object[]} p.observacoes de `agruparObservacoes`
 * @param {object} p.janela de `escolherJanela`
 * @param {Uint8Array} p.classes combustível da janela
 * @param {Float32Array} [p.elevacao]
 * @param {object[]} p.climas de `climasDoPassado`, cobrindo o evento
 * @param {object} [p.ajustes] os de `src/motor/calibracao.json`
 * @param {object[]} [p.cicatriz] geometrias da cicatriz de imagem, quando houver
 * @param {{id: string, rotulo: string}} [p.fonteDaCicatriz]
 */
export function reconstituir({ observacoes, janela, classes, elevacao, climas, ajustes, cicatriz = null, fonteDaCicatriz = null }) {
  const dominio = dominioDoEvento({ observacoes, janela, cicatriz, fonteDaCicatriz })
  const segmentos = corridaPorPassagem({ observacoes, janela, classes, elevacao, climas, dominio, ajustes })
  const observada = observacaoDeCadaCelula(observacoes, janela, dominio)
  return { dominio, segmentos, observada, medidas: medir({ segmentos, observacoes, observada }) }
}
