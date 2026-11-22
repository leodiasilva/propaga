import { describe, expect, it } from 'vitest'
import { GRUPOS, atividadeDoCaso } from './goes_atividade.mjs'

const caso = { inicio: '2024-02-25T05:30:00Z', fim: '2024-02-25T17:20:00Z', horas: 11.83 }
/** Série horária de 04h a 18h UTC com fogo nas horas citadas e a nuvem dada. */
function serie(horasComFogo, nuvem = 0) {
  const s = []
  for (let h = 4; h <= 18; h++) {
    const hora = `2024-02-25T${String(h).padStart(2, '0')}:00Z`
    s.push([hora, horasComFogo.includes(h) ? 2 : 0, 0, horasComFogo.includes(h) ? 30 : 0, nuvem, 0])
  }
  return { pixels: 10, serie: s }
}

describe('atividade do fogo pelo GOES num caso longo', () => {
  it('fogo visto nas duas últimas horas: ativo até o fim', () => {
    const a = atividadeDoCaso(caso, serie([6, 7, 8, 16]))
    expect(a.grupo).toBe(GRUPOS.ATIVO)
    expect(a.horasAtivas).toBe(caso.horas)
  })

  it('fogo some com céu limpo: parou, e o tempo ativo vai até meia hora depois da última detecção', () => {
    const a = atividadeDoCaso(caso, serie([5, 6, 7, 8]))
    expect(a.grupo).toBe(GRUPOS.PAROU)
    // última detecção às 08h; início às 05h30: 3 h
    expect(a.horasAtivas).toBeCloseTo(3, 6)
  })

  it('sem fogo no fim mas com nuvem: não dá para saber', () => {
    expect(atividadeDoCaso(caso, serie([6, 7], 8)).grupo).toBe(GRUPOS.ENCOBERTO)
  })

  it('nenhuma detecção com céu limpo: fogo pequeno demais para o GOES', () => {
    const a = atividadeDoCaso(caso, serie([]))
    expect(a.grupo).toBe(GRUPOS.NAO_VIU)
    expect(a.fracaoAtiva).toBe(0)
  })

  it('detecção só perto do início: tempo ativo mínimo de 1 h', () => {
    const a = atividadeDoCaso(caso, serie([5]))
    expect(a.grupo).toBe(GRUPOS.PAROU)
    expect(a.horasAtivas).toBe(1)
  })
})
