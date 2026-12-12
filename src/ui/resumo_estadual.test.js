import { describe, expect, it } from 'vitest'
import { htmlResumoEstadual, pertoDaArea, resumoEstadual } from './resumo_estadual.js'

// um quadrado de 0,2 grau de lado (cerca de 22 km) em volta de (-61, 3)
const quadrado = (lon, lat, meio = 0.1) => ({
  type: 'Feature',
  properties: {},
  geometry: {
    type: 'Polygon',
    coordinates: [[[lon - meio, lat - meio], [lon + meio, lat - meio], [lon + meio, lat + meio], [lon - meio, lat + meio], [lon - meio, lat - meio]]],
  },
})
const localidade = (nome, lon, lat) => ({ type: 'Feature', properties: { nome, municipio: 'Cantá' }, geometry: { type: 'Point', coordinates: [lon, lat] } })
const fogo = (id, ativo, areaKm2, lon, lat) => ({ id, ativo, areaKm2, centro: { lon, lat } })

describe('pertoDaArea', () => {
  const area = quadrado(-61, 3).geometry
  it('conta o ponto de dentro', () => {
    expect(pertoDaArea({ lon: -61, lat: 3 }, area)).toBe(true)
  })
  it('conta o ponto de fora a menos de 5 km da borda e não o que está a 10 km', () => {
    expect(pertoDaArea({ lon: -60.87, lat: 3 }, area)).toBe(true) // ~3,3 km a leste da borda
    expect(pertoDaArea({ lon: -60.81, lat: 3 }, area)).toBe(false) // ~10 km
  })
  it('não conta o ponto dentro de um buraco largo da área', () => {
    const comBuraco = { type: 'Polygon', coordinates: [quadrado(-61, 3, 0.5).geometry.coordinates[0], quadrado(-61, 3, 0.2).geometry.coordinates[0]] }
    expect(pertoDaArea({ lon: -61, lat: 3 }, comBuraco)).toBe(false)
  })
  it('aceita MultiPolygon e ignora geometria que não é área', () => {
    const multi = { type: 'MultiPolygon', coordinates: [quadrado(-63, 1).geometry.coordinates, area.coordinates] }
    expect(pertoDaArea({ lon: -61, lat: 3 }, multi)).toBe(true)
    expect(pertoDaArea({ lon: -61, lat: 3 }, { type: 'Point', coordinates: [-61, 3] })).toBe(false)
  })
})

describe('resumoEstadual', () => {
  const fogos = [
    fogo(1, true, 12.5, -61, 3), // dentro da terra indígena, longe de localidade
    fogo(2, true, 3, -60.5, 2.5), // junto da Vila A
    fogo(3, false, 1.5, -60.5, 2.5), // em observação: entra na área, não nos "perto"
    fogo(4, true, 40, -62, 1), // longe de tudo, o maior
  ]
  const camadas = {
    terrasIndigenas: [quadrado(-61, 3)],
    unidadesConservacao: [quadrado(-59, 0)],
    localidades: [localidade('Vila A', -60.51, 2.5), localidade('Vila B', -61.5, 1.2)],
  }

  it('conta ativos, em observação, área somada e alertas', () => {
    const r = resumoEstadual({ fogos, alertas: 2, ...camadas })
    expect(r).toMatchObject({ eventos: 4, ativos: 3, emObservacao: 1, alertas: 2 })
    expect(r.areaKm2).toBeCloseTo(57)
  })

  it('conta só os ativos perto de terra indígena, unidade de conservação e localidade', () => {
    const r = resumoEstadual({ fogos, ...camadas })
    expect(r.perto).toEqual({ terraIndigena: 1, unidadeConservacao: 0, localidade: 1 })
  })

  it('aponta o maior e o mais perto de localidade, com o critério de cada um', () => {
    const r = resumoEstadual({ fogos, ...camadas })
    expect(r.conferir.maiorArea.id).toBe(4)
    expect(r.conferir.maisPertoDeLocalidade.id).toBe(2)
    expect(r.conferir.maisPertoDeLocalidade.lugar.nome).toBe('Vila A')
  })

  it('deixa como null a camada de território que não carregou', () => {
    const r = resumoEstadual({ fogos, alertas: 0 })
    expect(r.perto).toEqual({ terraIndigena: null, unidadeConservacao: null, localidade: null })
    expect(r.conferir.maisPertoDeLocalidade).toBeNull()
    expect(r.conferir.maiorArea.lugar).toBeNull()
  })

  it('com a lista vazia devolve zeros e nada para conferir', () => {
    const r = resumoEstadual({ fogos: [], alertas: 0, ...camadas })
    expect(r).toMatchObject({ eventos: 0, ativos: 0, emObservacao: 0, areaKm2: 0, alertas: 0 })
    expect(r.conferir).toEqual({ maiorArea: null, maisPertoDeLocalidade: null })
  })

  it('ignora evento sem área e não quebra com evento sem centro', () => {
    const r = resumoEstadual({ fogos: [{ id: 9, ativo: true, areaKm2: undefined, centro: null }, { id: 10, ativo: true, areaKm2: 2, centro: null }], ...camadas })
    expect(r.eventos).toBe(1)
    expect(r.perto.terraIndigena).toBe(0)
  })
})

