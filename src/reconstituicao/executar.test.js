import { describe, expect, it, vi } from 'vitest'
import { CLASSE } from '../motor/parametros.js'
import { LIMITE_DE_CUSTO, motivoDeEventoPesado, prepararReconstituicao } from './executar.js'
import { climasDoPassado } from './clima_passado.js'
import { empacotar } from './pacote.js'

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

describe('evento pesado demais para a tela', () => {
  it('o 4272324 (122.720 ha em 176 passagens) é recusado antes de baixar qualquer coisa', async () => {
    const buscar = vi.fn()
    await expect(prepararReconstituicao(4272324, dependencias({ buscar, areaHa: 122720, passagens: 176 }))).rejects.toThrow(/grande demais para reconstituir na tela \(122\.720 ha em 176 passagens\)/)
    expect(buscar).not.toHaveBeenCalled()
  })

  it('o maior evento da vitrine (6486251, 2.579 ha em 36 passagens) passa com folga', () => {
    expect(motivoDeEventoPesado(6486251, 2579, 36)).toBeNull()
    expect(2579 * 36).toBeLessThan(LIMITE_DE_CUSTO / 5)
  })

  it('sem o catálogo, o tamanho vem das passagens baixadas', async () => {
    const enorme = [passagem(0, 0.004), passagem(3, 0.007), passagem(6, 0.01), passagem(9, 0.013)].map((p) => ({ ...p, areaHa: 400_000 }))
    await expect(prepararReconstituicao(123, dependencias({ buscar: async () => enorme }))).rejects.toThrow(/grande demais para reconstituir/)
  })

  it('tamanho desconhecido não recusa nada', () => {
    expect(motivoDeEventoPesado(1, undefined, undefined)).toBeNull()
    expect(motivoDeEventoPesado(1, 5000, undefined)).toBeNull()
  })
})

describe('prepararReconstituicao com evento grande', () => {
  it('avisa antes que o evento é grande e a busca pode levar até 1 minuto', async () => {
    const d = dependencias({ areaHa: 122720 })
    await prepararReconstituicao(123, d)
    const primeira = d.aoProgresso.mock.calls[0][0]
    expect(primeira).toContain('grande')
    expect(primeira).toContain('122.720 ha')
    expect(primeira).toContain('1 minuto')
  })

  it('evento comum ou de tamanho desconhecido segue com o aviso de sempre', async () => {
    const d = dependencias({ areaHa: 536 })
    await prepararReconstituicao(123, d)
    expect(d.aoProgresso.mock.calls[0][0]).toMatch(/Painel do Fogo/)
    expect(d.aoProgresso.mock.calls[0][0]).not.toContain('grande')
  })
})

describe('prepararReconstituicao com os dados guardados da vitrine', () => {
  // clima no formato da resposta do Open-Meteo, 3 dias a partir da hora cheia da primeira passagem
  const climaDoOpenMeteo = async ({ inicio }, base) => {
    const horas = 72
    const t0 = Math.floor(inicio / HORA) * HORA
    return climasDoPassado(
      {
        hourly: {
          time: Array.from({ length: horas }, (_, i) => new Date(t0 + i * HORA).toISOString().slice(0, 16)),
          wind_speed_10m: Array.from({ length: horas }, (_, i) => 8 + (i % 5)),
          wind_direction_10m: Array.from({ length: horas }, (_, i) => (80 + i) % 360),
          relative_humidity_2m: Array.from({ length: horas }, (_, i) => 35 + (i % 9)),
          temperature_2m: Array.from({ length: horas }, (_, i) => 30 + (i % 4)),
        },
      },
      base,
    )
  }
  const pacoteDe = async () => {
    const mata = { dias: 12, umidade: 15 }
    const climas = await climaDoOpenMeteo({ inicio: passagens[0].tempo }, { curaCapim: 95, umidadeSerrapilheira: mata.umidade })
    return JSON.parse(JSON.stringify(empacotar({ id: 123, gerado: '2026-11-23', observacoes: passagens, mata, climas })))
  }
  const semRede = () => {
    throw new Error('a rede não devia ser usada')
  }

  it('com o pacote, não chama o Painel do Fogo nem o Open-Meteo e dá o mesmo resultado da rede', async () => {
    const pelaRede = await prepararReconstituicao(123, dependencias({ clima: climaDoOpenMeteo }))
    const pacote = await pacoteDe()
    const buscar = vi.fn(semRede)
    const clima = vi.fn(semRede)
    const mata = vi.fn(semRede)
    const guardado = await prepararReconstituicao(123, dependencias({ buscar, clima, mata, pacote: async () => pacote }))
    expect([buscar, clima, mata].map((f) => f.mock.calls.length)).toEqual([0, 0, 0])
    expect(guardado.guardadoEm).toBe('2026-11-23')
    expect(guardado.observacoes).toEqual(pelaRede.observacoes)
    expect(guardado.climas).toEqual(pelaRede.climas)
    expect(guardado.mata).toEqual(pelaRede.mata)
    expect(pelaRede.guardadoEm).toBeNull()
  })

  it('sem pacote para o evento, vai à rede como sempre', async () => {
    const d = dependencias({ pacote: async () => null })
    const r = await prepararReconstituicao(123, d)
    expect(r.guardadoEm).toBeNull()
    expect(d.aoProgresso.mock.calls[0][0]).toMatch(/Painel do Fogo/)
  })

  it('pacote ilegível ou que falha ao carregar: segue pela rede', async () => {
    const quebrado = await prepararReconstituicao(123, dependencias({ pacote: async () => ({ versao: 99 }) }))
    expect(quebrado.guardadoEm).toBeNull()
    const falha = await prepararReconstituicao(123, dependencias({ pacote: async () => { throw new Error('404') } }))
    expect(falha.guardadoEm).toBeNull()
  })
})
