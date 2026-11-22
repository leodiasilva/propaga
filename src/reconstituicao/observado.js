// Em que observação cada célula do domínio apareceu no perímetro do evento.

import { celulasDasGeometrias } from '../rasterizar.js'

/**
 * Índice da primeira observação cujo perímetro contém a célula, só dentro do
 * domínio; -1 nas demais. O perímetro é acumulado, mas se algum encolher, a
 * célula fica com o índice da primeira que a continha. Observação sem
 * geometria é ignorada (o índice continua contando a posição na lista).
 * @returns {Int16Array} `n * n`, na ordem `lin * n + col`
 */
export function observacaoDeCadaCelula(observacoes, janela, dominio) {
  const saida = new Int16Array(janela.n * janela.n).fill(-1)
  observacoes.forEach((o, k) => {
    if (!o.geometria) return
    for (const { col, lin } of celulasDasGeometrias([o.geometria], janela)) {
      const i = lin * janela.n + col
      if (saida[i] === -1 && dominio.celulas.has(i)) saida[i] = k
    }
  })
  return saida
}

/**
 * Intervalo em que a observação `k` viu o fogo chegar: da observação anterior
 * a ela. A primeira não tem intervalo (é a ignição).
 * @returns {{de: number, ate: number}} tempos em ms
 */
export function intervaloDaObservacao(observacoes, k) {
  const ate = observacoes[k].tempo
  return { de: k === 0 ? ate : observacoes[k - 1].tempo, ate }
}
