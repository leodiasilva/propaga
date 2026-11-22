import { describe, expect, it } from 'vitest'
import { CLASSE } from '../../src/motor/parametros.js'
import { recortarJanela, rodarEvento } from './lib.mjs'

const HORA = 3600000

describe('recortarJanela', () => {
  it('copia da grade global as classes e as altitudes da janela', () => {
    const grade = Uint8Array.from({ length: 100 }, (_, i) => i)
    const altitude = Float32Array.from({ length: 100 }, (_, i) => i * 10)
    const { classes, elevacao } = recortarJanela({ meta: { colunas: 10, linhas: 10 }, grade, altitude }, { col0: 2, lin0: 3, n: 4 })
    expect(classes[0]).toBe(32) // linha 3, coluna 2
    expect(classes[4 + 1]).toBe(43) // linha 4, coluna 3
    expect(elevacao[0]).toBe(320)
  })

  it('sem altitude (fora do Brasil), não há elevação', () => {
    const grade = new Uint8Array(100)
    const r = recortarJanela({ meta: { colunas: 10, linhas: 10 }, grade, altitude: null }, { col0: 0, lin0: 0, n: 3 })
    expect(r.elevacao).toBeNull()
  })
})

// grade de 400 x 400 células de 0,001 grau, toda de lavrado; evento em lon 0,2 e lat 0,2
const combustivel = {
  meta: { oeste: 0, norte: 0.4, celulaGraus: 0.001, colunas: 400, linhas: 400 },
  grade: new Uint8Array(400 * 400).fill(CLASSE.LAVRADO),
  altitude: null,
}
const quadrado = (meio) => ({
  type: 'Polygon',
  coordinates: [[[0.2 - meio, 0.2 - meio], [0.2 + meio, 0.2 - meio], [0.2 + meio, 0.2 + meio], [0.2 - meio, 0.2 + meio], [0.2 - meio, 0.2 - meio]]],
})
const passagem = (h, meio) => ({ tempo: Date.UTC(2026, 1, 16, 12) + h * HORA, areaHa: 10 * (h + 1), focos: 1, geometria: quadrado(meio) })
const passagens = [passagem(0, 0.004), passagem(3, 0.007), passagem(6, 0.01), passagem(9, 0.013)]

const dependencias = (lista = passagens) => ({
  combustivel,
  ajustes: {},
  buscar: async () => lista,
  clima: async ({ inicio, fim }) => {
    const horas = []
    for (let t = Math.floor(inicio / HORA) * HORA; t <= fim + 24 * HORA; t += HORA) {
      horas.push({ tempo: t, horaLocal: (new Date(t).getUTCHours() + 20) % 24, ventoKmh: 10, ventoDe: 90, umidadeCapim: 8, curaCapim: 95, umidadeSerrapilheira: 30 })
    }
    return horas
  },
  mata: async () => ({ dias: 12, umidade: 15 }),
})

describe('rodarEvento', () => {
  it('roda um evento e devolve as medidas e o resumo por passagem', async () => {
    const r = await rodarEvento(123, dependencias())
    expect(r.fonte).toBe('Área de influência (Censipam)')
    expect(r.observacoes).toBe(4)
    const { tipico, livre } = r.leituras
    expect(tipico.segmentos).toHaveLength(3)
    expect(tipico.medidas.observacoes).toBe(4)
    expect(tipico.segmentos[0]).toMatchObject({ k: 1 })
    expect(tipico.segmentos[0].novas).toBeGreaterThan(0)
    expect(livre.medidas).toEqual(tipico.medidas) // sem meia-vida nos ajustes, é a mesma corrida
  })

  it('com meia-vida nos ajustes, o fogo livre alcança pelo menos o que o típico alcança', async () => {
    const d = { ...dependencias(), ajustes: { decaimento: { meiaVidaHoras: 1 } } }
    const { tipico, livre } = (await rodarEvento(123, d)).leituras
    expect(livre.rotulo).toBe('Fogo livre')
    expect(livre.medidas.alcance).toBeGreaterThanOrEqual(tipico.medidas.alcance)
  })

  it('recusa evento com menos de 3 observações', async () => {
    await expect(rodarEvento(123, dependencias(passagens.slice(0, 2)))).rejects.toThrow(/menos de 3 observações/)
  })

  it('recusa evento grande demais para a janela, com o motivo', async () => {
    const grande = [passagem(0, 0.1), passagem(3, 0.3), passagem(6, 0.45)]
    await expect(rodarEvento(123, dependencias(grande))).rejects.toThrow(/grande demais/)
  })

  it('falha com clima faltando, em vez de seguir com NaN', async () => {
    const d = dependencias()
    d.clima = async () => {
      throw new Error('Open-Meteo: faltam dados em algumas horas do período')
    }
    await expect(rodarEvento(123, d)).rejects.toThrow(/faltam dados/)
  })
})
