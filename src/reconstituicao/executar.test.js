import { describe, expect, it, vi } from 'vitest'
import { CLASSE } from '../motor/parametros.js'
import { prepararReconstituicao } from './executar.js'

const HORA = 3600000
const quadrado = (meio) => ({
  type: 'Polygon',
  coordinates: [[[0.2 - meio, 0.2 - meio], [0.2 + meio, 0.2 - meio], [0.2 + meio, 0.2 + meio], [0.2 - meio, 0.2 + meio], [0.2 - meio, 0.2 - meio]]],
})
const passagem = (h, meio) => ({ tempo: Date.UTC(2026, 1, 16, 12) + h * HORA, areaHa: 10 * (h + 1), focos: 1, geometria: quadrado(meio) })
const passagens = [passagem(0, 0.004), passagem(3, 0.007), passagem(6, 0.01), passagem(9, 0.013)]
const meta = { oeste: 0, norte: 0.4, celulaGraus: 0.001, colunas: 400, linhas: 400 }

const dependencias = (extra = {}) => ({
  meta,
  metaRelevo: null,
  baseCombustivel: '/c/',
  baseRelevo: '/r/',
  ajustes: { decaimento: { meiaVidaHoras: 4 } },
  buscar: async () => passagens,
  carregarClasses: async (_meta, _base, _col0, _lin0, n) => new Uint8Array(n * n).fill(CLASSE.LAVRADO),
  carregarAltitude: vi.fn(),
  clima: async ({ inicio, fim }) => {
    const horas = []
    for (let t = Math.floor(inicio / HORA) * HORA; t <= fim; t += HORA) {
      horas.push({ tempo: t, horaLocal: (new Date(t).getUTCHours() + 20) % 24, ventoKmh: 10, ventoDe: 90, umidadeCapim: 8, curaCapim: 95, umidadeSerrapilheira: 30 })
    }
    return horas
  },
  mata: async () => ({ dias: 12, umidade: 15 }),
  calcular: async (entrada, { aoContinua } = {}) => {
    aoContinua?.({ fonte: 'Área de influência (Censipam)', continua: { chegada: new Float64Array(1) } })
    return { chamado: true, observacoes: entrada.observacoes.length, ajustes: entrada.ajustes }
  },
  aoProgresso: vi.fn(),
  ...extra,
})

describe('prepararReconstituicao', () => {
  it('reúne passagens, combustível e clima e entrega ao cálculo, avisando cada etapa', async () => {
    const d = dependencias()
    const r = await prepararReconstituicao(123, d)
    expect(r.resultado).toEqual({ chamado: true, observacoes: 4, ajustes: d.ajustes })
    expect(r.observacoes).toHaveLength(4)
    expect(r.janela.n).toBe(201)
    expect(r.climas.length).toBeGreaterThan(9)
    expect(r.semRelevo).toBe(true)
    const etapas = d.aoProgresso.mock.calls.map(([texto]) => texto)
    expect(etapas.length).toBeGreaterThanOrEqual(3)
    expect(etapas[0]).toMatch(/Painel do Fogo/)
  })

  it('avisa assim que a parte da animação fica pronta, antes de as medidas chegarem', async () => {
    const ordem = []
    const d = dependencias({
      aoContinua: (parcial) => ordem.push(['animação', parcial.id, parcial.resultado.fonte, parcial.observacoes.length]),
    })
    const r = await prepararReconstituicao(123, d)
    ordem.push(['medidas', r.id])
    expect(ordem).toEqual([
      ['animação', 123, 'Área de influência (Censipam)', 4],
      ['medidas', 123],
    ])
  })

  it('com cicatriz de imagem no pacote, entrega ao cálculo como domínio, com a fonte', async () => {
    const poligono = { type: 'Polygon', coordinates: [[[0.19, 0.19], [0.21, 0.19], [0.21, 0.21], [0.19, 0.21], [0.19, 0.19]]] }
    const calcular = vi.fn(async (entrada) => ({ cicatriz: entrada.cicatriz, fonte: entrada.fonteDaCicatriz }))
    const r = await prepararReconstituicao(
      123,
      dependencias({ calcular, buscarCicatriz: async () => ({ geometrias: [poligono], propriedades: { antes: '2026-02-03', depois: '2026-02-28' } }) }),
    )
    expect(r.resultado.cicatriz).toEqual([poligono])
    expect(r.resultado.fonte.id).toBe('sentinel-2')
    expect(r.cicatriz).toEqual({ antes: '2026-02-03', depois: '2026-02-28' })
  })

  it('se o pacote da cicatriz falha, segue com a área de influência', async () => {
    const calcular = vi.fn(async (entrada) => ({ cicatriz: entrada.cicatriz ?? null }))
    const r = await prepararReconstituicao(123, dependencias({ calcular, buscarCicatriz: async () => { throw new Error('404') } }))
    expect(r.resultado.cicatriz).toBeNull()
    expect(r.cicatriz).toBeNull()
  })

  it('com relevo, carrega a altitude da janela', async () => {
    const altitude = vi.fn(async (_meta, _base, _c, _l, n) => new Float32Array(n * n))
    const r = await prepararReconstituicao(123, dependencias({ metaRelevo: { teste: true }, carregarAltitude: altitude }))
    expect(altitude).toHaveBeenCalledOnce()
    expect(r.semRelevo).toBe(false)
  })

  it('recusa evento com menos de 3 observações', async () => {
    const d = dependencias({ buscar: async () => passagens.slice(0, 2) })
    await expect(prepararReconstituicao(123, d)).rejects.toThrow(/menos de 3 observações/)
  })

  it('recusa evento grande demais, com o motivo', async () => {
    const grande = [passagem(0, 0.1), passagem(3, 0.3), passagem(6, 0.45)]
    await expect(prepararReconstituicao(123, dependencias({ buscar: async () => grande }))).rejects.toThrow(/grande demais/)
  })

  it('repassa a falha do clima, sem seguir com dados incompletos', async () => {
    const clima = async () => {
      throw new Error('Open-Meteo: faltam dados em algumas horas do período')
    }
    await expect(prepararReconstituicao(123, dependencias({ clima }))).rejects.toThrow(/faltam dados/)
  })

  it('não chama o cálculo se algo antes falhou', async () => {
    const calcular = vi.fn()
    await expect(prepararReconstituicao(123, dependencias({ buscar: async () => [], calcular }))).rejects.toThrow()
    expect(calcular).not.toHaveBeenCalled()
  })
})
