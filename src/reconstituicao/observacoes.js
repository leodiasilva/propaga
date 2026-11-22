// Passagens de satélite do Painel do Fogo (Censipam) viram observações do
// evento: o perímetro acumulado do evento numa hora.

/** Passagens a menos desse intervalo são o mesmo instante (dois satélites em sequência). */
export const MESMA_OBSERVACAO_MIN = 30

/**
 * Lê as feições de `mv_indicadores_queimadas` de um evento.
 * @param {{features: object[]}} geojson resposta do serviço WFS
 * @returns {{tempo: number, areaHa: number, focos: number, geometria: object}[]}
 */
export function passagensDoGeoJSON(geojson) {
  return (geojson.features ?? [])
    .filter((f) => f.geometry)
    .map((f) => ({
      tempo: Date.parse(f.properties.dt_passagem),
      areaHa: f.properties.area_acumulada_ha,
      focos: f.properties.q_focos,
      geometria: f.geometry,
    }))
}

/**
 * Ordena as passagens por tempo e junta as quase simultâneas: o perímetro é
 * acumulado, então a de maior área contém a outra e os focos se somam.
 * Mesma regra de scripts/calibracao/montar_casos.mjs.
 */
export function agruparObservacoes(passagens) {
  const lista = []
  for (const p of [...passagens].sort((a, b) => a.tempo - b.tempo)) {
    const ultima = lista.at(-1)
    if (ultima && (p.tempo - ultima.tempo) / 60000 <= MESMA_OBSERVACAO_MIN) {
      const focos = ultima.focos + p.focos
      lista[lista.length - 1] = p.areaHa >= ultima.areaHa ? { ...p, focos } : { ...ultima, focos }
    } else {
      lista.push({ ...p })
    }
  }
  return lista
}
