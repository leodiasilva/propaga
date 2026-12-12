import { describe, expect, it } from 'vitest'
import { filtroDosFogos, htmlOrigemFogoPequeno, textoDaCamada } from './fogos_pequenos_tela.js'

const hora = (iso) => iso.slice(11, 16)
const fogo = (extra = {}) => ({
  id: 'fp:1',
  deteccoes: 3,
  primeira: '2026-11-22T17:10:00Z',
  ultima: '2026-11-22T18:40:00Z',
  umaSo: false,
  urbano: false,
  eventoVizinho: null,
  satelites: ['NOAA-21'],
  ...extra,
})

describe('htmlOrigemFogoPequeno', () => {
  it('diz que é fogo pequeno ou urbano e conta as detecções', () => {
    const html = htmlOrigemFogoPequeno(fogo(), hora)
    expect(html).toContain('Fogo pequeno ou urbano')
    expect(html).toContain('3 detecções')
    expect(html).toContain('17:10')
    expect(html).toContain('18:40')
  })

  it('é honesto: não passou pelo filtro do Censipam, tem mais falso alarme e o modelo não foi ajustado com fogo urbano', () => {
    const html = htmlOrigemFogoPequeno(fogo(), hora)
    expect(html).toContain('não passaram pelo filtro do Painel do Fogo')
    expect(html).toContain('falso alarme')
    expect(html).not.toContain('falso positivo')
    expect(html).toContain('O modelo não foi ajustado com fogo urbano')
  })

  it('um foco sozinho é marcado como tal', () => {
    const html = htmlOrigemFogoPequeno(fogo({ deteccoes: 1, umaSo: true, primeira: '2026-11-22T17:10:00Z', ultima: '2026-11-22T17:10:00Z' }), hora)
    expect(html).toContain('1 detecção: pode ser falso alarme')
    expect(html).not.toContain('1 detecções')
  })

  it('dentro da cidade, avisa que há mais falso alarme ali', () => {
    expect(htmlOrigemFogoPequeno(fogo({ urbano: true }), hora)).toContain('Dentro de área urbana')
    expect(htmlOrigemFogoPequeno(fogo({ urbano: false }), hora)).not.toContain('Dentro de área urbana')
  })

  it('perto de um evento, diz que pode ser a borda dele', () => {
    const html = htmlOrigemFogoPequeno(fogo({ eventoVizinho: 7223179 }), hora)
    expect(html).toContain('a menos de 1 km do evento 7223179')
    expect(html).toContain('borda')
  })
})

describe('filtroDosFogos', () => {
  it('com as detecções sozinhas, mostra tudo; sem elas, só o que tem duas ou mais', () => {
    expect(filtroDosFogos(true)).toBeNull()
    expect(filtroDosFogos(false)).toEqual(['>=', ['get', 'deteccoes'], 2])
  })
})

describe('textoDaCamada', () => {
  it('conta os fogos, os sozinhos e os urbanos, e repete o aviso do filtro', () => {
    const t = textoDaCamada({ total: 40, comUmaDeteccao: 25, comDuasOuMais: 15, urbanos: 12, juntoDeEvento: 4 })
    expect(t).toContain('40 fogos')
    expect(t).toContain('25')
    expect(t).toContain('12')
    expect(t).toContain('não passaram pelo filtro do Painel do Fogo')
  })

  it('sem fogos, diz isso', () => {
    expect(textoDaCamada({ total: 0, comUmaDeteccao: 0, comDuasOuMais: 0, urbanos: 0, juntoDeEvento: 0 })).toContain('Nenhum fogo pequeno')
  })
})
