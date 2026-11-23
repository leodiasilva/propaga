import { describe, expect, it } from 'vitest'
import { blocosDaValidacaoRecente, textoDaValidacao, textoDosCenarios, textoDosHorizontes } from './validacao.js'

describe('textoDaValidacao', () => {
  it('descreve o teste com o número de casos e o acerto antes e depois', () => {
    const texto = textoDaValidacao({
      validacao: { desde: '2025-07-01', maxHoras: 3, casos: 871, dentroDoDobro: 0.637, dentroDoDobroSemAjuste: 0.284 },
    })
    expect(texto).toContain('871 avanços')
    expect(texto).toContain('desde 07/2025')
    expect(texto).toContain('até 3 h')
    expect(texto).toContain('Em 64%')
    expect(texto).toContain('sem calibração: 28%')
    expect(texto).toMatch(/28%\)\.$/)
    const comMata = textoDaValidacao({
      validacao: { desde: '2025-07-01', maxHoras: 3, casos: 871, dentroDoDobro: 0.6, dentroDoDobroSemAjuste: 0.3, condicaoDaMata: 'seca' },
    })
    expect(comMata).toContain('com a mata em condição de queimar.')
  })

  it('a nota dos cenários diz quanto o pior caso cobriu nos testes', () => {
    expect(textoDosCenarios({ validacao: { piorCasoCobre: 0.878 } })).toContain('em 88% dos casos')
    expect(textoDosCenarios({})).toMatch(/^6 cenários/)
    expect(textoDosCenarios({})).not.toContain('Nos testes')
  })

  it('não mostra nada enquanto o motor não foi calibrado', () => {
    expect(textoDaValidacao({ ajustes: {} })).toBeNull()
    expect(textoDaValidacao(undefined)).toBeNull()
  })
})

describe('acerto por horizonte', () => {
  const base = { casos: 871, maxHoras: 3, dentroDoDobro: 0.615 }
  it('mostra o acerto até 3 h e de 6 a 12 h, e diz quando a projeção longa exagera', () => {
    const texto = textoDosHorizontes({ validacao: { ...base, longos: { horas: '6 a 12', casos: 1870, dentroDoDobro: 0.075, razaoMediana: 6.65 } } })
    expect(texto).toContain('Até 3 h: 62%')
    expect(texto).toContain('De 6 a 12 h: 8% (1.870 casos)')
    expect(texto).toContain('6,7 vezes')
  })

  it('sem exagero na mediana, não fala em exagerar; sem os longos, não mostra nada', () => {
    const texto = textoDosHorizontes({ validacao: { ...base, longos: { horas: '6 a 12', casos: 1870, dentroDoDobro: 0.5, razaoMediana: 1.2 } } })
    expect(texto).not.toContain('exagerar')
    expect(textoDosHorizontes({ validacao: base })).toBeNull()
  })
})

describe('validação recente: ruído de medida, erro perigoso e temporada', () => {
  // arquivo de mentira: nenhum número daqui vem do calibracao.json de verdade
  const calibracao = {
    validacao: {
      erroPerigoso: 0.1,
      pisoDeMedida: { metros: 400, p90Metros: 900, fracaoCurtosAbaixoDe2Pisos: 0.5 },
      acimaDoPiso: { casos: 100, dentroDoDobro: 0.7, razaoMediana: 0.9, erroPerigoso: 0.2 },
      temporadaAtual: {
        periodo: 'agosto a novembro de 2026',
        curtosAcimaDoPiso: { casos: 80, dentroDoDobro: 0.75, erroPerigoso: 0.08 },
        longosAtivos: { casos: 4, nota: 'poucos pares para medir' },
      },
      piorCasoElNino: { 2026: 0.94, '2023-24': 0.8 },
    },
  }
  const blocos = blocosDaValidacaoRecente(calibracao)
  const texto = (titulo) => blocos.find((b) => b.titulo.startsWith(titulo))?.texto ?? ''

  it('explica o ruído de medida do satélite e o acerto acima dele', () => {
    const t = texto('Acima do ruído')
    expect(t).toContain('400 m')
    expect(t).toContain('900 m')
    expect(t).toContain('100 avanços')
    expect(t).toContain('70%')
    expect(t).toContain('50%') // parcela dos avanços curtos que ficam no ruído
  })

  it('liga o erro que manda a equipe tarde à orientação de planejar pela hora mais cedo', () => {
    const t = texto('O erro que manda a equipe tarde')
    expect(t).toContain('10%')
    expect(t).toContain('20%')
    expect(t).toContain('abaixo da metade')
    expect(t).toContain('hora mais cedo')
  })

  it('dá o resultado da temporada atual, com o número de casos e o aviso de poucos casos', () => {
    const t = texto('Nesta temporada')
    expect(t).toContain('agosto a novembro de 2026')
    expect(t).toContain('80')
    expect(t).toContain('75%')
    expect(t).toContain('8%')
    expect(t).toContain('4 casos')
    expect(t).toContain('poucos pares para medir')
  })

  it('dá a cobertura do pior caso no El Niño', () => {
    const t = texto('El Niño')
    expect(t).toContain('94%')
    expect(t).toContain('80%')
    expect(t).toContain('2023-24')
  })

  it('sem os campos, não escreve nada e não quebra', () => {
    expect(blocosDaValidacaoRecente({})).toEqual([])
    expect(blocosDaValidacaoRecente({ validacao: { casos: 10 } })).toEqual([])
    expect(blocosDaValidacaoRecente({ validacao: { erroPerigoso: 0.1 } }).map((b) => b.titulo)).toEqual(['O erro que manda a equipe tarde.'])
  })
})
