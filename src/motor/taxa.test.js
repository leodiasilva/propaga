import { describe, expect, it } from 'vitest'
import { CLASSE } from './parametros.js'
import { AJUSTES_NEUTROS, comportamento, fatorDeDeclive, taxaNaDirecao } from './taxa.js'

const clima = (extra = {}) => ({
  ventoKmh: 20,
  umidadeCapim: 6,
  curaCapim: 100,
  umidadeSerrapilheira: 15,
  ...extra,
})

describe('taxa de propagação no lavrado', () => {
  it('cresce com o vento', () => {
    const fraco = comportamento(CLASSE.LAVRADO, clima({ ventoKmh: 5 })).cabeca
    const forte = comportamento(CLASSE.LAVRADO, clima({ ventoKmh: 30 })).cabeca
    expect(forte).toBeGreaterThan(fraco * 2)
  })

  it('é contínua na passagem de 5 km/h de vento', () => {
    const antes = comportamento(CLASSE.LAVRADO, clima({ ventoKmh: 4.999 })).cabeca
    const depois = comportamento(CLASSE.LAVRADO, clima({ ventoKmh: 5.001 })).cabeca
    expect(Math.abs(antes - depois)).toBeLessThan(0.05)
  })

  it('cai com a umidade do capim e com capim verde', () => {
    const seco = comportamento(CLASSE.LAVRADO, clima()).cabeca
    const umido = comportamento(CLASSE.LAVRADO, clima({ umidadeCapim: 15 })).cabeca
    const verde = comportamento(CLASSE.LAVRADO, clima({ curaCapim: 60 })).cabeca
    expect(umido).toBeLessThan(seco / 2)
    expect(verde).toBeLessThan(seco / 2)
  })

  it('com vento de 20 km/h e capim seco fica na ordem de dezenas de m/min', () => {
    const { cabeca } = comportamento(CLASSE.LAVRADO, clima())
    expect(cabeca).toBeGreaterThan(40)
    expect(cabeca).toBeLessThan(120)
  })
})

describe('taxa de propagação na floresta', () => {
  it('é zero quando a serrapilheira está acima do limiar', () => {
    const { cabeca } = comportamento(CLASSE.FLORESTA, clima({ umidadeSerrapilheira: 23 }))
    expect(cabeca).toBe(0)
  })

  it('é lenta quando a serrapilheira está seca', () => {
    const { cabeca } = comportamento(CLASSE.FLORESTA, clima({ umidadeSerrapilheira: 10 }))
    expect(cabeca).toBeGreaterThanOrEqual(0.2)
    expect(cabeca).toBeLessThanOrEqual(0.5)
  })

  it('é muito mais lenta que o lavrado nas mesmas condições', () => {
    const lavrado = comportamento(CLASSE.LAVRADO, clima()).cabeca
    const floresta = comportamento(CLASSE.FLORESTA, clima()).cabeca
    expect(lavrado).toBeGreaterThan(floresta * 50)
  })
})

describe('campo úmido', () => {
  it('por ora queima como o lavrado', () => {
    expect(comportamento(CLASSE.CAMPO_UMIDO, clima())).toEqual(comportamento(CLASSE.LAVRADO, clima()))
  })
})

describe('classes que não queimam', () => {
  it('água e área sem combustível têm taxa zero', () => {
    expect(comportamento(CLASSE.NAO_QUEIMA, clima()).cabeca).toBe(0)
  })
})

describe('forma elíptica', () => {
  it('sem vento é um círculo', () => {
    const c = comportamento(CLASSE.LAVRADO, clima({ ventoKmh: 0 }))
    expect(c.excentricidade).toBe(0)
    expect(taxaNaDirecao(c, 0)).toBeCloseTo(taxaNaDirecao(c, Math.PI), 6)
  })

  it('com vento, a cabeça é mais rápida que o flanco, e o flanco mais que a retaguarda', () => {
    const c = comportamento(CLASSE.LAVRADO, clima())
    const cabeca = taxaNaDirecao(c, 0)
    const flanco = taxaNaDirecao(c, Math.PI / 2)
    const retaguarda = taxaNaDirecao(c, Math.PI)
    expect(cabeca).toBeCloseTo(c.cabeca, 6)
    expect(cabeca).toBeGreaterThan(flanco * 3)
    expect(flanco).toBeGreaterThan(retaguarda)
    expect(retaguarda).toBeGreaterThan(0)
  })
})

describe('ajustes de calibração', () => {
  it('neutros não mudam nada', () => {
    for (const classe of Object.values(CLASSE)) {
      expect(comportamento(classe, clima(), AJUSTES_NEUTROS)).toEqual(comportamento(classe, clima()))
    }
  })

  it('o multiplicador de velocidade vale só para a sua classe', () => {
    const ajustes = { ...AJUSTES_NEUTROS, velocidade: { ...AJUSTES_NEUTROS.velocidade, [CLASSE.LAVRADO]: 0.5 } }
    expect(comportamento(CLASSE.LAVRADO, clima(), ajustes).cabeca).toBeCloseTo(
      comportamento(CLASSE.LAVRADO, clima()).cabeca / 2,
      9,
    )
    expect(comportamento(CLASSE.PASTO, clima(), ajustes)).toEqual(comportamento(CLASSE.PASTO, clima()))
  })

  it('o fator de vento equivale a um vento menor', () => {
    const ajustes = { ...AJUSTES_NEUTROS, vento: 0.5 }
    expect(comportamento(CLASSE.LAVRADO, clima({ ventoKmh: 20 }), ajustes)).toEqual(
      comportamento(CLASSE.LAVRADO, clima({ ventoKmh: 10 })),
    )
  })

  it('o fator da elipse alonga ou arredonda a mancha sem mudar a cabeça', () => {
    const fina = comportamento(CLASSE.LAVRADO, clima(), { ...AJUSTES_NEUTROS, elipse: 1.5 })
    const base = comportamento(CLASSE.LAVRADO, clima())
    expect(fina.cabeca).toBe(base.cabeca)
    expect(fina.excentricidade).toBeGreaterThan(base.excentricidade)
  })
})

describe('declividade', () => {
  const graus = (g) => Math.tan((g * Math.PI) / 180) * 100 // subida em 100 m

  it('terreno plano ou sem altitude não muda a velocidade', () => {
    expect(fatorDeDeclive(0, 100)).toBe(1)
    expect(fatorDeDeclive(Number.NaN, 100)).toBe(1)
  })

  it('no aclive a velocidade dobra a cada 10 graus, até 20 graus', () => {
    expect(fatorDeDeclive(graus(10), 100)).toBeCloseTo(2, 6)
    expect(fatorDeDeclive(graus(20), 100)).toBeCloseTo(4, 6)
    expect(fatorDeDeclive(graus(40), 100)).toBeCloseTo(4, 6)
  })

  it('no declive a velocidade cai, mas nunca abaixo da metade', () => {
    const f10 = fatorDeDeclive(-graus(10), 100)
    expect(f10).toBeCloseTo(2 / 3, 6)
    expect(fatorDeDeclive(-graus(20), 100)).toBeGreaterThan(0.5)
  })
})

describe('derrubada recente', () => {
  it('queima como capim baixo, exposta ao vento, e muito mais rápido que a mata em pé', () => {
    const derrubada = comportamento(CLASSE.DERRUBADA, clima())
    expect(derrubada).toEqual(comportamento(CLASSE.PASTO, clima()))
    expect(derrubada.excentricidade).toBeGreaterThan(0)
    expect(derrubada.cabeca).toBeGreaterThan(comportamento(CLASSE.FLORESTA, clima()).cabeca * 5)
  })
})