describe('htmlResumoEstadual', () => {
  const camadas = { terrasIndigenas: [quadrado(-61, 3)], localidades: [localidade('Vila A', -60.51, 2.5)] }
  const r = resumoEstadual({ fogos: [fogo(1, true, 12.5, -61, 3), fogo(2, true, 3, -60.5, 2.5)], alertas: 1, ...camadas })

  it('ao vivo, diz "agora" e a hora do painel', () => {
    const html = htmlResumoEstadual(r, { quando: '10:42' })
    expect(html).toContain('Roraima agora')
    expect(html).toContain('Painel do Fogo, Censipam, às 10:42.')
    expect(html).toContain('2 eventos de fogo ativos')
    expect(html).toContain('15,5 km²')
    expect(html).toContain('1 alerta de possível novo evento')
    expect(html).toContain('<p class="resumo-curto"><b>2 ativos</b> · <b>15,5 km²</b> somados · 1 alerta</p>')
    expect(html).toContain('1 de terra indígena')
    expect(html).not.toContain('unidade de conservação') // camada não carregada: não afirma nada
    expect(html).toContain('Para conferir primeiro: maior área,')
    expect(html).toContain('mais perto de localidade, a 1 km de Vila A (Cantá)')
  })

  it('de cópia, não diz "agora": diz o que aconteceu, a data dos registros e a fonte', () => {
    const html = htmlResumoEstadual(r, { quando: '11/12, 18:05', doCache: true })
    expect(html).not.toContain('agora')
    expect(html).toContain('Roraima em 11/12, 18:05')
    expect(html).toContain('Os dados ao vivo estão indisponíveis. O mapa mostra os registros de 11/12, 18:05, da fonte Painel do Fogo (Censipam), guardados neste navegador.')
  })

  it('do retrato publicado com o site, diz a data do retrato e que ele veio com o site', () => {
    const html = htmlResumoEstadual(r, { quando: '29/11, 09:00', doCache: true, daReserva: true })
    expect(html).toContain('Roraima em 29/11, 09:00')
    expect(html).toContain('Os dados ao vivo estão indisponíveis. O mapa mostra os registros de 29/11, 09:00, da fonte Painel do Fogo (Censipam), publicados junto com o site.')
  })

  it('ao vivo, não fala em dados indisponíveis', () => {
    expect(htmlResumoEstadual(r, { quando: '18:05' })).not.toContain('indisponíveis')
  })

  it('sem evento e sem alerta não escreve nada; só com alertas, conta os alertas', () => {
    expect(htmlResumoEstadual(resumoEstadual({ fogos: [], alertas: 0 }))).toBe('')
    expect(htmlResumoEstadual(null)).toBe('')
    const soAlertas = htmlResumoEstadual(resumoEstadual({ fogos: [], alertas: 3 }), { quando: '10:42' })
    expect(soAlertas).toContain('0 eventos de fogo ativos')
    expect(soAlertas).toContain('3 alertas de possível novo evento')
    expect(soAlertas).not.toContain('Para conferir primeiro')
  })

  it('quando o maior também é o mais perto de localidade, diz uma vez só', () => {
    const um = resumoEstadual({ fogos: [fogo(2, true, 3, -60.5, 2.5)], ...camadas })
    const html = htmlResumoEstadual(um, { quando: '10:42' })
    expect(html).toContain('que também é o mais perto de localidade')
  })

  it('não usa vocabulário de ordem de combate', () => {
    const html = htmlResumoEstadual(r, { quando: '10:42' })
    expect(html.toLowerCase()).not.toMatch(/prioridade|combate|pior caso/)
  })
})
