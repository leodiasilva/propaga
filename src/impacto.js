// O que está no caminho do fogo: cruza a hora de chegada simulada com as
// camadas de território (terras indígenas, unidades de conservação,
// localidades e rodovias) e estima o carbono do lavrado em risco.

import { dentroDoPoligono, poligonosDe } from './rasterizar.js'

// Carbono liberado por hectare de lavrado queimado em Roraima, conforme o tipo
// de savana (Barbosa e Fearnside, 2005): de 551 a 1.474 kg de carbono.
export const CARBONO_LAVRADO_KG_HA = Object.freeze({ minimo: 551, maximo: 1474 })

/**
 * @typedef {object} Simulacao
 * @property {Float64Array} chegada minutos até o fogo chegar a cada célula
 * @property {number} n lado da janela, em células
 * @property {number} oeste longitude da borda oeste da janela
 * @property {number} norte latitude da borda norte da janela
 * @property {number} celulaGraus lado da célula em graus
 * @property {number} celula lado da célula em metros
 * @property {number} horizonte minutos; o que chega depois disso não conta
 */

const colunaDe = (sim, lon) => Math.floor((lon - sim.oeste) / sim.celulaGraus)
const linhaDe = (sim, lat) => Math.floor((sim.norte - lat) / sim.celulaGraus)

/** Células atingidas até o horizonte e a caixa que as envolve, em graus. */
function atingidas(sim) {
  const celulas = []
  let c0 = Infinity
  let c1 = -Infinity
  let l0 = Infinity
  let l1 = -Infinity
  for (let i = 0; i < sim.chegada.length; i++) {
    if (!(sim.chegada[i] <= sim.horizonte)) continue
    const col = i % sim.n
    const lin = (i - col) / sim.n
    celulas.push(i)
    if (col < c0) c0 = col
    if (col > c1) c1 = col
    if (lin < l0) l0 = lin
    if (lin > l1) l1 = lin
  }
  if (celulas.length === 0) return { celulas, caixa: null }
  const g = sim.celulaGraus
  return {
    celulas,
    caixa: [sim.oeste + c0 * g, sim.norte - (l1 + 1) * g, sim.oeste + (c1 + 1) * g, sim.norte - l0 * g],
  }
}

function caixaDosAneis(aneis) {
  let x0 = Infinity
  let y0 = Infinity
  let x1 = -Infinity
  let y1 = -Infinity
  for (const [x, y] of aneis[0]) {
    if (x < x0) x0 = x
    if (x > x1) x1 = x
    if (y < y0) y0 = y
    if (y > y1) y1 = y
  }
  return [x0, y0, x1, y1]
}

const cruzam = (a, b) => a[0] <= b[2] && a[2] >= b[0] && a[1] <= b[3] && a[3] >= b[1]

/** Polígonos (terras indígenas, unidades de conservação) atingidos pelo fogo. */
export function impactoDosPoligonos(sim, feicoes, queimado = atingidas(sim)) {
  if (!queimado.caixa) return []
  const g = sim.celulaGraus
  const itens = []
  for (const feicao of feicoes) {
    let minutos = Infinity
    let celulas = 0
    for (const aneis of poligonosDe(feicao.geometry)) {
      if (!aneis[0]?.length || !cruzam(caixaDosAneis(aneis), queimado.caixa)) continue
      for (const i of queimado.celulas) {
        const col = i % sim.n
        const lon = sim.oeste + (col + 0.5) * g
        const lat = sim.norte - ((i - col) / sim.n + 0.5) * g
        if (!dentroDoPoligono(lon, lat, aneis)) continue
        celulas++
        if (sim.chegada[i] < minutos) minutos = sim.chegada[i]
      }
    }
    if (celulas > 0) {
      itens.push({ ...feicao.properties, minutos, areaHa: (celulas * sim.celula * sim.celula) / 10000 })
    }
  }
  return itens
}

