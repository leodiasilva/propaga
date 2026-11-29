// Os números publicados da validação de até 3 h têm de sair da tabela
// docs/reproducao/pares_de_teste.csv. Se o calibracao.json ou a tabela mudarem
// e deixarem de bater, este teste falha, e a publicação da demo para.
// Tolerância: 0,0001 nas frações e 0,001 na razão, o arredondamento do
// calibracao.json.

import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import calibracao from './motor/calibracao.json'

const [, ...linhas] = readFileSync(new URL('../docs/reproducao/pares_de_teste.csv', import.meta.url), 'utf8').trim().split(/\r?\n/)
const pares = linhas.map((l) => {
  const [evento, , , classe, obs, sim, pior] = l.split(',')
  return { evento, classe: Number(classe), obs: Number(obs), sim: Number(sim), pior: Number(pior) }
})
const CELULA = 111
// valor medido do piso (dados/trabalho/piso_de_medida.json); o publicado é arredondado para 377 m
const PISO = 377.0866602321738
const razao = (r) => Math.max(r.sim, CELULA / 2) / r.obs
const mediana = (v) => [...v].sort((a, b) => a - b)[Math.floor(v.length / 2)]
const medir = (lista) => {
  const razoes = lista.map(razao)
  return {
    casos: lista.length,
    dentroDoDobro: razoes.filter((x) => x >= 0.5 && x <= 2).length / lista.length,
    erroPerigoso: razoes.filter((x) => x < 0.5).length / lista.length,
    razaoMediana: mediana(razoes),
  }
}

describe('números publicados da validação, refeitos da tabela dos pares de teste', () => {
  const v = calibracao.validacao

  it('a tabela tem os 1.206 pares curtos de teste, e 335 ficam fora da medida', () => {
    expect(pares).toHaveLength(1206)
    expect(pares.filter((r) => r.obs < CELULA)).toHaveLength(335)
  })

  it('todos os pares em que o fogo cresceu', () => {
    const m = medir(pares.filter((r) => r.obs >= CELULA))
    expect(m.casos).toBe(v.casos)
    expect(m.dentroDoDobro).toBeCloseTo(v.dentroDoDobro, 4)
    expect(m.erroPerigoso).toBeCloseTo(v.erroPerigoso, 4)
    expect(m.razaoMediana).toBeCloseTo(v.razaoMediana, 3)
  })

  it('pares acima do piso de medida', () => {
    const m = medir(pares.filter((r) => r.obs >= PISO))
    expect(m.casos).toBe(v.acimaDoPiso.casos)
    expect(m.dentroDoDobro).toBeCloseTo(v.acimaDoPiso.dentroDoDobro, 4)
    expect(m.erroPerigoso).toBeCloseTo(v.acimaDoPiso.erroPerigoso, 4)
    expect(m.razaoMediana).toBeCloseTo(v.acimaDoPiso.razaoMediana, 3)
  })

  it('derrubada recente: o exagero que a tela e o README declaram', () => {
    const m = medir(pares.filter((x) => x.classe === 5 && x.obs >= CELULA))
    expect(m.casos).toBe(8)
    expect(m.razaoMediana).toBeGreaterThan(3.5)
    expect(m.razaoMediana).toBeLessThan(4.5)
    expect(m.dentroDoDobro).toBeCloseTo(0.25, 2)
  })

  it('uma previsão constante de 377 m fica dentro do dobro mais vezes que o motor', () => {
    const lista = pares.filter((r) => r.obs >= CELULA)
    const constante = lista.filter((r) => PISO / r.obs >= 0.5 && PISO / r.obs <= 2).length / lista.length
    expect(constante).toBeCloseTo(0.751, 3)
    expect(constante).toBeGreaterThan(medir(lista).dentroDoDobro)
  })
})
