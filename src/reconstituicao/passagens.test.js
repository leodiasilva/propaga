import { describe, expect, it, vi } from 'vitest'
import { buscarPassagens, urlDasPassagens } from './passagens.js'

describe('urlDasPassagens', () => {
  it('filtra pelo id do evento na camada de evolução do Painel do Fogo', () => {
    const url = urlDasPassagens(7223179)
    expect(url).toContain('panorama.sipam.gov.br/geoserver/painel_do_fogo/ows')
    expect(url).toContain('mv_indicadores_queimadas')
    expect(decodeURIComponent(url)).toContain('id_evento=7223179')
  })

  it('aceita o id como texto de dígitos', () => {
    expect(decodeURIComponent(urlDasPassagens('6484309'))).toContain('id_evento=6484309')
  })

  it('recusa o que não for número inteiro (nada de filtro livre vindo do campo de busca)', () => {
    expect(() => urlDasPassagens('1 OR 1=1')).toThrow('ID de evento inválido')
    expect(() => urlDasPassagens('')).toThrow('ID de evento inválido')
    expect(() => urlDasPassagens('12.5')).toThrow('ID de evento inválido')
  })
})

const geometria = { type: 'Polygon', coordinates: [[[0, 0], [1, 0], [1, 1], [0, 0]]] }
const resposta = (corpo, ok = true, status = 200) => ({ ok, status, json: async () => corpo })

describe('buscarPassagens', () => {
  it('devolve as passagens do evento', async () => {
    const fetcher = vi.fn(async () =>
      resposta({
        features: [{ geometry: geometria, properties: { dt_passagem: '2026-02-16T18:00:00Z', area_acumulada_ha: 50, q_focos: 4 } }],
      }),
    )
    const passagens = await buscarPassagens(7223179, fetcher)
    expect(passagens).toHaveLength(1)
    expect(passagens[0].areaHa).toBe(50)
    expect(fetcher).toHaveBeenCalledOnce()
  })

  it('avisa quando o evento não existe', async () => {
    await expect(buscarPassagens(1, async () => resposta({ features: [] }))).rejects.toThrow(/não encontrado/)
  })

  it('avisa quando o serviço falha', async () => {
    await expect(buscarPassagens(1, async () => resposta({}, false, 503))).rejects.toThrow(/503/)
  })
})
