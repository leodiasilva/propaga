import { afterEach, describe, expect, it, vi } from 'vitest'
import { buscarDiasSemChuvaDoInpe, diasSemChuvaDosFocos, SECURA_PELO_INPE, urlDosFocosComSecura } from './secura_inpe.js'

const foco = (data, dias) => ({ properties: { data_hora_gmt: data, numero_dias_sem_chuva: dias } })
const AGORA = new Date('2026-11-26T18:00:00Z') // 14h em Boa Vista

describe('dias sem chuva do INPE nos focos perto do fogo', () => {
  it('usa os focos do dia mais recente e soma os dias passados até ontem', () => {
    // focos de 24/11 (hora de Boa Vista) com 42 e 40 dias: mediana de baixo 40, e ontem (25/11) é 1 dia depois
    const r = diasSemChuvaDosFocos([foco('2026-11-24T05:00:00Z', 42), foco('2026-11-24T17:00:00Z', 40), foco('2026-11-22T17:00:00Z', 3)], AGORA)
    expect(r).toEqual({ dias: 41, dataDoInpe: '2026-11-24', focos: 2 })
  })

  it('o dia é o de Boa Vista: um foco das 2h UTC é do dia anterior', () => {
    const r = diasSemChuvaDosFocos([foco('2026-11-25T02:00:00Z', 10)], AGORA)
    expect(r.dataDoInpe).toBe('2026-11-24')
    expect(r.dias).toBe(11)
  })

  it('a mediana dos focos do mesmo dia, arredondada para baixo', () => {
    const r = diasSemChuvaDosFocos([foco('2026-11-25T15:00:00Z', 4), foco('2026-11-25T16:00:00Z', 9), foco('2026-11-25T17:00:00Z', 5), foco('2026-11-25T18:00:00Z', 6)], AGORA)
    expect(r.dias).toBe(5)
  })

  it('sem foco com o número, ou com número negativo (sem dado), devolve null', () => {
    expect(diasSemChuvaDosFocos([], AGORA)).toBeNull()
    expect(diasSemChuvaDosFocos([foco('2026-11-25T15:00:00Z', null), foco('2026-11-25T15:00:00Z', -999)], AGORA)).toBeNull()
  })

  it('foco mais velho que o limite de dias não vale', () => {
    expect(diasSemChuvaDosFocos([foco('2026-11-20T15:00:00Z', 30)], AGORA)).toBeNull()
  })

  it('a consulta pede só os focos com o número, na caixa em torno do ponto, dos últimos dias', () => {
    const url = new URL(urlDosFocosComSecura({ lon: -59.95, lat: 3.34 }, AGORA))
    expect(url.origin).toBe('https://terrabrasilis.dpi.inpe.br')
    const filtro = url.searchParams.get('CQL_FILTER')
    expect(filtro).toContain('numero_dias_sem_chuva IS NOT NULL')
    expect(filtro).toContain('latitude BETWEEN 3.24 AND 3.44')
    expect(filtro).toContain('longitude BETWEEN -60.05 AND -59.85')
    expect(filtro).toContain(`data_hora_gmt >= '2026-11-22`)
    expect(url.searchParams.get('typeNames')).toBe('dados_abertos:focos_mesatual_br_todosats')
    expect(SECURA_PELO_INPE.raioGraus).toBe(0.1)
  })

  it('no começo do mês também consulta a camada do ano, que ainda tem o fim do mês anterior', () => {
    const url = new URL(urlDosFocosComSecura({ lon: -59.95, lat: 3.34 }, new Date('2026-12-02T15:00:00Z')))
    expect(url.searchParams.get('typeNames')).toBe('dados_abertos:focos_ano_atual_br_todosats')
  })
})

describe('busca no TerraBrasilis', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('devolve os dias quando o INPE responde', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ features: [foco('2026-11-25T15:00:00Z', 18)] })))
    expect(await buscarDiasSemChuvaDoInpe({ lon: -60, lat: 3 }, AGORA)).toEqual({ dias: 18, dataDoInpe: '2026-11-25', focos: 1 })
  })

  it('lança erro quando o INPE não responde, para a tela cair no Open-Meteo', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: 503 })))
    await expect(buscarDiasSemChuvaDoInpe({ lon: -60, lat: 3 }, AGORA)).rejects.toThrow('503')
  })
})
