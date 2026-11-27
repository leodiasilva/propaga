import { afterEach, describe, expect, it, vi } from 'vitest'
import { criarSomDoFogo } from './som.js'

/** Um contexto de áudio de mentira, que só anota o volume pedido para o ronco. */
function contextoDeMentira() {
  const pedidos = []
  const no = () => ({ connect() {}, start() {}, frequency: { value: 0 }, Q: { value: 0 }, gain: { value: 0, setTargetAtTime: (v) => pedidos.push(v) } })
  class Contexto {
    constructor() {
      Contexto.criados++
      this.sampleRate = 8000
      this.currentTime = 0
      this.destination = {}
    }
    createBuffer(canais, amostras) {
      return { getChannelData: () => new Float32Array(amostras) }
    }
    createBufferSource() {
      return no()
    }
    createBiquadFilter() {
      return no()
    }
    createGain() {
      return no()
    }
    resume() {}
  }
  Contexto.criados = 0
  return { Contexto, pedidos }
}

describe('som do fogo', () => {
  afterEach(() => vi.useRealTimers())

  it('começa desligado e não cria áudio nenhum antes do clique', () => {
    const { Contexto } = contextoDeMentira()
    const som = criarSomDoFogo(Contexto)
    som.definirTocando(true)
    expect(som.ligado).toBe(false)
    expect(Contexto.criados).toBe(0)
  })

  it('só soa quando está ligado e o fogo está andando', () => {
    vi.useFakeTimers()
    const { Contexto, pedidos } = contextoDeMentira()
    const som = criarSomDoFogo(Contexto)
    expect(som.alternar()).toBe(true) // ligado, mas o fogo está parado
    expect(pedidos.at(-1)).toBe(0)
    som.definirTocando(true)
    expect(pedidos.at(-1)).toBeGreaterThan(0)
    som.definirTocando(false)
    expect(pedidos.at(-1)).toBe(0)
    som.definirTocando(true)
    expect(som.alternar()).toBe(false) // desligado no meio da reprodução
    expect(pedidos.at(-1)).toBe(0)
    expect(Contexto.criados).toBe(1)
  })

  it('avisa quem assinou, para os dois botões mostrarem o mesmo estado', () => {
    const { Contexto } = contextoDeMentira()
    const som = criarSomDoFogo(Contexto)
    const vistos = []
    som.assinar((ligado) => vistos.push(ligado))
    som.alternar()
    som.alternar()
    expect(vistos).toEqual([true, false])
  })

  it('num navegador sem áudio, fica indisponível e não quebra', () => {
    const som = criarSomDoFogo(null)
    expect(som.disponivel).toBe(false)
    expect(som.alternar()).toBe(false)
    som.definirTocando(true)
    expect(som.ligado).toBe(false)
  })
})
