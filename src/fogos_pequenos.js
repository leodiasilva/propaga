// Fogos pequenos e urbanos: o que os satélites viram e não virou evento.
//
// O Painel do Fogo do Censipam só cria um evento com 3 focos ou mais cujos
// buffers de 400 m se cruzam e somam 1 km², e descarta o que cai inteiro na
// máscara de áreas urbanas e industriais (FAQ, perguntas 2 e 8). Para quem
// combate, fogo pequeno e fogo na borda da cidade importam. Aqui os focos que
// não pertencem a nenhum evento são agrupados pela mesma vizinhança, sem o
// corte de área e sem a máscara. Um foco sozinho também conta, com aviso.
//
// Estes fogos não passaram pelo filtro do Censipam: há mais falso positivo,
// sobretudo dentro da cidade (telhado quente, indústria, queima controlada).
// Medição e limites em docs/pesquisa/fogos-pequenos-e-urbanos.md.

import { dentroDoPoligono, poligonosDe } from './rasterizar.js'

// raio do buffer do Censipam em volta de cada foco: cobre o erro de posição
// do pixel de 375 m do VIIRS
export const RAIO_M = 400
export const AVISO_DE_UMA_DETECCAO = '1 detecção: pode ser falso positivo'

// um fogo a até esta distância de um evento é, quase sempre, a borda dele:
// crescimento que o painel ainda não juntou ao polígono
export const FOLGA_DE_EVENTO_M = 1000
// um foco é urbano a até esta distância do centro de uma célula de 200 m
const RAIO_URBANO_M = 250
const PIXEL_PADRAO_M = 375
const M_POR_GRAU_LAT = 110_574
const M_POR_GRAU_LON = 111_320

const metrosPorGrauLon = (lat) => M_POR_GRAU_LON * Math.cos((lat * Math.PI) / 180)

/** Polígonos dos eventos, cada um com a caixa em volta e o identificador do evento. */
function poligonosDosEventos(eventos) {
  const poligonos = []
  for (const feicao of eventos?.features ?? []) {
    for (const aneis of poligonosDe(feicao.geometry)) {
      let [oeste, sul, leste, norte] = [Infinity, Infinity, -Infinity, -Infinity]
      for (const [x, y] of aneis[0] ?? []) {
        if (x < oeste) oeste = x
        if (x > leste) leste = x
        if (y < sul) sul = y
        if (y > norte) norte = y
      }
      poligonos.push({ aneis, oeste, sul, leste, norte, id: feicao.properties?.id_evento ?? null })
    }
  }
  return poligonos
}

const dentroDeAlgum = (lon, lat, poligonos) =>
  poligonos.some((p) => lon >= p.oeste && lon <= p.leste && lat >= p.sul && lat <= p.norte && dentroDoPoligono(lon, lat, p.aneis))

/**
 * Focos que não caem dentro do polígono de nenhum evento. O polígono do
 * evento já é a união dos buffers de 400 m dos focos dele, então "dentro"
 * quer dizer "pertence ao evento".
 * @param {{lon: number, lat: number}[]} focos
 * @param {{features: object[]}|null} eventos GeoJSON dos eventos do Censipam
 */
export function foraDosEventos(focos, eventos) {
  const poligonos = poligonosDosEventos(eventos)
  return focos.filter(({ lon, lat }) => !dentroDeAlgum(lon, lat, poligonos))
}

/** Distância, em metros, de um ponto ao contorno de um polígono (todos os anéis). */
function distanciaAoContornoM(lon, lat, aneis) {
  const mLon = metrosPorGrauLon(lat)
  let menor = Infinity
  for (const anel of aneis) {
    for (let i = 1; i < anel.length; i++) {
      const ax = (anel[i - 1][0] - lon) * mLon
      const ay = (anel[i - 1][1] - lat) * M_POR_GRAU_LAT
      const bx = (anel[i][0] - lon) * mLon
      const by = (anel[i][1] - lat) * M_POR_GRAU_LAT
      const dx = bx - ax
      const dy = by - ay
      const comprimento2 = dx * dx + dy * dy
      // ponto do segmento mais perto da origem (o foco)
      const t = comprimento2 === 0 ? 0 : Math.max(0, Math.min(1, -(ax * dx + ay * dy) / comprimento2))
      const d = Math.hypot(ax + t * dx, ay + t * dy)
      if (d < menor) menor = d
    }
  }
  return menor
}

