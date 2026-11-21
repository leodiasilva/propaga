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
