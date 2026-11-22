import { describe, expect, it } from 'vitest'
import {
  AVISO_DE_UMA_DETECCAO,
  agruparFocos,
  celulasUrbanasDe,
  fogosParaGeoJSON,
  fogosPequenos,
  foraDosEventos,
  resumoDosFogos,
} from './fogos_pequenos.js'
import { celulasDasGeometrias } from './rasterizar.js'

// perto de Boa Vista, 0,001° de longitude são cerca de 111 m
const foco = (lon, lat, extra = {}) => ({
  lon,
  lat,
  hora: '2026-11-22T17:41:00Z',
  satelite: 'NOAA-20',
  resolucao: 375,
  frp: 5,
  confianca: 'normal',
  ...extra,
})

const quadrado = (oeste, sul, leste, norte) => ({
  type: 'Polygon',
  coordinates: [[[oeste, sul], [leste, sul], [leste, norte], [oeste, norte], [oeste, sul]]],
})
const eventos = (...geometrias) => ({
  type: 'FeatureCollection',
  features: geometrias.map((geometry, i) => ({ type: 'Feature', geometry, properties: { id_evento: i + 1 } })),
})

describe('focos fora dos eventos', () => {
  it('tira os focos que caem dentro do polígono de algum evento', () => {
    const focos = [foco(-60.65, 2.85), foco(-60.5, 2.85), foco(-60.2, 3.3)]
    const fora = foraDosEventos(focos, eventos(quadrado(-60.7, 2.8, -60.6, 2.9), quadrado(-60.25, 3.25, -60.15, 3.35)))
    expect(fora).toEqual([focos[1]])
  })

  it('aceita evento MultiPolygon, respeita furo e devolve tudo quando não há evento', () => {
    const comFuro = {
      type: 'MultiPolygon',
      coordinates: [[quadrado(-61, 2, -60, 3).coordinates[0], quadrado(-60.6, 2.4, -60.4, 2.6).coordinates[0]]],
    }
    const focos = [foco(-60.5, 2.5), foco(-60.9, 2.1)]
    expect(foraDosEventos(focos, eventos(comFuro))).toEqual([focos[0]])
    expect(foraDosEventos(focos, eventos())).toEqual(focos)
    expect(foraDosEventos(focos, null)).toEqual(focos)
  })
})

describe('agrupamento por vizinhança', () => {
  it('junta focos a até 800 m (buffers de 400 m que se tocam) e separa os distantes', () => {
    const a = foco(-60.7, 2.8)
    const b = foco(-60.694, 2.8) // 667 m a leste de a
    const c = foco(-60.688, 2.8) // 667 m a leste de b, 1.334 m de a: entra pela corrente
    const d = foco(-60.6, 2.8) // 11 km
    const grupos = agruparFocos([a, d, b, c])
    expect(grupos.map((g) => g.length).sort()).toEqual([1, 3])
    expect(grupos.find((g) => g.length === 3)).toEqual(expect.arrayContaining([a, b, c]))
  })

  it('não junta focos a pouco mais de 800 m', () => {
    expect(agruparFocos([foco(-60.7, 2.8), foco(-60.692, 2.8)])).toHaveLength(2) // 890 m
  })

  it('devolve lista vazia sem focos', () => {
    expect(agruparFocos([])).toEqual([])
  })
})

