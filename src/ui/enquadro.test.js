import { describe, expect, it } from 'vitest'
import { ajustarMargens, margensDoMapa } from './enquadro.js'

describe('ajustarMargens', () => {
  it('deixa as margens como estão quando o mapa é grande o bastante', () => {
    const m = { top: 60, bottom: 130, left: 60, right: 60 }
    expect(ajustarMargens({ width: 900, height: 700 }, m)).toEqual(m)
  })

  it('no celular com a folha aberta, as margens somam no máximo metade do mapa', () => {
    // o caso do ensaio: mapa de 375 por 52 px, margens de 60 + 130
    const r = ajustarMargens({ width: 375, height: 52 }, { top: 60, bottom: 130, left: 60, right: 60 })
    expect(r.top + r.bottom).toBeLessThanOrEqual(26)
    expect(r.top + r.bottom).toBeGreaterThan(0)
    expect(r.left + r.right).toBe(120)
  })

  it('mantém a proporção entre as margens do mesmo eixo', () => {
    const r = ajustarMargens({ width: 400, height: 200 }, { top: 60, bottom: 130, left: 0, right: 0 })
    expect(r.bottom).toBeGreaterThan(r.top * 2)
  })

  it('mapa sem tamanho (ainda oculto) zera as margens, em vez de falhar', () => {
    expect(ajustarMargens({ width: 0, height: 0 }, { top: 60, bottom: 130, left: 60, right: 60 })).toEqual({ top: 0, bottom: 0, left: 0, right: 0 })
  })
})

describe('margensDoMapa', () => {
  it('lê o tamanho do contêiner do mapa', () => {
    const mapa = { getContainer: () => ({ clientWidth: 375, clientHeight: 100 }) }
    const r = margensDoMapa(mapa, { top: 60, bottom: 130, left: 10, right: 10 })
    expect(r.top + r.bottom).toBeLessThanOrEqual(50)
  })
})
