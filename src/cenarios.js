// Cenários da projeção: o provável, variações dentro do erro típico da
// previsão do tempo (da ordem de 20% no vento e 20 graus na direção) e um fogo
// mais rápido que o típico calibrado. O "pior caso" é tudo o que algum
// cenário alcança.
//
// O fogo mais rápido vem do espalhamento medido nos incêndios reais
// (scripts/calibracao/espalhamento.mjs): só o tempo não basta, porque o erro
// do motor é maior que o da previsão. Com ×2, o pior caso alcança o avanço
// observado em 80% dos casos de treino e 88% dos de teste. Aumentar só o
// vento e a umidade, mesmo com o triplo das amplitudes, cobria 75% do treino
// e quase nada mudava na mata.

import { CLASSE } from './motor/parametros.js'

export const VARIACOES = Object.freeze([
  { nome: 'provável', vento: 1, giro: 0, umidade: 1 },
  { nome: 'vento mais forte e ar mais seco', vento: 1.25, giro: 0, umidade: 0.85 },
  { nome: 'vento girando à esquerda', vento: 1.1, giro: -20, umidade: 0.9 },
  { nome: 'vento girando à direita', vento: 1.1, giro: 20, umidade: 0.9 },
  { nome: 'vento mais fraco', vento: 0.8, giro: 0, umidade: 1.1 },
  { nome: 'fogo duas vezes mais rápido que o típico', vento: 1, giro: 0, umidade: 1, velocidade: 2 },
])

/**
 * Ajustes do motor para uma variação: `velocidade` multiplica a velocidade de
 * todas as classes (o fogo mais rápido que o típico calibrado). Não faz
 * queimar o que não queima: a mata úmida continua parada.
 */
export function ajustesDaVariacao(ajustes = {}, variacao) {
  const fator = variacao.velocidade ?? 1
  if (fator === 1) return ajustes
  const velocidade = Object.fromEntries(
    Object.values(CLASSE).map((classe) => [classe, (ajustes.velocidade?.[classe] ?? 1) * fator]),
  )
  return { ...ajustes, velocidade }
}

/** Aplica uma variação a uma lista de climas horários. */
export function aplicarVariacao(climas, variacao) {
  return climas.map((c) => ({
    ...c,
    ventoKmh: c.ventoKmh * variacao.vento,
    ventoDe: (((c.ventoDe ?? 0) + variacao.giro) % 360 + 360) % 360,
    umidadeCapim: c.umidadeCapim * variacao.umidade,
  }))
}

/**
 * Junta os cenários: para cada célula, a menor hora de chegada entre todos.
 * É o envelope do pior caso.
 */
export function envelope(chegadas) {
  const saida = new Float64Array(chegadas[0].length).fill(Infinity)
  for (const chegada of chegadas) {
    for (let i = 0; i < saida.length; i++) if (chegada[i] < saida[i]) saida[i] = chegada[i]
  }
  return saida
}
