// Medida agregada da reconstituição: em vez de mostrar só os casos bons, uma
// amostra sorteada (com semente fixa) de eventos do catálogo e a distribuição
// das medidas nela. Funções puras; o script que roda os eventos está em
// scripts/reconstituicao/medida_agregada.mjs.

const CHAVES = ['erroDeHoraMedianaHoras', 'acertoDaOrdem', 'razaoDeVelocidade', 'alcance']

/** Gerador pseudoaleatório pequeno e reprodutível (mulberry32). */
function gerador(semente) {
  let a = semente >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * `n` itens sorteados sem repetição, sempre os mesmos para a mesma semente.
 * Não altera a lista recebida.
 */
export function sortear(itens, n, semente) {
  const sorteio = gerador(semente)
  const lista = [...itens]
  for (let i = lista.length - 1; i > 0; i--) {
    const j = Math.floor(sorteio() * (i + 1))
    ;[lista[i], lista[j]] = [lista[j], lista[i]]
  }
  return lista.slice(0, n)
}

/** Quantil `q` (0 a 1) por interpolação linear; ignora o que não é número. null sem nada. */
export function quantil(valores, q) {
  const v = valores.filter((x) => typeof x === 'number' && Number.isFinite(x)).sort((a, b) => a - b)
  if (v.length === 0) return null
  const posicao = q * (v.length - 1)
  const baixo = Math.floor(posicao)
  const alto = Math.ceil(posicao)
  return v[baixo] + (v[alto] - v[baixo]) * (posicao - baixo)
}

const distribuicao = (valores) => ({
  n: valores.filter((x) => typeof x === 'number' && Number.isFinite(x)).length,
  mediana: quantil(valores, 0.5),
  p25: quantil(valores, 0.25),
  p75: quantil(valores, 0.75),
})

/**
 * Distribuição das medidas de cada leitura e quantos eventos têm o fogo real
 * entre o fogo típico e o livre (razão de velocidade de um lado e do outro de 1).
 * @param {{leituras: {tipico: {medidas: object}, livre: {medidas: object}}}[]} resultados saídas de `rodarEvento`
 */
export function resumirAgregada(resultados) {
  const medidas = {}
  for (const leitura of ['tipico', 'livre']) {
    medidas[leitura] = Object.fromEntries(
      CHAVES.map((chave) => [chave, distribuicao(resultados.map((r) => r.leituras[leitura].medidas[chave]))]),
    )
  }
  let n = 0
  let entre = 0
  for (const r of resultados) {
    const a = r.leituras.tipico.medidas.razaoDeVelocidade
    const b = r.leituras.livre.medidas.razaoDeVelocidade
    if (![a, b].every((x) => typeof x === 'number' && Number.isFinite(x))) continue
    n++
    if (Math.min(a, b) <= 1 && 1 <= Math.max(a, b)) entre++
  }
  return { eventos: resultados.length, medidas, entreAsDuas: { n, eventos: entre, fracao: n ? entre / n : null } }
}
