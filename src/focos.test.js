import { describe, expect, it } from 'vitest'
import { arquivoDoDia, focosParaGeoJSON, lerFocosCsv } from './focos.js'

// trecho real do formato publicado pelo INPE (valores de exemplo)
const CSV = `id,lat,lon,data_hora_gmt,satelite,municipio,estado,pais,municipio_id,estado_id,pais_id,numero_dias_sem_chuva,precipitacao,risco_fogo,bioma,frp
aaa, -12.180600, -62.610600,2026-11-21 00:00:00,GOES-19,ALTA FLORESTA D'OESTE,RONDÔNIA,Brasil,1100015,11,33,,,,Amazônia,83.0
bbb,    .847600, -59.299099,2026-11-21 00:17:00,METOP-B,CAROEBE,RORAIMA,Brasil,1400233,14,33,,,,Amazônia,
ccc,   3.705400, -60.582001,2026-11-21 16:42:00,NOAA-21,PACARAIMA,RORAIMA,Brasil,1400456,14,33,,,,Amazônia,12.5
linha quebrada
`

describe('leitura do CSV de focos do INPE', () => {
  const focos = lerFocosCsv(CSV)

  it('fica só com os focos de Roraima', () => {
    expect(focos).toHaveLength(2)
    expect(focos.map((f) => f.municipio)).toEqual(['CAROEBE', 'PACARAIMA'])
  })

  it('lê coordenadas sem zero à esquerda', () => {
    expect(focos[0].lat).toBeCloseTo(0.8476, 6)
    expect(focos[0].lon).toBeCloseTo(-59.299099, 6)
  })

  it('marca a hora como GMT e trata a potência ausente', () => {
    expect(focos[1].hora).toBe('2026-11-21T16:42:00Z')
    expect(focos[1].satelite).toBe('NOAA-21')
    expect(focos[1].frp).toBe(12.5)
    expect(focos[0].frp).toBeNull()
  })

  it('aceita outro estado', () => {
    expect(lerFocosCsv(CSV, 'RONDÔNIA')).toHaveLength(1)
  })
})

describe('GeoJSON e nome do arquivo', () => {
  it('converte os focos em pontos', () => {
    const geo = focosParaGeoJSON(lerFocosCsv(CSV))
    expect(geo.features[0].geometry.coordinates).toEqual([-59.299099, 0.8476])
    expect(geo.features[0].properties.municipio).toBe('CAROEBE')
  })

  it('monta o nome do arquivo com o dia em GMT', () => {
    expect(arquivoDoDia(new Date('2026-11-21T23:30:00Z'))).toBe('focos_diario_br_20261121.csv')
    // 22h em Boa Vista já é o dia seguinte em GMT
    expect(arquivoDoDia(new Date('2026-11-21T22:00:00-04:00'))).toBe('focos_diario_br_20261122.csv')
  })
})
