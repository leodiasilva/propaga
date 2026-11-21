import { describe, expect, it } from 'vitest'
import { CAMADA, frentesDoEvento, limpar, urlDaCamada } from './censipam.js'

describe('endereço da consulta', () => {
  it('pede GeoJSON da camada dentro da caixa', () => {
    const url = new URL(urlDaCamada(CAMADA.EVENTOS, [-64.9, -1.7, -58.8, 5.4]))
    expect(url.hostname).toBe('panorama.sipam.gov.br')
    expect(url.searchParams.get('typeNames')).toBe('painel_do_fogo:mv_evento_filtro')
    expect(url.searchParams.get('outputFormat')).toBe('application/json')
    expect(url.searchParams.get('bbox')).toBe('-64.9,-1.7,-58.8,5.4,EPSG:4326')
  })
})

describe('limpeza da resposta', () => {
  it('tira os campos de lista corrompidos e mantém o resto', () => {
    const limpo = limpar({
      features: [
        {
          geometry: { type: 'Polygon', coordinates: [] },
          properties: { id_evento: 7, nome_municipio: '[Ljava.lang.String;@7e70eaa1', area_total_evento: 2.4 },
        },
      ],
    })
    expect(limpo.features[0].properties).toEqual({ id_evento: 7, area_total_evento: 2.4 })
  })

  it('descarta feições sem geometria e aceita resposta vazia', () => {
    expect(limpar({ features: [{ geometry: null, properties: {} }] }).features).toEqual([])
    expect(limpar({}).features).toEqual([])
  })
})

describe('frentes de ignição de um evento', () => {
  const frente = (id_evento, classe, intervalo) => ({ properties: { id_evento, classe, intervalo } })
  const frentes = {
    features: [frente(1, 3, 4), frente(1, 1, 20), frente(1, 0, 80), frente(2, 0, 300), frente(2, 0, 76)],
  }

  it('usa as frentes das últimas 24 horas', () => {
    const r = frentesDoEvento(frentes, 1)
    expect(r.recentes).toBe(true)
    expect(r.frentes.map((f) => f.properties.classe)).toEqual([3, 1])
    expect(r.horas).toBe(4)
  })

  it('sem frente recente, usa a detecção mais nova e avisa', () => {
    const r = frentesDoEvento(frentes, 2)
    expect(r.recentes).toBe(false)
    expect(r.frentes).toHaveLength(1)
    expect(r.frentes[0].properties.intervalo).toBe(76)
    expect(r.horas).toBe(76)
  })

  it('evento sem frente nenhuma', () => {
    expect(frentesDoEvento(frentes, 99)).toEqual({ frentes: [], recentes: false, horas: null })
  })
})
