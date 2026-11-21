// Converte polígonos (GeoJSON, em graus) em células de uma janela da grade.

/** Lista de polígonos de uma geometria Polygon ou MultiPolygon. */
export function poligonosDe(geometria) {
  if (!geometria) return []
  if (geometria.type === 'Polygon') return [geometria.coordinates]
  if (geometria.type === 'MultiPolygon') return geometria.coordinates
  return []
}

/** Ponto dentro do polígono (anéis externos e furos), pela regra par-ímpar. */
export function dentroDoPoligono(lon, lat, aneis) {
  let dentro = false
  for (const anel of aneis) {
    for (let i = 0, j = anel.length - 1; i < anel.length; j = i++) {
      const [xi, yi] = anel[i]
      const [xj, yj] = anel[j]
      if (yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) dentro = !dentro
    }
  }
  return dentro
}

/**
 * Células da janela cujo centro cai dentro das geometrias. Um polígono menor
 * que uma célula ainda marca a célula onde está o seu primeiro vértice.
 *
 * @param {object[]} geometrias GeoJSON Polygon ou MultiPolygon
 * @param {{oeste: number, norte: number, celulaGraus: number, n: number}} janela
 * @returns {{col: number, lin: number}[]} sem repetição; só células da janela
 */
export function celulasDasGeometrias(geometrias, janela) {
  const { oeste, norte, celulaGraus: g, n } = janela
  const marcadas = new Set()
  const marcar = (col, lin) => {
    if (col >= 0 && col < n && lin >= 0 && lin < n) marcadas.add(lin * n + col)
  }

  for (const geometria of geometrias) {
    for (const aneis of poligonosDe(geometria)) {
      const externo = aneis[0]
      if (!externo?.length) continue
      let xMin = Infinity
      let xMax = -Infinity
      let yMin = Infinity
      let yMax = -Infinity
      for (const [x, y] of externo) {
        if (x < xMin) xMin = x
        if (x > xMax) xMax = x
        if (y < yMin) yMin = y
        if (y > yMax) yMax = y
      }
      const c0 = Math.max(0, Math.floor((xMin - oeste) / g))
      const c1 = Math.min(n - 1, Math.floor((xMax - oeste) / g))
      const l0 = Math.max(0, Math.floor((norte - yMax) / g))
      const l1 = Math.min(n - 1, Math.floor((norte - yMin) / g))

      let achou = false
      for (let lin = l0; lin <= l1; lin++) {
        const lat = norte - (lin + 0.5) * g
        for (let col = c0; col <= c1; col++) {
          if (dentroDoPoligono(oeste + (col + 0.5) * g, lat, aneis)) {
            marcadas.add(lin * n + col)
            achou = true
          }
        }
      }
      if (!achou) {
        const [x, y] = externo[0]
        marcar(Math.floor((x - oeste) / g), Math.floor((norte - y) / g))
      }
    }
  }

  return [...marcadas].map((i) => ({ col: i % n, lin: Math.floor(i / n) }))
}

/** Centro da caixa que envolve as geometrias: { lon, lat }. */
export function centroDasGeometrias(geometrias) {
  let xMin = Infinity
  let xMax = -Infinity
  let yMin = Infinity
  let yMax = -Infinity
  for (const geometria of geometrias) {
    for (const aneis of poligonosDe(geometria)) {
      for (const [x, y] of aneis[0] ?? []) {
        if (x < xMin) xMin = x
        if (x > xMax) xMax = x
        if (y < yMin) yMin = y
        if (y > yMax) yMax = y
      }
    }
  }
  if (xMin === Infinity) return null
  return { lon: (xMin + xMax) / 2, lat: (yMin + yMax) / 2 }
}
