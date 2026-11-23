import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { camposDoPacote, diaEmBoaVista } from './alinhar_vitrine.mjs'

const lerJson = (c) => JSON.parse(readFileSync(new URL(`../../public/dados/reconstituicao/${c}`, import.meta.url), 'utf8'))

describe('lista da vitrine igual à ficha', () => {
  it('o dia é o de Boa Vista (UTC-4): 02h UTC ainda é o dia anterior', () => {
    expect(diaEmBoaVista(Date.UTC(2026, 9, 2, 2))).toBe('2026-10-01')
    expect(diaEmBoaVista(Date.UTC(2026, 9, 2, 13))).toBe('2026-10-02')
  })

  it('os campos saem das observações do pacote', () => {
    const c = camposDoPacote({
      observacoes: [
        { tempo: Date.UTC(2026, 8, 28, 17), areaHa: 10 },
        { tempo: Date.UTC(2026, 9, 17, 18), areaHa: 703.04 },
      ],
    })
    expect(c).toEqual({ inicio: '2026-09-28', fim: '2026-10-17', ha: 703, passagens: 2 })
  })

  it('cada evento da vitrine diz o que o pacote diz (o número que a ficha mostra)', () => {
    for (const e of lerJson('vitrine.json').eventos) {
      const { passagens, inicio, fim, ha } = camposDoPacote(lerJson(`pacotes/${e.id}.json`))
      expect({ passagens: e.passagens, inicio: e.inicio, fim: e.fim, ha: e.ha }).toEqual({ passagens, inicio, fim, ha })
    }
  })
})