/** Identificador do evento mais próximo a até `folgaM` de algum dos focos, ou null. */
function eventoJunto(focos, poligonos, folgaM) {
  // em graus, com sobra: vale para a longitude até 6° de latitude
  const folgaGraus = (folgaM / M_POR_GRAU_LAT) * 1.01
  let melhor = { id: null, metros: folgaM }
  for (const { lon, lat } of focos) {
    for (const p of poligonos) {
      if (lon < p.oeste - folgaGraus || lon > p.leste + folgaGraus || lat < p.sul - folgaGraus || lat > p.norte + folgaGraus) continue
      const metros = distanciaAoContornoM(lon, lat, p.aneis)
      if (metros <= melhor.metros) melhor = { id: p.id, metros }
    }
  }
  return melhor.id
}

/**
 * Agrupa os focos cujos buffers se tocam: centros a até `2 * raioM`. A
 * ligação é em corrente (A perto de B, B perto de C: um grupo só), como nos
 * eventos do Censipam.
 * @returns {object[][]} grupos de focos
 */
export function agruparFocos(focos, raioM = RAIO_M) {
  if (focos.length === 0) return []
  const alcance = 2 * raioM
  const latMedia = focos.reduce((soma, f) => soma + f.lat, 0) / focos.length
  const mLon = metrosPorGrauLon(latMedia)
  const xy = focos.map((f) => [f.lon * mLon, f.lat * M_POR_GRAU_LAT])

  const pai = focos.map((_, i) => i)
  const raiz = (i) => {
    while (pai[i] !== i) {
      pai[i] = pai[pai[i]]
      i = pai[i]
    }
    return i
  }

  // grade de quadras do tamanho do alcance: só as nove vizinhas são comparadas
  const quadras = new Map()
  const chave = (cx, cy) => `${cx}:${cy}`
  xy.forEach(([x, y], i) => {
    const cx = Math.floor(x / alcance)
    const cy = Math.floor(y / alcance)
    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        for (const j of quadras.get(chave(cx + dx, cy + dy)) ?? []) {
          if (Math.hypot(x - xy[j][0], y - xy[j][1]) <= alcance) pai[raiz(i)] = raiz(j)
        }
      }
    }
    const minha = chave(cx, cy)
    if (!quadras.has(minha)) quadras.set(minha, [])
    quadras.get(minha).push(i)
  })

  const grupos = new Map()
  focos.forEach((f, i) => {
    const r = raiz(i)
    if (!grupos.has(r)) grupos.set(r, [])
    grupos.get(r).push(f)
  })
  return [...grupos.values()]
}

/** Quadrado do tamanho do pixel do sensor em volta do foco: o que o satélite de fato viu queimar. */
function pixelDoFoco({ lon, lat, resolucao }) {
  const meio = (resolucao ?? PIXEL_PADRAO_M) / 2
  const dx = meio / metrosPorGrauLon(lat)
  const dy = meio / M_POR_GRAU_LAT
  return [
    [
      [lon - dx, lat - dy],
      [lon + dx, lat - dy],
      [lon + dx, lat + dy],
      [lon - dx, lat + dy],
      [lon - dx, lat - dy],
    ],
  ]
}

function pertoDeCelulaUrbana(foco, indiceUrbano) {
  if (!indiceUrbano) return false
  const { quadras, lado } = indiceUrbano
  const cx = Math.floor(foco.lon / lado)
  const cy = Math.floor(foco.lat / lado)
  const mLon = metrosPorGrauLon(foco.lat)
  for (let dx = -1; dx <= 1; dx++) {
    for (let dy = -1; dy <= 1; dy++) {
      for (const [lon, lat] of quadras.get(`${cx + dx}:${cy + dy}`) ?? []) {
        if (Math.hypot((foco.lon - lon) * mLon, (foco.lat - lat) * M_POR_GRAU_LAT) <= RAIO_URBANO_M) return true
      }
    }
  }
  return false
}

function indexarCelulas(celulas) {
  if (!celulas?.length) return null
  const lado = 0.005 // cerca de 550 m: maior que o raio urbano
  const quadras = new Map()
  for (const celula of celulas) {
    const k = `${Math.floor(celula[0] / lado)}:${Math.floor(celula[1] / lado)}`
    if (!quadras.has(k)) quadras.set(k, [])
    quadras.get(k).push(celula)
  }
  return { quadras, lado }
}

/**
 * Centros [lon, lat] das células de 200 m da Grade Estatística do Censo, que
 * o IBGE usa nas áreas urbanas (`public/dados/infraestrutura/populacao.json`).
 */
