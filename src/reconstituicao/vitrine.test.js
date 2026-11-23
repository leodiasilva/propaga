import { describe, expect, it, vi } from 'vitest'
import { buscarCicatriz, buscarPacote, buscarVitrine } from './vitrine.js'

const resposta = (corpo, ok = true, status = 200) => ({ ok, status, json: async () => corpo })
const poligono = { type: 'Polygon', coordinates: [[[0, 0], [1, 0], [1, 1], [0, 0]]] }

describe('buscarVitrine', () => {
  it('lê os eventos da vitrine e devolve os ids para consulta rápida', async () => {
    const buscar = vi.fn(async () => resposta({ eventos: [{ id: 6486251, inicio: '2026-02-17', fim: '2026-02-25', ha: 2579, passagens: 67 }] }))
    const v = await buscarVitrine('/base/', buscar)
    expect(buscar).toHaveBeenCalledWith('/base/dados/reconstituicao/vitrine.json')
    expect(v.eventos).toHaveLength(1)
    expect(v.ids.has(6486251)).toBe(true)
    expect(v.ids.has(1)).toBe(false)
  })

  it('arquivo ausente ou fora do formato dá erro claro', async () => {
    await expect(buscarVitrine('/', async () => resposta({}, false, 404))).rejects.toThrow(/404/)
    await expect(buscarVitrine('/', async () => resposta({ coisa: 1 }))).rejects.toThrow(/vitrine/)
  })
})

describe('buscarCicatriz', () => {
  const geojson = { type: 'FeatureCollection', features: [{ type: 'Feature', geometry: poligono, properties: { fonte: 'sentinel-2', antes: '2026-02-03', depois: '2026-02-28' } }] }

  it('devolve a geometria da cicatriz e as propriedades do pacote', async () => {
    const buscar = vi.fn(async () => resposta(geojson))
    const c = await buscarCicatriz('/base/', 6486251, buscar)
    expect(buscar).toHaveBeenCalledWith('/base/dados/reconstituicao/cicatrizes/6486251.geojson')
    expect(c.geometrias).toEqual([poligono])
    expect(c.propriedades).toMatchObject({ antes: '2026-02-03', depois: '2026-02-28' })
  })

  it('só aceita ID numérico, para não montar endereço com texto livre', async () => {
    await expect(buscarCicatriz('/', '../x', async () => resposta(geojson))).rejects.toThrow('ID de evento inválido')
  })

  it('pacote ausente ou sem geometria dá erro', async () => {
    await expect(buscarCicatriz('/', 1, async () => resposta({}, false, 404))).rejects.toThrow(/404/)
    await expect(buscarCicatriz('/', 1, async () => resposta({ features: [] }))).rejects.toThrow(/cicatriz/)
  })
})

describe('buscarPacote', () => {
  const pacote = { versao: 1, id: 6486251, gerado: '2026-11-23' }

  it('lê os dados guardados do evento', async () => {
    const buscar = vi.fn(async () => resposta(pacote))
    expect(await buscarPacote('/base/', 6486251, buscar)).toEqual(pacote)
    expect(buscar).toHaveBeenCalledWith('/base/dados/reconstituicao/pacotes/6486251.json')
  })

  it('só aceita ID numérico e o pacote do próprio evento', async () => {
    await expect(buscarPacote('/', '../x', async () => resposta(pacote))).rejects.toThrow('ID de evento inválido')
    await expect(buscarPacote('/', 1, async () => resposta(pacote))).rejects.toThrow(/não é o pacote/)
  })

  it('arquivo ausente dá erro claro', async () => {
    await expect(buscarPacote('/', 1, async () => resposta({}, false, 404))).rejects.toThrow(/404/)
  })
})