describe('fogos pequenos', () => {
  const focos = [
    foco(-60.7, 2.8, { hora: '2026-11-22T05:40:00Z', satelite: 'NOAA-21', frp: 2 }),
    foco(-60.697, 2.801, { hora: '2026-11-22T17:41:00Z', frp: 9 }),
    foco(-60.3, 3.1, { satelite: 'AQUA', resolucao: 1000, frp: null }),
    foco(-60.65, 2.85), // dentro do evento
  ]
  const fogos = fogosPequenos(focos, eventos(quadrado(-60.66, 2.84, -60.64, 2.86)))

  it('descreve cada fogo: centro, detecções, primeira e última hora, satélites', () => {
    expect(fogos).toHaveLength(2)
    const duplo = fogos.find((f) => f.deteccoes === 2)
    expect(duplo.lon).toBeCloseTo(-60.6985, 4)
    expect(duplo.lat).toBeCloseTo(2.8005, 4)
    expect(duplo).toMatchObject({
      primeira: '2026-11-22T05:40:00Z',
      ultima: '2026-11-22T17:41:00Z',
      satelites: ['NOAA-20', 'NOAA-21'],
      frpMax: 9,
      umaSo: false,
      aviso: null,
    })
    expect(duplo.focos).toHaveLength(2)
  })

  it('um foco sozinho também é um fogo, com o aviso de possível falso positivo', () => {
    const sozinho = fogos.find((f) => f.deteccoes === 1)
    expect(sozinho).toMatchObject({ umaSo: true, aviso: AVISO_DE_UMA_DETECCAO, satelites: ['AQUA'], frpMax: null })
    expect(AVISO_DE_UMA_DETECCAO).toBe('1 detecção: pode ser falso positivo')
  })

  it('vem do mais recente para o mais antigo e tem identificador estável', () => {
    const antigo = foco(-61.5, 1.2, { hora: '2026-11-21T05:15:00Z' })
    const lista = fogosPequenos([antigo, ...focos], eventos())
    expect(lista.at(-1).ultima).toBe('2026-11-21T05:15:00Z')
    expect(new Set(lista.map((f) => f.id)).size).toBe(lista.length)
    expect(fogosPequenos([...focos].reverse(), eventos()).map((f) => f.id).sort()).toEqual(
      fogosPequenos(focos, eventos()).map((f) => f.id).sort(),
    )
  })

  it('a geometria de ignição cobre o pixel de cada detecção e o rasterizador a aceita', () => {
    const [fogo] = fogosPequenos([foco(-60.7, 2.8)], eventos())
    expect(fogo.geometria.type).toBe('MultiPolygon')
    const [[anel]] = fogo.geometria.coordinates
    const larguraM = (anel[1][0] - anel[0][0]) * 111_320 * Math.cos((2.8 * Math.PI) / 180)
    expect(larguraM).toBeCloseTo(375, 0)
    // janela de 20 células de 0,001° (111 m) em volta do foco: o pixel de 375 m pega 3 x 3 células
    const janela = { oeste: -60.71, norte: 2.81, celulaGraus: 0.001, n: 20 }
    const celulas = celulasDasGeometrias([fogo.geometria], janela)
    expect(celulas.length).toBeGreaterThanOrEqual(9)
    expect(celulas.length).toBeLessThanOrEqual(16)
  })

  it('marca o fogo urbano quando alguma detecção está junto de uma célula urbana', () => {
    const urbanas = [[-60.6735, 2.82]]
    const lista = fogosPequenos([foco(-60.674, 2.8205), foco(-60.3, 3.1)], eventos(), { celulasUrbanas: urbanas })
    expect(lista.find((f) => f.lon < -60.6).urbano).toBe(true)
    expect(lista.find((f) => f.lon > -60.4).urbano).toBe(false)
  })

  it('aponta o evento vizinho quando o fogo está a até 1 km do polígono dele', () => {
    // evento de -60,66 a -60,64; um foco 500 m a leste da borda e outro a 5 km
    const lista = fogosPequenos([foco(-60.6355, 2.85), foco(-60.595, 2.85)], eventos(quadrado(-60.66, 2.84, -60.64, 2.86)))
    expect(lista.find((f) => f.lon < -60.62).eventoVizinho).toBe(1)
    expect(lista.find((f) => f.lon > -60.62).eventoVizinho).toBeNull()
  })

  it('marca a confiança baixa só quando todas as detecções são de confiança baixa', () => {
    const baixa = { confianca: 'baixa' }
    const lista = fogosPequenos([foco(-60.7, 2.8, baixa), foco(-60.3, 3.1, baixa), foco(-60.299, 3.1)], eventos())
    expect(lista.find((f) => f.deteccoes === 1).confiancaBaixa).toBe(true)
    expect(lista.find((f) => f.deteccoes === 2).confiancaBaixa).toBe(false)
  })
})

describe('células urbanas da grade do censo', () => {
  it('fica só com as células de 200 m, que o IBGE usa nas áreas urbanas', () => {
    const populacao = { campos: ['longitude', 'latitude', 'lado_m', 'pessoas'], celulas: [-60.67, 2.82, 200, 85, -60.5, 3.0, 1000, 12] }
    expect(celulasUrbanasDe(populacao)).toEqual([[-60.67, 2.82]])
    expect(celulasUrbanasDe(null)).toEqual([])
  })
})

describe('para o mapa e para a contagem', () => {
  const fogos = fogosPequenos(
    [foco(-60.7, 2.8), foco(-60.697, 2.801, { satelite: 'NOAA-21' }), foco(-60.674, 2.8205)],
    eventos(),
    { celulasUrbanas: [[-60.6735, 2.82]] },
  )

  it('vira GeoJSON de pontos, só com propriedades simples', () => {
    const geo = fogosParaGeoJSON(fogos)
    expect(geo.features).toHaveLength(2)
    const duplo = geo.features.find((f) => f.properties.deteccoes === 2)
    expect(duplo.geometry.type).toBe('Point')
    expect(duplo.properties).toMatchObject({ satelites: 'NOAA-20, NOAA-21', umaSo: false, urbano: false, juntoDeEvento: false, eventoVizinho: -1 })
    for (const valor of Object.values(duplo.properties)) expect(typeof valor).not.toBe('object')
  })

  it('conta o total, os de uma detecção e os urbanos', () => {
    expect(resumoDosFogos(fogos)).toEqual({ total: 2, comUmaDeteccao: 1, comDuasOuMais: 1, urbanos: 1, juntoDeEvento: 0 })
  })
})
