import { describe, expect, it } from 'vitest'
import { duracaoPeloRitmo, proximaVelocidade, rotuloDaVelocidade } from './regua.js'

describe('ritmo da reprodução de um incêndio de vários dias', () => {
  const ritmo = { msPorDia: 6000, minimoMs: 14000 }

  it('cada dia de fogo leva o mesmo tempo de tela, por mais longo que seja o incêndio', () => {
    expect(duracaoPeloRitmo(5 * 1440, ritmo)).toBe(30_000)
    expect(duracaoPeloRitmo(24 * 1440, ritmo)).toBe(144_000)
    // o dobro de dias, o dobro de tempo: o primeiro dia não passa num piscar
    expect(duracaoPeloRitmo(10 * 1440, ritmo)).toBe(2 * duracaoPeloRitmo(5 * 1440, ritmo))
  })

  it('incêndio curto não passa correndo: vale o tempo mínimo', () => {
    expect(duracaoPeloRitmo(12 * 60, ritmo)).toBe(14_000)
    expect(duracaoPeloRitmo(1440, ritmo)).toBe(14_000)
    expect(duracaoPeloRitmo(0, ritmo)).toBe(14_000)
  })
})

describe('botão de acelerar', () => {
  const velocidades = [1, 2, 4, 8]

  it('cada clique passa à velocidade seguinte e, da última, volta à primeira', () => {
    expect(proximaVelocidade(1, velocidades)).toBe(2)
    expect(proximaVelocidade(4, velocidades)).toBe(8)
    expect(proximaVelocidade(8, velocidades)).toBe(1)
  })

  it('velocidade fora da lista volta à primeira', () => {
    expect(proximaVelocidade(3, velocidades)).toBe(1)
  })

  it('mostra a velocidade como "2×"', () => {
    expect(rotuloDaVelocidade(1)).toBe('1×')
    expect(rotuloDaVelocidade(8)).toBe('8×')
  })
})