export function celulasUrbanasDe(populacao) {
  const c = populacao?.celulas ?? []
  const urbanas = []
  for (let i = 0; i < c.length; i += 4) if (c[i + 2] === 200) urbanas.push([c[i], c[i + 1]])
  return urbanas
}

/**
 * Fogos pequenos: os focos fora de todo evento, agrupados por vizinhança.
 * @param {{lon: number, lat: number, hora: string, satelite: string, resolucao?: number|null,
 *   frp?: number|null, confianca?: string}[]} focos de qualquer fonte (Censipam ou INPE)
 * @param {{features: object[]}|null} eventos GeoJSON dos eventos do Censipam
 * @param {{raioM?: number, celulasUrbanas?: [number, number][], folgaDeEventoM?: number}} [opcoes]
 * @returns {object[]} do mais recente para o mais antigo. Cada fogo tem `id`, `lon` e `lat`
 *   (centro), `deteccoes`, `primeira` e `ultima` (hora ISO), `satelites`, `frpMax`, `umaSo`,
 *   `aviso`, `urbano`, `confiancaBaixa`, `eventoVizinho` (o `id_evento` a até 1 km, ou null:
 *   provável borda desse evento), `focos` e `geometria` (MultiPolygon com o pixel de cada
 *   detecção, para servir de ignição à projeção)
 */
export function fogosPequenos(focos, eventos, { raioM = RAIO_M, celulasUrbanas, folgaDeEventoM = FOLGA_DE_EVENTO_M } = {}) {
  const indiceUrbano = indexarCelulas(celulasUrbanas)
  const poligonos = poligonosDosEventos(eventos)
  const fora = focos.filter(({ lon, lat }) => !dentroDeAlgum(lon, lat, poligonos))
  return agruparFocos(fora, raioM)
    .map((grupo) => {
      const n = grupo.length
      const lon = grupo.reduce((s, f) => s + f.lon, 0) / n
      const lat = grupo.reduce((s, f) => s + f.lat, 0) / n
      const horas = grupo.map((f) => f.hora).sort()
      const potencias = grupo.map((f) => f.frp).filter((v) => Number.isFinite(v))
      // identificador pelo foco mais antigo e mais a oeste: não muda com a ordem de chegada
      const primeiro = [...grupo].sort((a, b) => a.hora.localeCompare(b.hora) || a.lon - b.lon || a.lat - b.lat)[0]
      return {
        id: `fp:${primeiro.hora}:${primeiro.lon.toFixed(4)}:${primeiro.lat.toFixed(4)}`,
        lon,
        lat,
        deteccoes: n,
        primeira: horas[0],
        ultima: horas.at(-1),
        satelites: [...new Set(grupo.map((f) => f.satelite))].sort(),
        frpMax: potencias.length ? Math.max(...potencias) : null,
        umaSo: n === 1,
        aviso: n === 1 ? AVISO_DE_UMA_DETECCAO : null,
        urbano: grupo.some((f) => pertoDeCelulaUrbana(f, indiceUrbano)),
        confiancaBaixa: grupo.every((f) => f.confianca === 'baixa'),
        eventoVizinho: eventoJunto(grupo, poligonos, folgaDeEventoM),
        focos: grupo,
        geometria: { type: 'MultiPolygon', coordinates: grupo.map(pixelDoFoco) },
      }
    })
    .sort((a, b) => b.ultima.localeCompare(a.ultima) || b.deteccoes - a.deteccoes)
}

/** Um ponto por fogo, no centro, só com propriedades simples (o que o mapa aceita em filtros e estilos). */
export function fogosParaGeoJSON(fogos) {
  return {
    type: 'FeatureCollection',
    features: fogos.map((f) => ({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [f.lon, f.lat] },
      properties: {
        id: f.id,
        deteccoes: f.deteccoes,
        primeira: f.primeira,
        ultima: f.ultima,
        satelites: f.satelites.join(', '),
        frpMax: f.frpMax ?? -1,
        umaSo: f.umaSo,
        urbano: f.urbano,
        confiancaBaixa: f.confiancaBaixa,
        juntoDeEvento: f.eventoVizinho !== null,
        eventoVizinho: f.eventoVizinho ?? -1,
      },
    })),
  }
}

/** Números para a contagem no topo da tela. */
export function resumoDosFogos(fogos) {
  const comUmaDeteccao = fogos.filter((f) => f.umaSo).length
  return {
    total: fogos.length,
    comUmaDeteccao,
    comDuasOuMais: fogos.length - comUmaDeteccao,
    urbanos: fogos.filter((f) => f.urbano).length,
    juntoDeEvento: fogos.filter((f) => f.eventoVizinho !== null).length,
  }
}
