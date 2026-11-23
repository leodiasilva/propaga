import { describe, expect, it } from 'vitest'
import { climasDoPassado } from './clima_passado.js'
import { desempacotar, diaDoPacote, empacotar } from './pacote.js'

const HORA = 3600000
const inicio = Date.UTC(2026, 9, 2, 16)
const resposta = (horas) => ({
  hourly: {
    time: Array.from({ length: horas }, (_, i) => new Date(inicio + i * HORA).toISOString().slice(0, 16)),
    wind_speed_10m: Array.from({ length: horas }, (_, i) => 5 + i / 10),
    wind_direction_10m: Array.from({ length: horas }, (_, i) => (60 + i) % 360),
    relative_humidity_2m: Array.from({ length: horas }, (_, i) => 40 + (i % 7)),
    temperature_2m: Array.from({ length: horas }, (_, i) => 30 + Math.sin(i)),
  },
})
const base = { curaCapim: 95, umidadeSerrapilheira: 22.5 }
const mata = { dias: 3, umidade: 22.5 }
const observacoes = [{ tempo: inicio, areaHa: 12, focos: 2, geometria: { type: 'Polygon', coordinates: [[[0, 0], [1, 0], [1, 1], [0, 0]]] } }]

describe('pacote do evento', () => {
  it('guarda e devolve exatamente o que a rede devolveria, depois de passar por texto', () => {
    const climas = climasDoPassado(resposta(48), base)
    const pacote = empacotar({ id: 7012682, gerado: '2026-11-23', observacoes, mata, climas })
    const lido = JSON.parse(JSON.stringify(pacote))
    const volta = desempacotar(lido, { curaCapim: 95 })
    expect(volta.climas).toEqual(climas)
    expect(volta.mata).toEqual(mata)
    expect(volta.observacoes).toEqual(observacoes)
  })

  it('o pacote não repete as datas nem os campos que o código recalcula', () => {
    const climas = climasDoPassado(resposta(48), base)
    const pacote = empacotar({ id: 1, gerado: '2026-11-23', observacoes, mata, climas })
    expect(Object.keys(pacote.clima).sort()).toEqual(['direcao', 'inicio', 'temperatura', 'umidade', 'vento'])
    expect(pacote.clima.vento).toHaveLength(48)
  })

  it('recusa clima com hora faltando, em vez de guardar uma série torta', () => {
    const climas = climasDoPassado(resposta(6), base)
    climas.splice(3, 1)
    expect(() => empacotar({ id: 1, gerado: '2026-11-23', observacoes, mata, climas })).toThrow(/hora faltando/)
  })

  it('recusa pacote de outra versão ou incompleto', () => {
    const climas = climasDoPassado(resposta(6), base)
    const pacote = empacotar({ id: 1, gerado: '2026-11-23', observacoes, mata, climas })
    expect(() => desempacotar({ ...pacote, versao: 99 })).toThrow(/formato desconhecido/)
    expect(() => desempacotar({ ...pacote, observacoes: [] })).toThrow(/incompleto/)
    expect(() => desempacotar(null)).toThrow()
  })

  it('o dia do pacote vai para a ficha como DD/MM', () => {
    expect(diaDoPacote('2026-11-23')).toBe('23/11')
  })
})
