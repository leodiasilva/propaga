import { describe, expect, it } from 'vitest'
import { blocosDaValidacaoRecente, definicaoDoAcerto, numerosDeConfianca, textoDaApresentacao, textoDaValidacao, textoDosCenarios, textoDosHorizontes } from './validacao.js'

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

  describe('com o recorte acima da incerteza do satélite, o número de destaque é o dele', () => {
    // arquivo de mentira: nenhum número daqui vem do calibracao.json de verdade
    const comRecorte = {
      validacao: {
        desde: '2025-07-01',
        maxHoras: 3,
        casos: 900,
        dentroDoDobro: 0.61,
        dentroDoDobroSemAjuste: 0.29,
        condicaoDaMata: 'seca',
        pisoDeMedida: { metros: 350 },
        acimaDoPiso: { casos: 450, dentroDoDobro: 0.73 },
      },
    }

    it('o texto da aba abre com o recorte e traz o total e o sem calibrar na mesma frase', () => {
      const t = textoDaValidacao(comRecorte)
      expect(t).toContain('Em 73% dos avanços que o satélite consegue medir')
      expect(t).toContain('(450 casos acima da incerteza de posição de 350 m)')
      expect(t).toContain('Contando todos os 900 em que o fogo cresceu, 61%; sem calibrar, 29%')
      expect(t.indexOf('73%')).toBeLessThan(t.indexOf('61%'))
      expect(t).toContain('mata em condição de queimar')
    })

    it('a apresentação põe o recorte no número grande e o total ao lado', () => {
      const a = textoDaApresentacao(comRecorte)
      expect(a.numero).toBe('73%')
      expect(a.texto).toContain('das simulações de até 3 horas ficaram entre a metade e o dobro do avanço que o satélite mediu depois')
      expect(a.texto).toContain('avanços grandes o bastante para medir bem.')
      expect(a.texto).toContain('Contando também os avanços menores, 61% de 900. São incêndios reais de Roraima.')
      expect(a.texto).toContain('Os limites estão na aba Confiança.')
      // a primeira coisa que o jurado lê: frase inteira, sem jargão e ainda curta
      expect(a.texto).not.toMatch(/dentro do dobro|fora do ajuste|que cresceram/)
      expect(a.texto.split(/\s+/).length).toBeLessThanOrEqual(50)
    })

    it('a aba Confiança abre com três números: acerto, cobertura dos cenários adversos e exagero do horizonte longo', () => {
      const n = numerosDeConfianca({
        validacao: { ...comRecorte.validacao, piorCasoCobre: 0.87, longos: { horas: '6 a 12', casos: 1870, dentroDoDobro: 0.075, razaoMediana: 6.651 } },
      })
      expect(n.map((x) => x.numero)).toEqual(['73%', '87%', '6,7×'])
      expect(n[0].texto).toContain('61% contando todos os avanços em que o fogo cresceu; 29% sem calibrar')
      expect(n[1].texto).toContain('Nos outros 13%, o fogo foi além')
      expect(n[2].texto).toContain('de 6 a 12 h')
      expect(n[2].texto).toContain('alcance possível')
      // a legenda que fica à vista é curta e mantém o total ao lado do recorte
      expect(n.map((x) => x.curto)).toEqual(['dentro do dobro até 3 h (61% em todos os que cresceram)', 'dos casos: adversos alcançaram a distância real', 'de exagero de 6 a 12 h'])
    })

    it('os números que faltam no arquivo não aparecem, e sem recorte vale o total', () => {
      const v = { ...comRecorte.validacao }
      delete v.acimaDoPiso
      expect(numerosDeConfianca({ validacao: v }).map((x) => x.numero)).toEqual(['61%'])
      expect(numerosDeConfianca({ validacao: { ...v, longos: { horas: '6 a 12', razaoMediana: 1.2 } } })).toHaveLength(1)
      expect(numerosDeConfianca({})).toEqual([])
    })

    it('diz numa frase o que é acerto', () => {
      expect(definicaoDoAcerto(comRecorte)).toContain('entre a metade e o dobro do real, em 900 avanços')
      expect(definicaoDoAcerto({})).toBe('')
    })

    it('o acerto até 3 h abre com o recorte e mantém o total ao lado', () => {
      const t = textoDosHorizontes({
        validacao: { ...comRecorte.validacao, longos: { horas: '6 a 12', casos: 1870, dentroDoDobro: 0.075, razaoMediana: 6.65 } },
      })
      expect(t).toContain('Até 3 h: 73% acima da incerteza de posição do satélite (61% contando todos os 900 em que o fogo cresceu)')
      expect(t).toContain('De 6 a 12 h: 8% (1.870 casos)')
    })

    it('sem acimaDoPiso (ou sem o piso de medida), vale o comportamento antigo: o total na frente', () => {
      for (const cortar of ['acimaDoPiso', 'pisoDeMedida']) {
        const v = { ...comRecorte.validacao }
        delete v[cortar]
        const t = textoDaValidacao({ validacao: v })
        expect(t).toContain('Em 61% deles')
        expect(t).not.toContain('73%')
        const a = textoDaApresentacao({ validacao: v })
        expect(a.numero).toBe('61%')
        expect(a.texto).toContain('Sem a calibração, eram 29%')
        expect(textoDosHorizontes({ validacao: { ...v, longos: { horas: '6 a 12', casos: 10, dentroDoDobro: 0.1, razaoMediana: 1 } } })).toContain('Até 3 h: 61%')
      }
    })

    it('nada de número fixo: outro arquivo, outros números', () => {
      const outro = { validacao: { ...comRecorte.validacao, acimaDoPiso: { casos: 12, dentroDoDobro: 0.5 } } }
      expect(textoDaApresentacao(outro).numero).toBe('50%')
      expect(textoDaValidacao(outro)).toContain('(12 casos acima')
    })

    it('sem validação, a apresentação não aparece', () => {
      expect(textoDaApresentacao({})).toBeNull()
      expect(textoDaApresentacao({ validacao: {} })).toBeNull()
    })
  })

  it('a nota dos cenários diz quanto os cenários adversos cobriram nos testes', () => {
    expect(textoDosCenarios({ validacao: { piorCasoCobre: 0.878 } })).toContain('em 88% dos casos; nos outros 12%, o fogo foi além dele')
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

describe('validação recente: incerteza de medida, erro perigoso e temporada', () => {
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

  it('explica a incerteza de medida do satélite sem repetir o acerto que já está no topo', () => {
    const t = texto('Por que o recorte')
    expect(t).toContain('400 m')
    expect(t).toContain('900 m')
    expect(t).toContain('100 avanços')
    expect(t).toContain('50%') // parcela dos avanços curtos que ficam na faixa de incerteza
    expect(t).toContain('0,9 vez do real')
    expect(t).not.toContain('70%') // o acerto acima do ruído está no destaque, não aqui
    expect(t).not.toContain('entre a metade e o dobro')
  })

  it('liga o erro que faz o aviso chegar tarde à hora mais cedo, sem mandar planejar por ela', () => {
    const t = texto('O erro que faz o aviso chegar tarde')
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

  it('dá a cobertura dos cenários adversos no El Niño', () => {
    const t = texto('El Niño')
    expect(t).toContain('94%')
    expect(t).toContain('80%')
    expect(t).toContain('2023-24')
  })

  it('não fala em ruído nem em mandar equipe: a tela é para priorizar, não para posicionar gente', () => {
    const tudo = blocos.map((b) => `${b.titulo} ${b.texto}`).join(' ')
    expect(tudo).toContain('incerteza de posição')
    expect(tudo).not.toMatch(/ruído|equipe/i)
  })

  it('sem os campos, não escreve nada e não quebra', () => {
    expect(blocosDaValidacaoRecente({})).toEqual([])
    expect(blocosDaValidacaoRecente({ validacao: { casos: 10 } })).toEqual([])
    expect(blocosDaValidacaoRecente({ validacao: { erroPerigoso: 0.1 } }).map((b) => b.titulo)).toEqual(['O erro que faz o aviso chegar tarde.'])
  })
})
