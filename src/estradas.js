// Estradas e rios na grade da simulação. Uma vicinal de terra tem de 6 a 12 m
// de largura e um igarapé, poucos metros: os dois somem dentro da célula de
// 111 m do combustível. Aqui eles voltam como um código por célula, para o
// motor cobrar o atrito de atravessá-los (ajustes.linhas em propagacao.js).
// O estudo que mede quanto cada tipo segura o fogo está em
// docs/pesquisa/barreiras.md.

/** Códigos das linhas, do que menos segura ao que mais segura. */
export const LINHA = Object.freeze({
  VICINAL: 1,
  REVESTIMENTO_PRIMARIO: 2,
  PAVIMENTADA: 3,
  IGARAPE: 4,
  RIO_MEDIO: 5,
  RIO_GRANDE: 6,
})

/**
 * Código de uma rodovia do SIGGARR pelo revestimento, o mais perto da largura
 * que ele informa: pavimentada, revestimento primário (cascalho) ou vicinal
 * (revestimento desconhecido). Sem o revestimento, pelo tipo.
 */
export function codigoDaRodovia(propriedades) {
  const revestimento = (propriedades?.revestimento ?? '').toLowerCase()
  if (revestimento.startsWith('pavimentad')) return LINHA.PAVIMENTADA
  if (revestimento.includes('prim')) return LINHA.REVESTIMENTO_PRIMARIO
  const tipo = propriedades?.tipo ?? ''
  if (tipo.includes('federal')) return LINHA.PAVIMENTADA
  if (tipo.includes('estadual')) return LINHA.REVESTIMENTO_PRIMARIO
  return LINHA.VICINAL
}

/** Código de um rio da base da ANA pela área de drenagem a montante (km²). */
export function codigoDoRio(propriedades) {
  const area = propriedades?.nuareamont ?? 0
  if (area < 300) return LINHA.IGARAPE
  if (area < 3000) return LINHA.RIO_MEDIO
  return LINHA.RIO_GRANDE
}

/**
 * Marca as células por onde passa alguma linha, com o código dela; onde
 * passam duas, fica o código maior (a que mais segura).
 * @param {object[]} feicoes linhas GeoJSON (LineString ou MultiLineString)
 * @param {{oeste: number, norte: number, celulaGraus: number, n: number}} janela
 * @param {(propriedades: object) => number} [codigoDe] código de cada feição (1 por padrão)
 * @param {Uint8Array} [grade] grade para somar a outra camada
 * @returns {Uint8Array|null} null se nenhuma linha cruza a janela
 */
export function rasterizarLinhas(feicoes, { oeste, norte, celulaGraus: g, n }, codigoDe = () => 1, grade = null) {
  const leste = oeste + n * g
  const sul = norte - n * g
  const marcas = grade ?? new Uint8Array(n * n)
  let alguma = Boolean(grade)
  const passo = g / 3
  for (const feicao of feicoes) {
    const geo = feicao.geometry
    const linhas = geo?.type === 'LineString' ? [geo.coordinates] : geo?.type === 'MultiLineString' ? geo.coordinates : []
    const codigo = codigoDe(feicao.properties)
    for (const linha of linhas) {
      for (let i = 1; i < linha.length; i++) {
        const [x0, y0] = linha[i - 1]
        const [x1, y1] = linha[i]
        // trecho fora da janela: pula sem amostrar
        if (Math.max(x0, x1) < oeste || Math.min(x0, x1) > leste || Math.max(y0, y1) < sul || Math.min(y0, y1) > norte) continue
        const passos = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / passo))
        for (let k = 0; k <= passos; k++) {
          const col = Math.floor((x0 + ((x1 - x0) * k) / passos - oeste) / g)
          const lin = Math.floor((norte - (y0 + ((y1 - y0) * k) / passos)) / g)
          if (col < 0 || col >= n || lin < 0 || lin >= n) continue
          const i2 = lin * n + col
          if (codigo > marcas[i2]) marcas[i2] = codigo
          alguma = true
        }
      }
    }
  }
  return alguma ? marcas : null
}

/** Estradas e rios juntos numa grade só. */
export function linhasDaJanela({ rodovias = [], rios = [] }, janela) {
  const grade = rasterizarLinhas(rodovias, janela, codigoDaRodovia)
  return rasterizarLinhas(rios, janela, codigoDoRio, grade)
}

// compatível com o nome antigo
export const rasterizarEstradas = (feicoes, janela) => rasterizarLinhas(feicoes, janela)
