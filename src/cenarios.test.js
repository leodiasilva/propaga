import { describe, expect, it } from 'vitest'
import { ajustesDaVariacao, aplicarVariacao, envelope, VARIACOES } from './cenarios.js'
import { CLASSE } from './motor/parametros.js'
import { comportamento } from './motor/taxa.js'

describe('cenários da projeção', () => {
  const climas = [{ ventoKmh: 10, ventoDe: 350, umidadeCapim: 8, curaCapim: 95 }]

  it('o primeiro cenário é o de referência e não muda nada', () => {
    expect(VARIACOES[0].nome).toBe('referência')
    expect(aplicarVariacao(climas, VARIACOES[0])).toEqual(climas)
  })

  it('aplica vento, giro e umidade, com a direção entre 0 e 360 graus', () => {
    const [c] = aplicarVariacao(climas, { vento: 1.2, giro: 20, umidade: 0.5 })
    expect(c.ventoKmh).toBeCloseTo(12, 9)
    expect(c.ventoDe).toBe(10)
    expect(c.umidadeCapim).toBe(4)
    expect(c.curaCapim).toBe(95)
    const [d] = aplicarVariacao([{ ...climas[0], ventoDe: 5 }], { vento: 1, giro: -20, umidade: 1 })
    expect(d.ventoDe).toBe(345)
  })

  it('o fogo mais rápido multiplica a velocidade calibrada de todas as classes', () => {
    const ajustes = { velocidade: { [CLASSE.LAVRADO]: 0.3 }, vento: 1, elipse: 1 }
    expect(ajustesDaVariacao(ajustes, { velocidade: 1 })).toBe(ajustes)
    expect(ajustesDaVariacao(ajustes, VARIACOES[0])).toBe(ajustes)
    const rapido = ajustesDaVariacao(ajustes, { velocidade: 2 })
    expect(rapido.velocidade[CLASSE.LAVRADO]).toBeCloseTo(0.6, 9)
    expect(rapido.velocidade[CLASSE.PASTO]).toBe(2)
    expect(rapido.vento).toBe(1)
    expect(ajustes.velocidade[CLASSE.LAVRADO]).toBe(0.3)
  })

  it('a mata úmida continua sem queimar no fogo mais rápido', () => {
    const umida = { ventoKmh: 10, ventoDe: 0, umidadeCapim: 8, curaCapim: 95, umidadeSerrapilheira: 30 }
    const rapido = ajustesDaVariacao({}, { velocidade: 3 })
    expect(comportamento(CLASSE.FLORESTA, umida, rapido).cabeca).toBe(0)
  })

  it('com mataSeca, a serrapilheira fica no máximo nesse valor', () => {
    const umida = [{ ...climas[0], umidadeSerrapilheira: 30 }]
    expect(aplicarVariacao(umida, { vento: 1, giro: 0, umidade: 1, mataSeca: 15 })[0].umidadeSerrapilheira).toBe(15)
    const seca = [{ ...climas[0], umidadeSerrapilheira: 10 }]
    expect(aplicarVariacao(seca, { vento: 1, giro: 0, umidade: 1, mataSeca: 15 })[0].umidadeSerrapilheira).toBe(10)
    expect(aplicarVariacao(umida, VARIACOES[0])[0].umidadeSerrapilheira).toBe(30)
  })

  it('o envelope fica com a menor hora de chegada de cada célula', () => {
    const a = Float64Array.from([0, 10, Infinity, 50])
    const b = Float64Array.from([5, 3, 40, Infinity])
    expect([...envelope([a, b])]).toEqual([0, 3, 40, 50])
  })
})

describe('estradas e rios nos cenários adversos', () => {
  it('o cenário de fogo mais rápido tira o atrito das linhas', () => {
    const ajustes = { velocidade: {}, linhas: { 1: 5 } }
    const rapido = VARIACOES.find((v) => v.velocidade === 2)
    expect(ajustesDaVariacao(ajustes, rapido).linhas).toBeUndefined()
    expect(ajustesDaVariacao(ajustes, VARIACOES[0]).linhas).toEqual({ 1: 5 })
  })
})

describe('enfraquecimento nos cenários adversos', () => {
  it('só o de referência enfraquece; todas as variações dos cenários adversos são fogo livre', () => {
    const ajustes = { velocidade: {}, decaimento: { meiaVidaHoras: 4 } }
    expect(ajustesDaVariacao(ajustes, VARIACOES[0]).decaimento).toEqual({ meiaVidaHoras: 4 })
    for (const v of VARIACOES.slice(1)) expect(ajustesDaVariacao(ajustes, v).decaimento).toBeUndefined()
  })
})
