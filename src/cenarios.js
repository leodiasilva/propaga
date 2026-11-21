// Cenários da projeção: o provável e variações dentro do erro típico da
// previsão do tempo. O "pior caso" é tudo o que algum cenário alcança.
//
// PROVISÓRIO: as amplitudes abaixo são o erro típico de previsão de vento a
// 10 m em curto prazo (da ordem de 20% na velocidade e 20 graus na direção) e
// serão substituídas pelo espalhamento medido na calibração.

export const VARIACOES = Object.freeze([
  { nome: 'provável', vento: 1, giro: 0, umidade: 1 },
  { nome: 'vento mais forte e ar mais seco', vento: 1.25, giro: 0, umidade: 0.85 },
  { nome: 'vento girando à esquerda', vento: 1.1, giro: -20, umidade: 0.9 },
  { nome: 'vento girando à direita', vento: 1.1, giro: 20, umidade: 0.9 },
  { nome: 'vento mais fraco', vento: 0.8, giro: 0, umidade: 1.1 },
])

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
