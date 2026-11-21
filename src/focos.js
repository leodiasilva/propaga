// Focos de calor do Programa Queimadas do INPE: CSV diário, aberto e sem chave.

const BASE = 'https://dataserver-coids.inpe.br/queimadas/queimadas/focos/csv/diario/Brasil/'

/**
 * Lê o CSV diário do INPE e devolve os focos de um estado.
 * Colunas: id, lat, lon, data_hora_gmt, satelite, municipio, estado, ..., frp
 */
export function lerFocosCsv(texto, estado = 'RORAIMA') {
  const linhas = texto.split(/\r?\n/)
  const cabecalho = linhas[0].split(',').map((c) => c.trim())
  const indice = (nome) => cabecalho.indexOf(nome)
  const [iLat, iLon, iHora, iSat, iMun, iEstado, iFrp] = [
    'lat',
    'lon',
    'data_hora_gmt',
    'satelite',
    'municipio',
    'estado',
    'frp',
  ].map(indice)

  const focos = []
  for (let i = 1; i < linhas.length; i++) {
    const campos = linhas[i].split(',')
    if (campos.length < cabecalho.length) continue
    if (campos[iEstado].trim().toUpperCase() !== estado) continue
    const lat = Number(campos[iLat])
    const lon = Number(campos[iLon])
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue
    const frp = Number(campos[iFrp])
    focos.push({
      lon,
      lat,
      // o INPE informa a hora em GMT, sem fuso
      hora: `${campos[iHora].trim().replace(' ', 'T')}Z`,
      satelite: campos[iSat].trim(),
      municipio: campos[iMun].trim(),
      frp: campos[iFrp].trim() !== '' && Number.isFinite(frp) ? frp : null,
    })
  }
  return focos
}

export function focosParaGeoJSON(focos) {
  return {
    type: 'FeatureCollection',
    features: focos.map(({ lon, lat, ...propriedades }) => ({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [lon, lat] },
      properties: propriedades,
    })),
  }
}

/** Nome do arquivo diário do INPE para uma data (dia em GMT). */
export function arquivoDoDia(data) {
  const aaaammdd = data.toISOString().slice(0, 10).replaceAll('-', '')
  return `focos_diario_br_${aaaammdd}.csv`
}

/**
 * Busca os focos de hoje e de ontem (dias em GMT). Um dia que falhar é
 * ignorado; se os dois falharem, lança erro.
 */
export async function buscarFocos(agora = new Date()) {
  const dias = [agora, new Date(agora.getTime() - 24 * 3600 * 1000)]
  const resultados = await Promise.allSettled(
    dias.map(async (dia) => {
      const resposta = await fetch(BASE + arquivoDoDia(dia))
      if (!resposta.ok) throw new Error(`INPE respondeu ${resposta.status}`)
      return lerFocosCsv(await resposta.text())
    }),
  )
  const ok = resultados.filter((r) => r.status === 'fulfilled')
  if (ok.length === 0) throw new Error('Não foi possível buscar os focos do INPE')
  return ok.flatMap((r) => r.value)
}
