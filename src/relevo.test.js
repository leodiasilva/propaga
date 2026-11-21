import { describe, expect, it } from 'vitest'
import { decodificarAltitude, montarAltitude } from './relevo.js'

describe('altitude codificada em RGB', () => {
  it('lê R * 256 + G e marca sem dado quando B é zero', () => {
    const px = Uint8Array.from([
      0, 85, 255, 255, // 85 m
      10, 252, 255, 255, // 2812 m (Monte Roraima)
      0, 0, 0, 255, // sem dado
    ])
    const a = decodificarAltitude(px)
    expect(a[0]).toBe(85)
    expect(a[1]).toBe(2812)
    expect(Number.isNaN(a[2])).toBe(true)
  })

  it('preenche com NaN o que cai fora dos blocos carregados', () => {
    const meta = { colunas: 4, linhas: 4, bloco: 2 }
    const blocos = new Map([['c0_l0', Float32Array.from([1, 2, 3, 4])]])
    const janela = montarAltitude(meta, 1, 1, 2, blocos)
    expect(janela[0]).toBe(4)
    expect(Number.isNaN(janela[1])).toBe(true)
    expect(Number.isNaN(janela[3])).toBe(true)
  })
})
