// O que está no caminho do fogo: cruza a hora de chegada simulada com as
// camadas de território (terras indígenas, unidades de conservação,
// localidades e rodovias) e de infraestrutura (escolas, unidades de saúde e
// linhas de transmissão), estima as pessoas na área e o carbono do lavrado.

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
    // a coordenada vai junto, para o marcador acender quando o fogo chegar
    if (minutos <= sim.horizonte) itens.push({ ...feicao.properties, minutos, ponto: [lon, lat] })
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

const METROS_POR_GRAU = 111320

/**
 * Pessoas na área que o fogo alcança até cada horizonte, pela Grade
 * Estatística do Censo 2022 (IBGE). Cada célula da grade (200 m ou 1 km)
 * conta na proporção da sua área alcançada: a fração das células da
 * simulação, com centro dentro dela, a que o fogo chega.
 * @param {Simulacao} sim
 * @param {ArrayLike<number>} celulas lista plana: longitude, latitude, lado em metros, pessoas
 * @param {number[]} horizontes minutos
 * @returns {number[]} pessoas em cada horizonte (não arredondado)
 */
export function pessoasNaArea(sim, celulas, horizontes = [sim.horizonte]) {
  const pessoas = horizontes.map(() => 0)
  const g = sim.celulaGraus
  const leste = sim.oeste + sim.n * g
  const sul = sim.norte - sim.n * g
  const alcancadas = horizontes.map(() => 0)
  for (let k = 0; k + 3 < celulas.length; k += 4) {
    const lon = celulas[k]
    const lat = celulas[k + 1]
    const meioLat = celulas[k + 2] / 2 / METROS_POR_GRAU
    const meioLon = meioLat / Math.cos((lat * Math.PI) / 180)
    if (lon + meioLon < sim.oeste || lon - meioLon > leste || lat + meioLat < sul || lat - meioLat > sim.norte) continue
    // células da simulação com o centro dentro da célula do IBGE; a parte que
    // cai fora da janela conta como não alcançada
    const c0 = Math.ceil((lon - meioLon - sim.oeste) / g - 0.5)
    const c1 = Math.floor((lon + meioLon - sim.oeste) / g - 0.5)
    const l0 = Math.ceil((sim.norte - (lat + meioLat)) / g - 0.5)
    const l1 = Math.floor((sim.norte - (lat - meioLat)) / g - 0.5)
    let base = Math.max(0, c1 - c0 + 1) * Math.max(0, l1 - l0 + 1)
    alcancadas.fill(0)
    if (base > 0) {
      for (let l = Math.max(0, l0); l <= Math.min(sim.n - 1, l1); l++) {
        for (let c = Math.max(0, c0); c <= Math.min(sim.n - 1, c1); c++) {
          const t = sim.chegada[l * sim.n + c]
          for (let h = 0; h < horizontes.length; h++) if (t <= horizontes[h]) alcancadas[h]++
        }
      }
    } else {
      // célula do IBGE menor que a da simulação: vale a célula que contém o centro
      const c = colunaDe(sim, lon)
      const l = linhaDe(sim, lat)
      if (c < 0 || c >= sim.n || l < 0 || l >= sim.n) continue
      base = 1
      for (let h = 0; h < horizontes.length; h++) alcancadas[h] = sim.chegada[l * sim.n + c] <= horizontes[h] ? 1 : 0
    }
    for (let h = 0; h < horizontes.length; h++) pessoas[h] += (celulas[k + 3] * alcancadas[h]) / base
  }
  return pessoas
}

/** "cerca de N pessoas": arredonda para não sugerir uma precisão que o dado não tem. */
export function arredondarPessoas(n) {
  if (n < 1) return 0
  if (n < 20) return Math.round(n)
  if (n < 1000) return Math.round(n / 10) * 10
  return Math.round(n / 100) * 100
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
 * Escolas e unidades de saúde contam como as localidades (fogo a 500 m);
 * linhas de transmissão, como as rodovias (primeira célula do traçado).
 * @param {{terrasIndigenas?: object[], unidadesConservacao?: object[], localidades?: object[], rodovias?: object[],
 *   escolas?: object[], saude?: object[], linhasTransmissao?: object[]}} camadas
 */
export function noCaminhoDoFogo(sim, camadas) {
  const queimado = atingidas(sim)
  return [
    ...impactoDosPontos(sim, camadas.localidades ?? []),
    ...impactoDosPontos(sim, camadas.escolas ?? []),
    ...impactoDosPontos(sim, camadas.saude ?? []),
    ...impactoDosPoligonos(sim, camadas.terrasIndigenas ?? [], queimado),
    ...impactoDosPoligonos(sim, camadas.unidadesConservacao ?? [], queimado),
    ...impactoDasLinhas(sim, camadas.rodovias ?? []),
    ...impactoDasLinhas(sim, camadas.linhasTransmissao ?? []),
  ].sort((a, b) => a.minutos - b.minutos)
}
