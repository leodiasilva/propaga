import { describe, expect, it } from 'vitest'
import { htmlNotaDaMata, htmlNotaSemChuva, orientacaoElNino, partesDaNotaDaMata, partesDaNotaSemChuva, textoDaChuva, textoElNinoCurto, textoElNino, textoElNinoComContraponto, textoMataSegura, textoMeiaVida, textoSeAMataEstiverSeca } from './avisos.js'

describe('textoElNino', () => {
  const texto = textoElNino()

  it('diz a fonte e a data do boletim, para ninguém ler como dado ao vivo', () => {
    expect(texto).toContain('El Niño')
    expect(texto).toContain('NOAA')
    expect(texto).toContain('12/11/2026')
  })

  it('manda olhar os cenários adversos e diz que a floresta fechada também queima', () => {
    expect(texto).toContain('cenários adversos')
    expect(texto).toMatch(/floresta fechada também queima/)
    expect(texto).toMatch(/não apagar à noite/)
  })

  it('fecha lembrando dos cenários adversos, sem mandar planejar por ele', () => {
    expect(texto).toContain('Olhe também os cenários adversos')
    expect(texto).not.toMatch(/planeje/i)
  })

  it('em uma linha, mantém a fonte, a data e a orientação', () => {
    const curto = textoElNinoCurto()
    expect(curto).toContain('NOAA, 12/11/2026')
    expect(curto).toContain('floresta fechada também queima')
    expect(curto).toContain('cenários adversos')
    expect(curto.split(/\s+/).length).toBeLessThanOrEqual(16)
  })

  it('nunca diz que a floresta primária não queima', () => {
    expect(texto).not.toMatch(/não queima/)
  })
})

describe('textoMeiaVida', () => {
  it('lê a meia-vida dos ajustes, com vírgula decimal', () => {
    expect(textoMeiaVida(1.2)).toContain('a cada 1,2 h')
    expect(textoMeiaVida(4)).toContain('a cada 4 h')
    expect(textoMeiaVida(4)).toContain('Os cenários adversos não têm esse enfraquecimento')
  })

  it('sem meia-vida nos ajustes, não escreve nada', () => {
    expect(textoMeiaVida(undefined)).toBe('')
    expect(textoMeiaVida(null)).toBe('')
    expect(textoMeiaVida(0)).toBe('')
  })
})

describe('textos da mata', () => {
  it('mata úmida: diz que é o que o cenário de referência supõe e abre o El Niño com "Mas"', () => {
    const html = htmlNotaDaMata({ dias: 2, seca: false })
    expect(html).toContain('2 dias sem chuva')
    expect(html).toContain('O cenário de referência a trata como úmida')
    expect(html).toContain('Mas neste período há El Niño')
    expect(html).not.toContain('segura o fogo.</p><p class="nota">Neste')
  })

  it('mata seca: sem o "Mas", porque não há nada a contrapor', () => {
    const html = htmlNotaDaMata({ dias: 31, seca: true })
    expect(html).toContain('30 dias ou mais')
    expect(html).toContain('seca o bastante para queimar')
    expect(html).not.toContain('Mas ')
  })

  it('sem dado de chuva, não afirma que a mata está úmida: diz que não sabe e aponta os cenários adversos', () => {
    const html = htmlNotaSemChuva()
    expect(html).toContain('não dá para saber se a mata está seca')
    expect(html).toContain('Olhe os cenários adversos')
    expect(htmlNotaSemChuva()).not.toContain('foi considerada úmida')
    expect(textoMataSegura(null)).toContain('Sem dado de chuva recente')
    expect(textoMataSegura(null)).not.toContain('úmida')
    expect(textoMataSegura(2)).toContain('Choveu há 2 dias aqui')
    expect(textoMataSegura(2)).toContain('mantém o fogo parado')
  })

  it('em duas partes: com a mata úmida o contraponto do El Niño fica à vista; com a mata seca, o aviso geral desce para o detalhe', () => {
    const umida = partesDaNotaDaMata({ dias: 2, seca: false })
    expect(umida.essencial).toContain('Mas neste período há El Niño')
    expect(umida.detalhe).toBe('')
    const seca = partesDaNotaDaMata({ dias: 10, seca: true })
    expect(seca.essencial).toContain('seca o bastante para queimar')
    expect(seca.essencial).not.toContain('El Niño')
    expect(seca.detalhe).toContain('El Niño')
    const semChuva = partesDaNotaSemChuva()
    expect(semChuva.essencial).toContain('Olhe os cenários adversos')
    expect(semChuva.detalhe).toContain('El Niño')
    // as duas partes juntas são a nota inteira de antes
    expect(seca.essencial + seca.detalhe).toBe(htmlNotaDaMata({ dias: 10, seca: true }))
    expect(semChuva.essencial + semChuva.detalhe).toBe(htmlNotaSemChuva())
  })

  it('diz de onde veio o número de dias sem chuva, quando a tela sabe', () => {
    expect(partesDaNotaDaMata({ dias: 21, seca: true, fonte: 'INPE' }).essencial).toContain('21 dias sem chuva aqui (INPE), seca')
    expect(partesDaNotaDaMata({ dias: 2, seca: false, fonte: 'Open-Meteo' }).essencial).toContain('2 dias sem chuva aqui (Open-Meteo).')
    expect(partesDaNotaDaMata({ dias: 2, seca: false }).essencial).toContain('2 dias sem chuva aqui. O cenário')
  })

  it('o aviso da aba Confiança não muda', () => {
    expect(textoElNino().startsWith('Neste período há El Niño forte')).toBe(true)
    expect(textoElNinoComContraponto().startsWith('Mas neste período')).toBe(true)
  })
})

describe('o fato medido da chuva', () => {
  it('lê os dias sem chuva em palavras', () => {
    expect(textoDaChuva(null)).toBe('Sem dado de chuva recente')
    expect(textoDaChuva(0)).toBe('Choveu nas últimas 24 h aqui')
    expect(textoDaChuva(1)).toBe('Choveu há 1 dia aqui')
    expect(textoDaChuva(7)).toBe('Choveu há 7 dias aqui')
    expect(textoDaChuva(45)).toBe('Não chove há 30 dias ou mais aqui')
  })

  it('a incerteza e a orientação reaproveitam o aviso de El Niño, sem inventar outro', () => {
    expect(textoSeAMataEstiverSeca(3)).toContain('mais seca do que a chuva recente indica')
    expect(textoSeAMataEstiverSeca(null)).toContain('Se a mata estiver seca')
    expect(orientacaoElNino()).toContain('olhe também os cenários adversos')
    expect(textoElNino()).toContain('Olhe também os cenários adversos')
  })
})
