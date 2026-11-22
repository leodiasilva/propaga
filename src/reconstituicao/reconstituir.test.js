import { describe, expect, it } from 'vitest'
import { CLASSE } from '../motor/parametros.js'
import { FONTES } from './dominio.js'
import { reconstituir } from './reconstituir.js'

const HORA = 3600000
const N = 40
const janela = { oeste: 0, norte: 0.04, celulaGraus: 0.001, n: N, celula: 111 }
const quadrado = (lon, lat, meio) => ({
  type: 'Polygon',
  coordinates: [[[lon - meio, lat - meio], [lon + meio, lat - meio], [lon + meio, lat + meio], [lon - meio, lat + meio], [lon - meio, lat - meio]]],
})
const obs = (meio, h) => ({ tempo: h * HORA, areaHa: 1, focos: 1, geometria: quadrado(0.02, 0.02, meio) })
const climas = Array.from({ length: 12 }, (_, i) => ({
  tempo: i * HORA,
  horaLocal: (i + 20) % 24,
  ventoKmh: 10,
  ventoDe: 90,
  umidadeCapim: 8,
  curaCapim: 95,
  umidadeSerrapilheira: 30,
}))

describe('reconstituir', () => {
  it('reúne domínio, segmentos e as quatro medidas', () => {
    const observacoes = [obs(0.003, 0), obs(0.006, 3), obs(0.01, 6)]
    const r = reconstituir({ observacoes, janela, classes: new Uint8Array(N * N).fill(CLASSE.LAVRADO), climas })
    expect(r.dominio.fonte).toBe(FONTES.AREA_INFLUENCIA)
    expect(r.segmentos).toHaveLength(2)
    expect(r.medidas.observacoes).toBe(3)
    expect(r.medidas.alcance).toBeGreaterThan(0)
    expect(r.observada).toHaveLength(N * N)
  })

  it('o mesmo evento dá sempre as mesmas medidas', () => {
    const observacoes = [obs(0.003, 0), obs(0.006, 3), obs(0.01, 6)]
    const rodar = () => reconstituir({ observacoes, janela, classes: new Uint8Array(N * N).fill(CLASSE.LAVRADO), climas }).medidas
    expect(rodar()).toEqual(rodar())
  })
})
