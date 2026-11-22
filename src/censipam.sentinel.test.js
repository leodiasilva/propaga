import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  buscarPassagensSentinel,
  instanteDaPassagem,
  passagensDaGrade,
  urlDaPassagemSentinel,
} from './censipam.js'

const feicao = (orbita_relativa, dt_passagem) => ({ type: 'Feature', geometry: null, properties: { orbita_relativa, dt_passagem } })

describe('endereço da consulta à grade de datas do Sentinel-2', () => {
  it('pergunta por um ponto, com a longitude primeiro (WFS 1.0.0)', () => {
    const url = new URL(urlDaPassagemSentinel([-60.6838, 3.1058]))
    expect(url.hostname).toBe('panorama.sipam.gov.br')
    expect(url.searchParams.get('version')).toBe('1.0.0')
    expect(url.searchParams.get('typeName')).toBe('painel_do_fogo:sentinel2_footprint')
    expect(url.searchParams.get('cql_filter')).toBe('INTERSECTS(geom,POINT(-60.6838 3.1058))')
    expect(url.searchParams.get('propertyName')).toBe('orbita_relativa,dt_passagem')
  })

  it('pergunta por uma caixa [oeste, sul, leste, norte] com um polígono fechado', () => {
    const url = new URL(urlDaPassagemSentinel([-61.5, 3, -60.5, 3.4]))
    expect(url.searchParams.get('cql_filter')).toBe(
      'INTERSECTS(geom,POLYGON((-61.5 3,-60.5 3,-60.5 3.4,-61.5 3.4,-61.5 3)))',
    )
  })
})

describe('hora da passagem', () => {
  it('lê a data do painel, que vem em GMT-3', () => {
    expect(instanteDaPassagem('20-11-2026 11:27')).toBe(Date.UTC(2026, 10, 20, 14, 27))
  })

  it('devolve null para texto que não é data', () => {
    expect(instanteDaPassagem('ontem')).toBeNull()
    expect(instanteDaPassagem(undefined)).toBeNull()
  })
})

describe('passagens da grade', () => {
  it('ordena da mais nova para a mais antiga e descarta data ilegível', () => {
    const passagens = passagensDaGrade({
      features: [feicao(10, '17-11-2026 11:17'), feicao(53, '20-11-2026 11:27'), feicao(7, 'sem data')],
    })
    expect(passagens).toEqual([
      { quando: Date.UTC(2026, 10, 20, 14, 27), orbita: 53 },
      { quando: Date.UTC(2026, 10, 17, 14, 17), orbita: 10 },
    ])
  })

  it('aceita resposta vazia', () => {
    expect(passagensDaGrade({})).toEqual([])
  })
})

describe('busca das passagens', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('devolve as passagens que cobrem o ponto', async () => {
    const fetchFalso = vi.fn(async () => ({ ok: true, json: async () => ({ features: [feicao(53, '20-11-2026 11:27')] }) }))
    vi.stubGlobal('fetch', fetchFalso)
    expect(await buscarPassagensSentinel([-60.68, 3.1])).toEqual([{ quando: Date.UTC(2026, 10, 20, 14, 27), orbita: 53 }])
    expect(fetchFalso.mock.calls[0][0]).toContain('sentinel2_footprint')
  })

  it('falha quando o serviço responde com erro', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, status: 503 })))
    await expect(buscarPassagensSentinel([-60.68, 3.1])).rejects.toThrow('503')
  })
})
