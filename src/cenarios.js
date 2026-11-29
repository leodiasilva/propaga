// Cenários da projeção: o de referência, variações dentro do erro típico da
// previsão do tempo (da ordem de 20% no vento e 20 graus na direção) e um fogo
// mais rápido que o típico calibrado. Os "cenários adversos" são tudo o que algum
// cenário alcança.
//
// O fogo mais rápido vem do espalhamento medido nos incêndios reais
// (scripts/calibracao/espalhamento.mjs): só o tempo não basta, porque o erro
// do motor é maior que o da previsão. Com ×2 e a mata queimando pela borda,
// os cenários adversos alcançam o avanço observado em 81% dos casos de treino e 87% dos
// de teste, com a mata automática pelos dias sem chuva (o padrão da tela).
// A meia-vida (o fogo típico enfraquecendo com as horas) foi testada e não
// adotada na escolha final de 22/11 (docs/pesquisa/calibracao.md). Se um dia
// voltar, só o cenário de referência a leva: as variações dos cenários adversos são fogo
// livre. Nas secas de El Niño, os cenários adversos cobrem 80% (2023-24) e 94% (2026).
// Aumentar só o vento e a umidade, mesmo com o triplo das amplitudes, cobria
// 75% do treino e quase nada mudava na mata.

import { CLASSE } from './motor/parametros.js'

export const VARIACOES = Object.freeze([
  // o de referência usa os ajustes calibrados como estão. `tipico: true` marca o
  // único cenário que levaria um enfraquecimento com as horas (`ajustes.decaimento`)
  // se ele existisse; o motor adotado (variante B) não tem, e a marca fica sem efeito
  { nome: 'referência', vento: 1, giro: 0, umidade: 1, tipico: true },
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
  // se os ajustes tiverem enfraquecimento com as horas (meia-vida, testada e não
  // adotada), só o de referência o leva: as variações dos cenários adversos são fogo livre.
  // Com o motor adotado, sem `decaimento`, este trecho não age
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
 * É o envelope dos cenários adversos.
 */
export function envelope(chegadas) {
  const saida = new Float64Array(chegadas[0].length).fill(Infinity)
  for (const chegada of chegadas) {
    for (let i = 0; i < saida.length; i++) if (chegada[i] < saida[i]) saida[i] = chegada[i]
  }
  return saida
}
