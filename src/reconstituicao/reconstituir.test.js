import { describe, expect, it } from 'vitest'
import { CLASSE } from '../motor/parametros.js'
import { FONTES } from './dominio.js'
import { reconstituir, semDecaimento } from './reconstituir.js'

const HORA = 3600000
const N = 40
const janela = { oeste: 0, norte: 0.04, celulaGraus: 0.001, n: N, celula: 111 }
const quadrado = (lon, lat, meio) => ({
  type: 'Polygon',
  coordinates: [[[lon - meio, lat - meio], [lon + meio, lat - meio], [lon + meio, lat + meio], [lon - meio, lat + meio], [lon - meio, lat - meio]]],
})
const obs = (meio, h) => ({ tempo: h * HORA, areaHa: 1, focos: 1, geometria: quadrado(0.02, 0.02, meio) })
const climas = Array.from({ length: 12 }, (_, i) => ({
  tempo: i * HORA,
  horaLocal: (i + 20) % 24,
  ventoKmh: 10,
  ventoDe: 90,
  umidadeCapim: 8,
  curaCapim: 95,
  umidadeSerrapilheira: 30,
}))

const observacoes = [obs(0.003, 0), obs(0.006, 3), obs(0.01, 6)]
const classes = () => new Uint8Array(N * N).fill(CLASSE.LAVRADO)

describe('semDecaimento', () => {
  it('tira só a meia-vida dos ajustes, sem alterar o original', () => {
    const ajustes = { velocidade: { 1: 2 }, decaimento: { meiaVidaHoras: 4 } }
    expect(semDecaimento(ajustes)).toEqual({ velocidade: { 1: 2 } })
    expect(ajustes.decaimento).toEqual({ meiaVidaHoras: 4 })
    expect(semDecaimento(undefined)).toEqual({})
  })
})

describe('reconstituir', () => {
  it('reúne o domínio e as duas leituras, fogo típico e fogo livre, com as quatro medidas', () => {
    const ajustes = { decaimento: { meiaVidaHoras: 4 } }
    const r = reconstituir({ observacoes, janela, classes: classes(), climas, ajustes })
    expect(r.dominio.fonte).toBe(FONTES.AREA_INFLUENCIA)
    expect(r.observada).toHaveLength(N * N)
    expect(r.leituras.tipico.rotulo).toBe('Fogo típico')
    expect(r.leituras.livre.rotulo).toBe('Fogo livre')
    for (const leitura of Object.values(r.leituras)) {
      expect(leitura.segmentos).toHaveLength(2)
      expect(leitura.medidas.observacoes).toBe(3)
      expect(leitura.medidas.alcance).toBeGreaterThan(0)
    }
  })

  it('sem a meia-vida o fogo é mais rápido: alcança pelo menos tanto quanto o típico', () => {
    const ajustes = { decaimento: { meiaVidaHoras: 1 } }
    const { leituras } = reconstituir({ observacoes, janela, classes: classes(), climas, ajustes })
    expect(leituras.livre.medidas.alcance).toBeGreaterThanOrEqual(leituras.tipico.medidas.alcance)
  })

  it('sem meia-vida nos ajustes, as duas leituras são a mesma corrida', () => {
    const { leituras } = reconstituir({ observacoes, janela, classes: classes(), climas, ajustes: {} })
    expect(leituras.livre).toBe(leituras.tipico)
  })

  it('o mesmo evento dá sempre as mesmas medidas', () => {
    const rodar = () => reconstituir({ observacoes, janela, classes: classes(), climas }).leituras.tipico.medidas
    expect(rodar()).toEqual(rodar())
  })
})
