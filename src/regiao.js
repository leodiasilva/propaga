import { centroDasGeometrias, dentroDoPoligono, poligonosDe } from './rasterizar.js'

// Caixa envolvente de Roraima: [oeste, sul, leste, norte], em graus (WGS84).
// Tem folga em relação aos extremos do estado, para enquadrar o mapa.
export const CAIXA_RORAIMA = [-64.9, -1.7, -58.8, 5.4]

export const CENTRO_RORAIMA = [
  (CAIXA_RORAIMA[0] + CAIXA_RORAIMA[2]) / 2,
  (CAIXA_RORAIMA[1] + CAIXA_RORAIMA[3]) / 2,
]

/** Diz se um ponto (longitude, latitude) cai dentro da caixa. */
export function dentroDaCaixa(lon, lat, caixa = CAIXA_RORAIMA) {
  const [oeste, sul, leste, norte] = caixa
  return lon >= oeste && lon <= leste && lat >= sul && lat <= norte
}

// ---------- recorte pelo contorno do estado (public/dados/roraima.geojson) ----------

/** Os anéis externos do contorno: um por polígono do estado. */
function aneisDoEstado(geojson) {
  const feicoes = geojson?.features ?? (geojson?.geometry ? [geojson] : [])
  return feicoes.flatMap((f) => poligonosDe(f.geometry))
}

/**
 * Um teste "o ponto cai dentro do estado?", pelo contorno e não pela caixa.
 * @returns {((lon: number, lat: number) => boolean)|null} null se o contorno não veio
 */
export function criarDentroDoEstado(geojson) {
  const poligonos = aneisDoEstado(geojson)
  if (poligonos.length === 0) return null
  return (lon, lat) => poligonos.some((aneis) => dentroDoPoligono(lon, lat, aneis))
}

/**
 * Só as feições cujo centro cai dentro do estado. Sem o teste (contorno que não
 * carregou), devolve a coleção como veio.
 */
export function soDentroDoEstado(colecao, dentro) {
  if (!dentro) return colecao
  return {
    ...colecao,
    features: colecao.features.filter((f) => {
      const centro = centroDasGeometrias([f.geometry])
      return centro !== null && dentro(centro.lon, centro.lat)
    }),
  }
}

/**
 * Tudo o que fica fora do estado, como um polígono só: o mundo com o estado como
 * furo. Pintado por cima do mapa, deixa à vista só o que está dentro de Roraima.
 */
export function mascaraForaDoEstado(geojson) {
  const poligonos = aneisDoEstado(geojson)
  if (poligonos.length === 0) return null
  const mundo = [[-179, -85], [179, -85], [179, 85], [-179, 85], [-179, -85]]
  return { type: 'Feature', geometry: { type: 'Polygon', coordinates: [mundo, ...poligonos.map((aneis) => aneis[0])] }, properties: {} }
}
