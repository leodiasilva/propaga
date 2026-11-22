import { describe, expect, it, vi } from 'vitest'
import { buscarCatalogo, eventoPorId, eventosNaData, exemplosDoCatalogo, montarCatalogo } from './catalogo.js'

const MIN = 60000
const min = (iso) => Date.parse(iso) / MIN
const catalogo = {
  campos: ['id', 'inicio', 'fim', 'observacoes', 'areaHa', 'lon', 'lat'],
  eventos: [
    // 16/02 às 21h e 23h em Boa Vista (UTC-4), já 17/02 em UTC
    [1, min('2026-02-17T01:00:00Z'), min('2026-02-17T03:00:00Z'), 5, 100, -60.6, 2.9],
    [2, min('2026-02-15T12:00:00Z'), min('2026-02-18T12:00:00Z'), 30, 500, -60.5, 3.1],
    [3, min('2026-03-01T12:00:00Z'), min('2026-03-02T12:00:00Z'), 8, 200, -61, 3],
  ],
}

describe('eventoPorId', () => {
  it('acha o evento, com os tempos em milissegundos', () => {
    expect(eventoPorId(catalogo, 3)).toEqual({
      id: 3,
      inicio: Date.parse('2026-03-01T12:00:00Z'),
      fim: Date.parse('2026-03-02T12:00:00Z'),
      observacoes: 8,
      areaHa: 200,
      lon: -61,
      lat: 3,
    })
  })

  it('aceita o id como texto e devolve null se não existe', () => {
    expect(eventoPorId(catalogo, '3').id).toBe(3)
    expect(eventoPorId(catalogo, 999)).toBeNull()
  })
})

describe('eventosNaData', () => {
  it('conta o dia em Boa Vista, e ordena pela maior área', () => {
    expect(eventosNaData(catalogo, '2026-02-16').map((e) => e.id)).toEqual([2, 1])
  })

  it('o evento da noite de 16/02 não aparece em 17/02, mas o que atravessa o dia, sim', () => {
    expect(eventosNaData(catalogo, '2026-02-17').map((e) => e.id)).toEqual([2])
  })

  it('devolve lista vazia sem eventos no dia', () => {
    expect(eventosNaData(catalogo, '2025-01-01')).toEqual([])
  })
})

describe('montarCatalogo', () => {
  const quadrado = (lon, lat) => ({
    type: 'Polygon',
    coordinates: [[[lon - 0.01, lat - 0.01], [lon + 0.01, lat - 0.01], [lon + 0.01, lat + 0.01], [lon - 0.01, lat + 0.01], [lon - 0.01, lat - 0.01]]],
  })
  const obs = (h, ha, lon, lat) => ({ tempo: Date.UTC(2026, 1, 16, h), areaHa: ha, focos: 1, geometria: quadrado(lon, lat) })
  const evento = (lon, lat, n) => Array.from({ length: n }, (_, i) => obs(12 + 2 * i, 100 + 50 * i, lon, lat))

  it('guarda só eventos com 3 observações ou mais e centro em Roraima', () => {
    const c = montarCatalogo(
      new Map([
        [10, evento(-60.6, 2.9, 3)],
        [11, evento(-60.6, 2.9, 2)], // poucas observações
        [12, evento(10, 50, 4)], // fora de Roraima
      ]),
    )
    expect(c.eventos).toHaveLength(1)
    const [id, inicio, fim, n, ha, lon, lat] = c.eventos[0]
    expect(id).toBe(10)
    expect(inicio).toBe(Date.UTC(2026, 1, 16, 12) / MIN)
    expect(fim).toBe(Date.UTC(2026, 1, 16, 16) / MIN)
    expect(n).toBe(3)
    expect(ha).toBe(200)
    expect(lon).toBeCloseTo(-60.6, 3)
    expect(lat).toBeCloseTo(2.9, 3)
  })

  it('ignora evento sem nenhuma geometria', () => {
    const vazio = evento(-60.6, 2.9, 3).map((o) => ({ ...o, geometria: null }))
    expect(montarCatalogo(new Map([[20, vazio]])).eventos).toEqual([])
  })
})

describe('buscarCatalogo', () => {
  const resposta = (corpo, ok = true, status = 200) => ({ ok, status, json: async () => corpo })

  it('lê o catálogo do endereço dado', async () => {
    const buscar = vi.fn(async () => resposta(catalogo))
    expect(await buscarCatalogo('/catalogo.json', buscar)).toEqual(catalogo)
    expect(buscar).toHaveBeenCalledWith('/catalogo.json')
  })

  it('avisa quando o arquivo não vem', async () => {
    await expect(buscarCatalogo('/x.json', async () => resposta({}, false, 404))).rejects.toThrow(/404/)
  })

  it('recusa um arquivo que não é um catálogo', async () => {
    await expect(buscarCatalogo('/x.json', async () => resposta({ coisa: 1 }))).rejects.toThrow(/catálogo/)
  })
})

describe('exemplosDoCatalogo', () => {
  const dia = (d) => Date.UTC(2026, 1, d) / 60000
  const linha = (id, d, observacoes, areaHa) => [id, dia(d), dia(d) + 600, observacoes, areaHa, -60.5, 3]
  const c = {
    campos: [],
    eventos: [
      linha(1, 10, 12, 500), // serve, o mais antigo
      linha(2, 20, 12, 5000), // grande demais
      linha(3, 21, 5, 500), // poucas passagens
      linha(4, 15, 20, 800), // serve
      linha(5, 18, 15, 1000), // serve, o mais recente
    ],
  }

  it('escolhe por regra, sem olhar medida: 10 passagens ou mais, de 300 a 3.000 ha, os mais recentes', () => {
    expect(exemplosDoCatalogo(c, 2).map((e) => e.id)).toEqual([5, 4])
    expect(exemplosDoCatalogo(c, 10).map((e) => e.id)).toEqual([5, 4, 1])
  })

  it('catálogo sem nenhum que sirva devolve lista vazia', () => {
    expect(exemplosDoCatalogo({ campos: [], eventos: [linha(9, 1, 3, 100)] })).toEqual([])
  })
})
