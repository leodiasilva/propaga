import { describe, expect, it } from 'vitest'
import { AVISO_DE_APROXIMAR, regraDaImagem } from './imagem_tela.js'

const DIA = 86400000
const agora = Date.UTC(2026, 10, 23, 14)
const evento = { inicio: Date.UTC(2026, 10, 18, 12), fim: Date.UTC(2026, 10, 21, 12) }
const estado = (quando, extra = {}) => ({ ligada: true, procurando: false, passagem: quando ? { quando, orbita: 1 } : null, semImagem: !quando, longe: false, ...extra })

describe('regraDaImagem', () => {
  it('na projeção, a imagem fica visível e a legenda é a da camada', () => {
    const r = regraDaImagem(estado(agora - DIA), { passado: false }, agora)
    expect(r.visivel).toBe(true)
    expect(r.texto).toContain('Imagem de')
  })

  it('em Incêndios passados, aparece quando a passagem é posterior ao início do evento e recente em relação ao fim', () => {
    const r = regraDaImagem(estado(evento.fim + 2 * DIA), { passado: true, evento }, agora)
    expect(r.visivel).toBe(true)
  })

  it('em Incêndios passados, some quando a imagem é anterior ao início do evento, e a legenda diz por quê', () => {
    const r = regraDaImagem(estado(evento.inicio - DIA), { passado: true, evento }, agora)
    expect(r.visivel).toBe(false)
    expect(r.texto).toContain('anterior ao início do evento')
  })

  it('em Incêndios passados, some quando a imagem é de muito depois do evento', () => {
    const r = regraDaImagem(estado(evento.fim + 30 * DIA), { passado: true, evento }, agora)
    expect(r.visivel).toBe(false)
    expect(r.texto).toContain('muito depois do evento')
  })

  it('sem evento aberto em Incêndios passados, não esconde nada', () => {
    expect(regraDaImagem(estado(agora - DIA), { passado: true, evento: null }, agora).visivel).toBe(true)
  })

  it('desligada, não escreve nada; sem imagem, diz isso', () => {
    expect(regraDaImagem({ ligada: false }, { passado: false }, agora).texto).toBe('')
    expect(regraDaImagem(estado(null), { passado: false }, agora).texto).toContain('Sem imagem')
  })
})

describe('aviso em cima do mapa', () => {
  it('ligada com o estado inteiro na tela: o aviso diz para aproximar, e não só o painel de camadas', () => {
    const r = regraDaImagem(estado(agora - DIA, { longe: true }), { passado: false }, agora)
    expect(r.aviso).toBe(AVISO_DE_APROXIMAR)
    expect(r.aviso).toContain('aproxime o mapa')
  })

  it('perto o bastante, desligada ou indisponível: nenhum aviso', () => {
    expect(regraDaImagem(estado(agora - DIA), { passado: false }, agora).aviso).toBe('')
    expect(regraDaImagem(estado(agora - DIA, { ligada: false, longe: true }), { passado: false }, agora).aviso).toBe('')
    expect(regraDaImagem(estado(agora - DIA, { longe: true, indisponivel: true }), { passado: false }, agora).aviso).toBe('')
  })

  it('em Passados, se a imagem está escondida, não manda aproximar uma camada que não vai aparecer', () => {
    const antes = Date.UTC(2026, 10, 10)
    expect(regraDaImagem(estado(antes, { longe: true }), { passado: true, evento }, agora).aviso).toBe('')
  })
})
