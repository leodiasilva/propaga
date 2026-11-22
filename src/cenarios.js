// Cenários da projeção: o provável, variações dentro do erro típico da
// previsão do tempo (da ordem de 20% no vento e 20 graus na direção) e um fogo
// mais rápido que o típico calibrado. O "pior caso" é tudo o que algum
// cenário alcança.
//
// O fogo mais rápido vem do espalhamento medido nos incêndios reais
// (scripts/calibracao/espalhamento.mjs): só o tempo não basta, porque o erro
// do motor é maior que o da previsão. Com ×2 e a mata queimando pela borda,
// o pior caso alcança o avanço observado em 81% dos casos de treino e 87% dos
// de teste, com a mata automática pelos dias sem chuva (o padrão da tela).
// Medido de novo em 22/11, depois da meia-vida: o provável é o fogo típico,
// que enfraquece com as horas; as cinco variações do pior caso são fogo livre,
// sem enfraquecimento, e a cobertura ficou nos mesmos 81% e 87%. Com a
// variante I (meia-vida de 1,2 h e velocidades calibradas juntas), 84% no
// treino e 90% no teste.
// Aumentar só o vento e a umidade, mesmo com o triplo das amplitudes, cobria
// 75% do treino e quase nada mudava na mata.

import { CLASSE } from './motor/parametros.js'

export const VARIACOES = Object.freeze([
  // o provável é o fogo típico: o único cenário com o enfraquecimento (meia-vida)
  { nome: 'provável', vento: 1, giro: 0, umidade: 1, tipico: true },
  { nome: 'vento mais forte e ar mais seco', vento: 1.25, giro: 0, umidade: 0.85 },
  { nome: 'vento girando à esquerda', vento: 1.1, giro: -20, umidade: 0.9 },
  { nome: 'vento girando à direita', vento: 1.1, giro: 20, umidade: 0.9 },
  { nome: 'vento mais fraco', vento: 0.8, giro: 0, umidade: 1.1 },
  // a mata queima pela borda mesmo depois de chuva: 11% do fogo em mata visto
  // pelo satélite aparece em dia de chuva. 15% é a umidade da calibração.
  { nome: 'fogo duas vezes mais rápido que o típico', vento: 1, giro: 0, umidade: 1, velocidade: 2, mataSeca: 15, linhasNaoSeguram: true },
])

/**
 * Ajustes do motor para uma variação: `velocidade` multiplica a velocidade de
 * todas as classes (o fogo mais rápido que o típico calibrado). Não faz
 * queimar o que não queima: a mata úmida continua parada.
 */
export function ajustesDaVariacao(ajustes = {}, variacao) {
  const fator = variacao.velocidade ?? 1
  // só o provável é o fogo típico, que enfraquece com as horas; as variações
  // que formam o pior caso são fogo livre e seguem fortes
  if (!variacao.tipico && ajustes.decaimento) {
    const { decaimento, ...resto } = ajustes
    return ajustesDaVariacao(resto, variacao)
  }
  // no fogo mais rápido, estradas e rios não seguram: o fogo pode saltar
  if (variacao.linhasNaoSeguram && ajustes.linhas) {
    const { linhas, ...resto } = ajustes
    return ajustesDaVariacao(resto, { ...variacao, linhasNaoSeguram: false })
  }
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
    // `mataSeca`: a serrapilheira fica no máximo nesse valor (a mata queima pela borda)
    ...(variacao.mataSeca != null && c.umidadeSerrapilheira != null
      ? { umidadeSerrapilheira: Math.min(c.umidadeSerrapilheira, variacao.mataSeca) }
      : {}),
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
