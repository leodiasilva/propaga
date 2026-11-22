// Focos de calor do Programa Queimadas do INPE: CSV diário, aberto e sem chave.

const BASE = 'https://dataserver-coids.inpe.br/queimadas/queimadas/focos/csv/diario/Brasil/'
// sem resposta nesse tempo, o dia conta como falho
const TEMPO_LIMITE_MS = 12_000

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
    const satelite = campos[iSat].trim()
    focos.push({
      lon,
      lat,
      // o INPE informa a hora em GMT, sem fuso
      hora: `${campos[iHora].trim().replace(' ', 'T')}Z`,
      satelite,
      // metros do pixel; o mapa desenha os focos mais finos por cima
      resolucao: sensorDoSatelite(satelite)?.resolucao ?? null,
      municipio: campos[iMun].trim(),
      frp: campos[iFrp].trim() !== '' && Number.isFinite(frp) ? frp : null,
    })
  }
  return focos
}

/**
 * Sensor e resolução (pixel no nadir, em metros) de cada satélite do CSV do
 * INPE, pela tabela da FAQ do Programa Queimadas. O VIIRS (Suomi-NPP, NOAA-20
 * e NOAA-21) vê focos de 375 m; o MODIS, de 1 km; o GOES, de 2 km.
 * Devolve null para um nome desconhecido.
 */
export function sensorDoSatelite(nome) {
  const n = String(nome ?? '').toUpperCase()
  // NOAA-20 e posteriores levam o VIIRS; NOAA-15 a 19, o AVHRR
  if (/^NPP|^SUOMI|^NOAA-2\d|^JPSS/.test(n)) return { sensor: 'VIIRS', resolucao: 375 }
  if (/^AQUA|^TERRA/.test(n)) return { sensor: 'MODIS', resolucao: 1000 }
  if (/^GOES/.test(n)) return { sensor: 'ABI', resolucao: 2000 }
  if (/^METOP|^NOAA-1\d/.test(n)) return { sensor: 'AVHRR', resolucao: 1100 }
  if (/^MSG/.test(n)) return { sensor: 'SEVIRI', resolucao: 4800 }
  return null
}

/** Texto curto do satélite com sensor e resolução, para a tela. */
export function descreverSatelite(nome) {
  const s = sensorDoSatelite(nome)
  if (!s) return nome
  const res = s.resolucao < 1000 ? `${s.resolucao} m` : `${String(s.resolucao / 1000).replace('.', ',')} km`
  return `${nome} (${s.sensor}, ${res})`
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
      const resposta = await fetch(BASE + arquivoDoDia(dia), { signal: AbortSignal.timeout(TEMPO_LIMITE_MS) })
      if (!resposta.ok) throw new Error(`INPE respondeu ${resposta.status}`)
      return lerFocosCsv(await resposta.text())
    }),
  )
  const ok = resultados.filter((r) => r.status === 'fulfilled')
  if (ok.length === 0) throw new Error('Não foi possível buscar os focos do INPE')
  return ok.flatMap((r) => r.value)
}
