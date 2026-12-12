import { readFileSync } from 'node:fs'
import { describe, expect, it, vi } from 'vitest'
import { CREDITO_DO_RISCO, criarCamadaDoRisco, dataDoRisco, htmlLegendaDoRisco, idadeDoRiscoEmDias, lerInfoDoRisco, textoDoRisco } from './risco_fogo.js'

const INFO = {
  data: '2026-12-11',
  imagem: 'risco_fogo.png',
  cantos: [[-64.9, 5.35], [-58.8, 5.35], [-58.8, -1.65], [-64.9, -1.65]],
  classes: [
    { nome: 'Mínimo', faixa: 'abaixo de 0,15', cor: '#8fbf6a' },
    { nome: 'Crítico', faixa: 'acima de 0,95', cor: '#7a1230' },
  ],
}

describe('lerInfoDoRisco', () => {
  it('aceita o formato do script', () => {
    expect(lerInfoDoRisco({ ...INFO, credito: 'x' })).toEqual(INFO)
  })
  it('recusa o que veio sem data, sem cantos, sem classes ou com imagem de outro lugar', () => {
    expect(lerInfoDoRisco(null)).toBeNull()
    expect(lerInfoDoRisco({ ...INFO, data: 'ontem' })).toBeNull()
    expect(lerInfoDoRisco({ ...INFO, cantos: [[0, 0]] })).toBeNull()
    expect(lerInfoDoRisco({ ...INFO, classes: [] })).toBeNull()
    expect(lerInfoDoRisco({ ...INFO, classes: [{ nome: 'x', faixa: 'y', cor: 'red; background: url(x)' }] })).toBeNull()
    expect(lerInfoDoRisco({ ...INFO, imagem: 'https://outro.lugar/x.png' })).toBeNull()
  })
  it('o arquivo publicado com o site está no formato e traz o crédito do INPE', () => {
    const publicado = JSON.parse(readFileSync(new URL('../../public/dados/risco_fogo/risco_fogo.json', import.meta.url), 'utf8'))
    expect(lerInfoDoRisco(publicado)).not.toBeNull()
    expect(publicado.credito).toBe(CREDITO_DO_RISCO)
    expect(publicado.classes.map((c) => c.nome)).toEqual(['Mínimo', 'Baixo', 'Médio', 'Alto', 'Crítico'])
  })
})

describe('textos da camada', () => {
  it('escreve a data do dado por extenso em números', () => {
    expect(dataDoRisco('2026-12-11')).toBe('11/12/2026')
  })
  it('conta os dias desde a data do dado', () => {
    expect(idadeDoRiscoEmDias('2026-12-11', new Date(2026, 11, 12, 9))).toBe(1)
    expect(idadeDoRiscoEmDias('2026-12-11', new Date(2026, 11, 11, 23))).toBe(0)
    expect(idadeDoRiscoEmDias('2026-12-11', new Date(2026, 11, 20, 1))).toBe(9)
  })
  it('diz a data, que é do INPE, que não é modelo do Propaga e que não é ao vivo', () => {
    const texto = textoDoRisco(INFO, new Date(2026, 11, 14, 9))
    expect(texto).toContain('11/12/2026')
    expect(texto).toContain('de 3 dias atrás')
    expect(texto).toContain('Risco de Fogo: Programa Queimadas, INPE.')
    expect(texto).toContain('Não é modelo do Propaga')
    expect(texto).toContain('não se atualiza sozinho')
    expect(textoDoRisco(INFO, new Date(2026, 11, 12, 9))).toContain('(de ontem)')
  })
  it('monta a legenda com as classes e as faixas', () => {
    const html = htmlLegendaDoRisco(INFO)
    expect(html).toContain('background: #8fbf6a')
    expect(html).toContain('Crítico <span class="nota">(acima de 0,95)</span>')
  })
})

describe('criarCamadaDoRisco', () => {
  const montar = (buscar) => {
    const camadas = new Set()
    const mapa = {
      addSource: vi.fn(),
      addLayer: vi.fn((c) => camadas.add(c.id)),
      getLayer: (id) => camadas.has(id),
      setLayoutProperty: vi.fn(),
    }
    const ouvintes = []
    const caixa = { checked: false, addEventListener: (_, f) => ouvintes.push(f) }
    const nota = { textContent: '' }
    const legenda = { innerHTML: '', hidden: true }
    criarCamadaDoRisco({ mapa, caixa, nota, legenda, base: '/dados/risco_fogo/', buscar })
    return { mapa, caixa, nota, legenda, mudar: () => ouvintes[0]() }
  }

  it('não pede nada enquanto a caixa está desligada e carrega uma vez só ao ligar', async () => {
    const buscar = vi.fn(async () => ({ ok: true, json: async () => INFO }))
    const t = montar(buscar)
    expect(buscar).not.toHaveBeenCalled()
    t.caixa.checked = true
    await t.mudar()
    expect(buscar).toHaveBeenCalledWith('/dados/risco_fogo/risco_fogo.json')
    expect(t.mapa.addSource).toHaveBeenCalledWith('risco-fogo', { type: 'image', url: '/dados/risco_fogo/risco_fogo.png', coordinates: INFO.cantos })
    expect(t.nota.textContent).toContain('11/12/2026')
    expect(t.legenda.hidden).toBe(false)
    t.caixa.checked = false
    await t.mudar()
    expect(t.mapa.setLayoutProperty).toHaveBeenLastCalledWith('risco-fogo', 'visibility', 'none')
    expect(t.legenda.hidden).toBe(true)
    t.caixa.checked = true
    await t.mudar()
    expect(buscar).toHaveBeenCalledTimes(1)
  })

  it('se o arquivo faltar, desmarca a caixa, avisa e não mexe no mapa', async () => {
    const aviso = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const t = montar(async () => ({ ok: false, status: 404 }))
    t.caixa.checked = true
    await t.mudar()
    expect(t.caixa.checked).toBe(false)
    expect(t.nota.textContent).toContain('Não foi possível carregar o Risco de Fogo do INPE')
    expect(t.mapa.addSource).not.toHaveBeenCalled()
    aviso.mockRestore()
  })

  it('se o mapa recusar a camada, trata como falha em vez de dizer que carregou', async () => {
    const aviso = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const t = montar(async () => ({ ok: true, json: async () => INFO }))
    t.mapa.addLayer = vi.fn() // recusa calada, como o MapLibre faz
    t.caixa.checked = true
    await t.mudar()
    expect(t.caixa.checked).toBe(false)
    expect(t.nota.textContent).toContain('Não foi possível')
    expect(t.legenda.hidden).toBe(true)
    aviso.mockRestore()
  })

  it('sem a caixa na página, não faz nada', () => {
    expect(() => criarCamadaDoRisco({ mapa: {}, caixa: null, base: '/' })).not.toThrow()
  })
})
