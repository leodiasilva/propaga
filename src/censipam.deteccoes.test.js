import { afterEach, describe, expect, it, vi } from 'vitest'
import { buscarDeteccoes, confiancaDaDeteccao, limparDeteccoes, urlDasDeteccoes } from './censipam.js'

const CAIXA = [-64.9, -1.7, -58.8, 5.4]

const deteccao = (lon, lat, extra = {}) => ({
  type: 'Feature',
  geometry: { type: 'Point', coordinates: [lon, lat] },
  properties: {
    dt_aquisicao: '2026-11-22T05:40:00Z',
    dt_insercao: '2026-11-22T09:01:13.476Z',
    satelite: 'NOAA-21',
    confidence: 'n',
    frp: 3.2,
    version: '2.0NRT',
    ...extra,
  },
})

describe('endereço da consulta às detecções', () => {
  it('pede os focos brutos da caixa a partir de um instante, com a longitude primeiro (WFS 1.0.0)', () => {
    const url = new URL(urlDasDeteccoes(CAIXA, new Date('2026-11-20T23:00:00Z')))
    expect(url.hostname).toBe('panorama.sipam.gov.br')
    expect(url.searchParams.get('version')).toBe('1.0.0')
    expect(url.searchParams.get('typeName')).toBe('painel_do_fogo:tb_firms')
    expect(url.searchParams.get('cql_filter')).toBe(
      "BBOX(geom,-64.9,-1.7,-58.8,5.4) AND dt_aquisicao>='2026-11-20T23:00:00Z'",
    )
    expect(url.searchParams.get('propertyName')).toContain('geom')
  })
})

describe('confiança da detecção', () => {
  it('lê as letras do VIIRS, por extenso ou abreviadas', () => {
    expect(confiancaDaDeteccao('l')).toBe('baixa')
    expect(confiancaDaDeteccao('low')).toBe('baixa')
    expect(confiancaDaDeteccao('n')).toBe('normal')
    expect(confiancaDaDeteccao('nominal')).toBe('normal')
    expect(confiancaDaDeteccao('h')).toBe('alta')
    expect(confiancaDaDeteccao('high')).toBe('alta')
  })

  it('lê a porcentagem do MODIS', () => {
    expect(confiancaDaDeteccao('25')).toBe('baixa')
    expect(confiancaDaDeteccao('74')).toBe('normal')
    expect(confiancaDaDeteccao('100')).toBe('alta')
  })

  it('devolve null para valor desconhecido', () => {
    expect(confiancaDaDeteccao(null)).toBeNull()
    expect(confiancaDaDeteccao('?')).toBeNull()
  })
})

describe('limpeza das detecções', () => {
  it('devolve focos no formato da demo, com a resolução do sensor', () => {
    const focos = limparDeteccoes({
      features: [deteccao(-60.7, 2.8), deteccao(-59.3, 0.84, { satelite: 'TERRA', confidence: '74', version: '6.1NRT', frp: null })],
    })
    expect(focos[0]).toEqual({
      lon: -60.7,
      lat: 2.8,
      hora: '2026-11-22T05:40:00Z',
      satelite: 'NOAA-21',
      resolucao: 375,
      frp: 3.2,
      confianca: 'normal',
      rapida: false,
    })
    expect(focos[1]).toMatchObject({ satelite: 'TERRA', resolucao: 1000, frp: null, confianca: 'normal' })
  })

  it('reconhece o Suomi-NPP como VIIRS', () => {
    expect(limparDeteccoes({ features: [deteccao(-60.7, 2.8, { satelite: 'S-NPP' })] })[0].resolucao).toBe(375)
  })

  it('tira a versão rápida quando a definitiva da mesma passagem já chegou', () => {
    // a rápida vem com a hora 1 minuto antes e a posição a dezenas de metros
    const rapida = deteccao(-60.7006, 2.8003, { version: '2.0URT', dt_aquisicao: '2026-11-22T05:39:00Z', dt_insercao: '2026-11-22T07:01:00Z' })
    const focos = limparDeteccoes({ features: [rapida, deteccao(-60.7, 2.8)] })
    expect(focos).toHaveLength(1)
    expect(focos[0].rapida).toBe(false)
  })

  it('mantém a versão rápida enquanto ela é a única, e marca', () => {
    const focos = limparDeteccoes({ features: [deteccao(-60.7, 2.8, { version: '2.1URT' })] })
    expect(focos).toHaveLength(1)
    expect(focos[0].rapida).toBe(true)
  })

  it('não confunde pixels vizinhos, outro satélite ou outra passagem com repetição', () => {
    const focos = limparDeteccoes({
      features: [
        deteccao(-60.7, 2.8),
        deteccao(-60.6966, 2.8), // pixel vizinho, a 375 m
        deteccao(-60.7, 2.8, { satelite: 'NOAA-20' }),
        deteccao(-60.7, 2.8, { dt_aquisicao: '2026-11-22T16:41:00Z' }),
      ],
    })
    expect(focos).toHaveLength(4)
  })

  it('ignora feição sem ponto e aceita resposta vazia', () => {
    expect(limparDeteccoes({ features: [{ geometry: null, properties: {} }] })).toEqual([])
    expect(limparDeteccoes({})).toEqual([])
  })
})

describe('busca das detecções', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('pede as últimas 48 horas e devolve os focos limpos', async () => {
    const fetchFalso = vi.fn(async () => ({ ok: true, json: async () => ({ features: [deteccao(-60.7, 2.8)] }) }))
    vi.stubGlobal('fetch', fetchFalso)
    const focos = await buscarDeteccoes(CAIXA, { agora: new Date('2026-11-22T23:00:00Z') })
    expect(focos).toHaveLength(1)
    expect(decodeURIComponent(fetchFalso.mock.calls[0][0])).toContain("dt_aquisicao>='2026-11-20T23:00:00Z'")
  })

  it('falha quando o serviço responde com erro', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, status: 502 })))
    await expect(buscarDeteccoes(CAIXA)).rejects.toThrow('502')
  })
})
