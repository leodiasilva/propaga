import { describe, expect, it } from 'vitest'
import { CLASSE } from '../motor/parametros.js'
import { FONTES } from './dominio.js'
import { reconstituir, reconstituirCompleto, reconstituirContinua, reconstituirMedidas, resumirLeitura, semDecaimento } from './reconstituir.js'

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

describe('resumirLeitura', () => {
  it('resume cada segmento sem levar os vetores da grade', () => {
    const { leituras } = reconstituir({ observacoes, janela, classes: classes(), climas })
    const resumo = resumirLeitura(leituras.tipico)
    // sem meia-vida nos ajustes, a leitura é uma só: o cenário de referência
    expect(resumo.rotulo).toBe('Referência')
    expect(resumo.medidas).toEqual(leituras.tipico.medidas)
    expect(resumo.segmentos).toHaveLength(2)
    expect(resumo.segmentos[0]).toMatchObject({ k: 1, de: 0, ate: 3 * HORA, horas: 3 })
    expect(resumo.segmentos[0].novas).toBeGreaterThan(0)
    expect(resumo.segmentos[0].chegada).toBeUndefined()
  })
})

describe('reconstituirCompleto', () => {
  it('devolve as duas leituras resumidas e a corrida contínua em tempo real', () => {
    const r = reconstituirCompleto({ observacoes, janela, classes: classes(), climas, ajustes: { decaimento: { meiaVidaHoras: 4 } } })
    expect(r.fonte).toBe(FONTES.AREA_INFLUENCIA.rotulo)
    expect(r.leituras.tipico.rotulo).toBe('Fogo típico')
    expect(r.leituras.livre.rotulo).toBe('Fogo livre')
    expect(r.continua.inicio).toBe(0)
    expect(r.continua.horizonteMin).toBe(360)
    // o domínio inteiro queima, e a última célula na hora da última observação
    const finitos = [...r.continua.chegada].filter(Number.isFinite)
    expect(finitos.length).toBeGreaterThan(50)
    expect(Math.max(...finitos)).toBeCloseTo(360, 5)
    expect(r.continua.extras).toEqual([])
  })

  it('a leitura contínua não usa a meia-vida', () => {
    const com = reconstituirCompleto({ observacoes, janela, classes: classes(), climas, ajustes: { decaimento: { meiaVidaHoras: 1 } } })
    const sem = reconstituirCompleto({ observacoes, janela, classes: classes(), climas, ajustes: {} })
    expect([...com.continua.chegada]).toEqual([...sem.continua.chegada])
  })
})

describe('as duas partes, em separado', () => {
  const entrada = () => ({ observacoes, janela, classes: classes(), climas, ajustes: { decaimento: { meiaVidaHoras: 4 } } })

  it('a contínua vem sem as medidas, e as medidas sem a contínua', () => {
    const c = reconstituirContinua(entrada())
    expect(c.continua.horizonteMin).toBe(360)
    expect(c.leituras).toBeUndefined()
    const m = reconstituirMedidas(entrada())
    expect(m.tipico.rotulo).toBe('Fogo típico')
    expect(m.livre.rotulo).toBe('Fogo livre')
    expect(m.continua).toBeUndefined()
  })

  it('sem meia-vida nos ajustes, as duas leituras são a mesma e vêm marcadas como iguais', () => {
    const m = reconstituirMedidas({ ...entrada(), ajustes: {} })
    expect(m.igual).toBe(true)
    expect(m.livre).toBe(m.tipico)
    expect(m.tipico.rotulo).toBe('Referência')
  })

  it('com meia-vida nos ajustes, são duas leituras diferentes, e o código segue preparado para elas', () => {
    const m = reconstituirMedidas(entrada())
    expect(m.igual).toBe(false)
    expect(m.livre).not.toBe(m.tipico)
    expect(m.tipico.rotulo).toBe('Fogo típico')
    expect(m.livre.rotulo).toBe('Fogo livre')
  })

  it('juntas, dão o mesmo que o cálculo completo', () => {
    const completo = reconstituirCompleto(entrada())
    expect([...reconstituirContinua(entrada()).continua.chegada]).toEqual([...completo.continua.chegada])
    expect(reconstituirMedidas(entrada())).toEqual(completo.leituras)
  })
})
