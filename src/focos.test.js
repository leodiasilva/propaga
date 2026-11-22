import { describe, expect, it } from 'vitest'
import { arquivoDoDia, descreverSatelite, focosParaGeoJSON, lerFocosCsv, sensorDoSatelite } from './focos.js'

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

describe('sensor e resolução de cada satélite', () => {
  it('reconhece o VIIRS de 375 m no Suomi-NPP, no NOAA-20 e no NOAA-21', () => {
    for (const nome of ['NPP-375', 'NOAA-20', 'NOAA-21']) {
      expect(sensorDoSatelite(nome)).toEqual({ sensor: 'VIIRS', resolucao: 375 })
    }
  })

  it('separa o AVHRR dos NOAA antigos, o MODIS e o GOES', () => {
    expect(sensorDoSatelite('NOAA-19').sensor).toBe('AVHRR')
    expect(sensorDoSatelite('METOP-B').sensor).toBe('AVHRR')
    expect(sensorDoSatelite('AQUA_M-T')).toEqual({ sensor: 'MODIS', resolucao: 1000 })
    expect(sensorDoSatelite('GOES-19')).toEqual({ sensor: 'ABI', resolucao: 2000 })
    expect(sensorDoSatelite('XYZ')).toBeNull()
  })

  it('leva a resolução para cada foco e descreve o satélite para a tela', () => {
    const focos = lerFocosCsv(CSV)
    expect(focos.map((f) => f.resolucao)).toEqual([1100, 375])
    expect(descreverSatelite('NOAA-21')).toBe('NOAA-21 (VIIRS, 375 m)')
    expect(descreverSatelite('GOES-19')).toBe('GOES-19 (ABI, 2 km)')
    expect(descreverSatelite('METOP-B')).toBe('METOP-B (AVHRR, 1,1 km)')
    expect(descreverSatelite('XYZ')).toBe('XYZ')
  })
})
