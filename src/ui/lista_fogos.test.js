import { describe, expect, it } from 'vitest'
import { distanciaKm, fogosParaLista, htmlListaDeFogos, lugarMaisProximo, textoDoLugar, textoDoTempo } from './lista_fogos.js'

const AGORA = Date.parse('2026-11-26T20:00:00Z')
const localidade = (nome, municipio, lon, lat) => ({ geometry: { type: 'Point', coordinates: [lon, lat] }, properties: { nome, municipio } })
const LOCALIDADES = [localidade('Vila Central', 'Cantá', -60.5, 2.5), localidade('Vila <Nova>', 'Bonfim', -59.9, 3.3)]
const fogo = (id, extra = {}) => ({ id, ativo: true, areaKm2: 1, dias: 1, ultima: AGORA - 2 * 3600_000, centro: { lon: -60.5, lat: 2.6 }, ...extra })

describe('lugar mais próximo', () => {
  it('mede a distância em km (um décimo de grau de latitude são 11 km)', () => {
    expect(distanciaKm({ lon: -60.5, lat: 2.5 }, { lon: -60.5, lat: 2.6 })).toBeCloseTo(11.1, 0)
    expect(distanciaKm({ lon: -60.5, lat: 2.5 }, { lon: -60.5, lat: 2.5 })).toBe(0)
  })

  it('acha a localidade mais próxima, com o município dela', () => {
    const lugar = lugarMaisProximo({ lon: -60.5, lat: 2.6 }, LOCALIDADES)
    expect(lugar.nome).toBe('Vila Central')
    expect(lugar.municipio).toBe('Cantá')
    expect(Math.round(lugar.km)).toBe(11)
  })

  it('sem localidades ou sem ponto, não inventa lugar', () => {
    expect(lugarMaisProximo({ lon: -60.5, lat: 2.6 }, [])).toBeNull()
    expect(lugarMaisProximo(null, LOCALIDADES)).toBeNull()
    expect(textoDoLugar(null)).toBe('')
  })

  it('diz a distância em palavras, sem casas decimais', () => {
    expect(textoDoLugar({ nome: 'Vila Central', municipio: 'Cantá', km: 11.2 })).toBe('A 11 km de Vila Central (Cantá)')
    expect(textoDoLugar({ nome: 'Vila Central', municipio: 'Cantá', km: 0.4 })).toBe('Junto de Vila Central (Cantá)')
    expect(textoDoLugar({ nome: 'Vila Central', municipio: '', km: 30 })).toBe('A 30 km de Vila Central')
  })
})

describe('há quanto tempo o satélite viu o fogo', () => {
  it('em horas até dois dias, depois em dias', () => {
    expect(textoDoTempo(AGORA - 20 * 60_000, AGORA)).toBe('há menos de 1 h')
    expect(textoDoTempo(AGORA - 5.4 * 3600_000, AGORA)).toBe('há 5 h')
    expect(textoDoTempo(AGORA - 54 * 3600_000, AGORA)).toBe('há 2 dias')
    expect(textoDoTempo(NaN, AGORA)).toBe('')
  })
})

describe('lista de fogos', () => {
  const lista = fogosParaLista(
    [
      fogo(1, { ativo: false, areaKm2: 50 }),
      fogo(2, { areaKm2: 3 }),
      fogo(3, { areaKm2: 10.8, dias: 4 }),
      fogo(4, { areaKm2: 0.5, centro: null }),
    ],
    LOCALIDADES,
  )

  it('os ativos vêm antes dos que estão em observação, e os maiores primeiro', () => {
    expect(lista.map((f) => f.id)).toEqual([3, 2, 4, 1])
  })

  it('cada fogo leva o lugar mais próximo', () => {
    expect(lista[0].lugar.nome).toBe('Vila Central')
    expect(lista[2].lugar).toBeNull()
  })

  it('cada item é um botão com o lugar, a área e há quanto tempo foi visto', () => {
    const html = htmlListaDeFogos(lista, { agora: AGORA })
    expect(html.match(/<button/g)).toHaveLength(4)
    expect(html).toContain('data-id="3"')
    expect(html).toContain('A 11 km de Vila Central (Cantá)')
    expect(html).toContain('10,8 km²')
    expect(html).toContain('ativo há 4 dias')
    expect(html).toContain('visto há 2 h')
    expect(html).toContain('em observação')
  })

  it('sem lugar conhecido, o título é o número do evento', () => {
    expect(htmlListaDeFogos(lista, { agora: AGORA })).toContain('Evento 4')
  })

  it('mostra só os primeiros e oferece os demais num botão', () => {
    const html = htmlListaDeFogos(lista, { agora: AGORA, maximo: 2 })
    expect(html.match(/data-id=/g)).toHaveLength(2)
    expect(html).toContain('Ver mais 2 fogos')
    expect(htmlListaDeFogos(lista, { agora: AGORA, maximo: 3 })).toContain('Ver mais 1 fogo')
    expect(htmlListaDeFogos(lista, { agora: AGORA, maximo: 4 })).not.toContain('Ver mais')
  })

  it('escapa os nomes que vêm de cadastro público', () => {
    const html = htmlListaDeFogos(fogosParaLista([fogo(9, { centro: { lon: -59.9, lat: 3.3 } })], LOCALIDADES), { agora: AGORA })
    expect(html).toContain('Vila &lt;Nova&gt;')
    expect(html).not.toContain('<Nova>')
  })

  it('sem fogo nenhum, diz o que fazer', () => {
    expect(htmlListaDeFogos([], { agora: AGORA })).toContain('Nenhum evento de fogo')
  })
})