/** Menor hora de chegada num raio (em células) em torno de um ponto. */
function chegadaPerto(sim, lon, lat, raio) {
  const c = colunaDe(sim, lon)
  const l = linhaDe(sim, lat)
  let menor = Infinity
  for (let dl = -raio; dl <= raio; dl++) {
    for (let dc = -raio; dc <= raio; dc++) {
      if (dc * dc + dl * dl > raio * raio) continue
      const c2 = c + dc
      const l2 = l + dl
      if (c2 < 0 || c2 >= sim.n || l2 < 0 || l2 >= sim.n) continue
      const t = sim.chegada[l2 * sim.n + c2]
      if (t < menor) menor = t
    }
  }
  return menor
}

/**
 * Localidades a que o fogo chega. Uma localidade é uma área, não um ponto:
 * conta como atingida quando o fogo chega a `raioM` metros dela.
 */
export function impactoDosPontos(sim, feicoes, raioM = 500) {
  const raio = Math.max(0, Math.round(raioM / sim.celula))
  const itens = []
  for (const feicao of feicoes) {
    const [lon, lat] = feicao.geometry.coordinates
    const minutos = chegadaPerto(sim, lon, lat, raio)
    if (minutos <= sim.horizonte) itens.push({ ...feicao.properties, minutos })
  }
  return itens
}

/** Rodovias que o fogo alcança, uma entrada por nome de rodovia. */
export function impactoDasLinhas(sim, feicoes) {
  const porNome = new Map()
  const passo = sim.celulaGraus / 2
  for (const feicao of feicoes) {
    const g = feicao.geometry
    const linhas = g.type === 'LineString' ? [g.coordinates] : g.type === 'MultiLineString' ? g.coordinates : []
    let minutos = Infinity
    for (const linha of linhas) {
      for (let i = 1; i < linha.length; i++) {
        const [x0, y0] = linha[i - 1]
        const [x1, y1] = linha[i]
        const passos = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / passo))
        for (let k = 0; k <= passos; k++) {
          const c = colunaDe(sim, x0 + ((x1 - x0) * k) / passos)
          const l = linhaDe(sim, y0 + ((y1 - y0) * k) / passos)
          if (c < 0 || c >= sim.n || l < 0 || l >= sim.n) continue
          const t = sim.chegada[l * sim.n + c]
          if (t < minutos) minutos = t
        }
      }
    }
    if (!(minutos <= sim.horizonte)) continue
    const nome = feicao.properties.nome || feicao.properties.tipo
    const anterior = porNome.get(nome)
    if (!anterior || minutos < anterior.minutos) porNome.set(nome, { ...feicao.properties, nome, minutos })
  }
  return [...porNome.values()]
}

/** Carbono liberado pela queima de uma área de lavrado, em toneladas. */
export function carbonoDoLavrado(areaHa) {
  return {
    minimo: (areaHa * CARBONO_LAVRADO_KG_HA.minimo) / 1000,
    maximo: (areaHa * CARBONO_LAVRADO_KG_HA.maximo) / 1000,
  }
}

/**
 * Tudo o que o fogo alcança até o horizonte, do mais próximo no tempo ao
 * mais distante.
 * @param {Simulacao} sim
 * @param {{terrasIndigenas?: object[], unidadesConservacao?: object[], localidades?: object[], rodovias?: object[]}} camadas
 */
export function noCaminhoDoFogo(sim, camadas) {
  const queimado = atingidas(sim)
  return [
    ...impactoDosPontos(sim, camadas.localidades ?? []),
    ...impactoDosPoligonos(sim, camadas.terrasIndigenas ?? [], queimado),
    ...impactoDosPoligonos(sim, camadas.unidadesConservacao ?? [], queimado),
    ...impactoDasLinhas(sim, camadas.rodovias ?? []),
  ].sort((a, b) => a.minutos - b.minutos)
}
