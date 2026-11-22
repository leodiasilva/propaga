import { describe, expect, it } from 'vitest'
import { CLASSE } from '../motor/parametros.js'
import { simular } from '../motor/propagacao.js'
import { corridaContinua, corridaPorPassagem, FOLGA_DE_TEMPO, reescalarNoTempo } from './corrida.js'
import { climasAPartirDe } from './clima_passado.js'
import { dominioDoEvento, FONTES } from './dominio.js'
import { observacaoDeCadaCelula } from './observado.js'

const HORA = 3600000
const N = 40
// células de 0,001 grau (cerca de 111 m); a linha 0 é a mais ao norte
const janela = { oeste: 0, norte: 0.04, celulaGraus: 0.001, n: N, celula: 111 }
const quadrado = (lon, lat, meio) => [[lon - meio, lat - meio], [lon + meio, lat - meio], [lon + meio, lat + meio], [lon - meio, lat + meio], [lon - meio, lat - meio]]
const poligono = (lon, lat, meio) => ({ type: 'Polygon', coordinates: [quadrado(lon, lat, meio)] })
const obs = (geometria, h) => ({ tempo: h * HORA, areaHa: 1, focos: 1, geometria })
const classes = () => new Uint8Array(N * N).fill(CLASSE.LAVRADO)
const clima = (i) => ({
  tempo: i * HORA,
  horaLocal: (i + 20) % 24,
  ventoKmh: 10,
  ventoDe: 90,
  umidadeCapim: 8,
  curaCapim: 95,
  umidadeSerrapilheira: 30,
})
const climas = Array.from({ length: 12 }, (_, i) => clima(i))

// três perímetros crescentes em torno do centro (lon 0,02, lat 0,02)
const crescente = [obs(poligono(0.02, 0.02, 0.003), 0), obs(poligono(0.02, 0.02, 0.006), 3), obs(poligono(0.02, 0.02, 0.01), 6)]

describe('corridaPorPassagem', () => {
  it('parte da frente de cada observação e só queima dentro do domínio', () => {
    const dominio = dominioDoEvento({ observacoes: crescente, janela })
    const original = classes()
    const segmentos = corridaPorPassagem({ observacoes: crescente, janela, classes: original, climas, dominio })
    expect(segmentos.map((s) => s.k)).toEqual([1, 2])
    for (const s of segmentos) {
      expect(s.novas.length).toBeGreaterThan(0)
      const alcancadas = s.novas.filter((i) => s.chegada[i] < Infinity)
      expect(alcancadas.length).toBeGreaterThanOrEqual(s.novas.length / 2)
      for (let i = 0; i < s.chegada.length; i++) if (!dominio.celulas.has(i)) expect(s.chegada[i]).toBe(Infinity)
    }
    expect(segmentos[0].de).toBe(0)
    expect(segmentos[0].ate).toBe(3 * HORA)
    expect(original.every((c) => c === CLASSE.LAVRADO)).toBe(true)
  })

  it('entrega ao motor só as horas de que o segmento precisa, sem mudar o resultado', () => {
    // muitas horas de clima, com o vento girando: o segmento 1 usa só as primeiras
    const longas = Array.from({ length: 300 }, (_, i) => ({ ...clima(i), ventoDe: (90 + 7 * i) % 360 }))
    const dominio = dominioDoEvento({ observacoes: crescente, janela })
    const [s1] = corridaPorPassagem({ observacoes: crescente, janela, classes: classes(), climas: longas, dominio })
    // o mesmo segmento, rodado direto com todas as horas restantes
    const obsDe = observacaoDeCadaCelula(crescente, janela, dominio)
    const frente = []
    for (let i = 0; i < obsDe.length; i++) if (obsDe[i] === 0) frente.push({ col: i % N, lin: Math.floor(i / N) })
    const base = new Uint8Array(N * N).fill(CLASSE.NAO_QUEIMA)
    for (const i of dominio.celulas) base[i] = CLASSE.LAVRADO
    for (let i = 0; i < obsDe.length; i++) if (obsDe[i] === 0 && !frente.some((f) => f.lin * N + f.col === i)) base[i] = CLASSE.NAO_QUEIMA
    const completo = simular(
      { nx: N, ny: N, celula: 111, classes: base },
      climasAPartirDe(longas, 0),
      frente,
      { tempoMaximo: (FOLGA_DE_TEMPO * 3 * 60) },
    ).chegada
    expect([...s1.chegada]).toEqual([...completo])
  })

  it('sem crescimento entre duas observações, a frente é tudo o que já queimou', () => {
    const parado = [crescente[0], obs(poligono(0.02, 0.02, 0.003), 2)]
    const dominio = dominioDoEvento({ observacoes: parado, janela })
    const [s] = corridaPorPassagem({ observacoes: parado, janela, classes: classes(), climas, dominio })
    expect(s.novas).toEqual([])
    expect(s.frente.length).toBeGreaterThan(0)
  })
})

describe('corridaContinua', () => {
  it('uma ignição extra para o pedaço que a corrida não alcança', () => {
    const duas = {
      type: 'MultiPolygon',
      coordinates: [[quadrado(0.01, 0.02, 0.003)], [quadrado(0.03, 0.02, 0.003)]],
    }
    const observacoes = [obs(poligono(0.01, 0.02, 0.003), 0), obs(duas, 3)]
    const dominio = dominioDoEvento({ observacoes, janela })
    const { chegada, extras } = corridaContinua({ observacoes, janela, classes: classes(), climas, dominio })
    expect(extras).toHaveLength(1)
    expect(extras[0].k).toBe(1)
    expect(extras[0].celulas).toHaveLength(1)
    for (const i of dominio.celulas) expect(chegada[i]).toBeLessThan(Infinity)
  })

  it('lança erro quando a ignição fica fora do domínio', () => {
    // cicatriz só no canto do perímetro final, longe da primeira observação
    const dominio = dominioDoEvento({
      observacoes: crescente,
      janela,
      cicatriz: [poligono(0.029, 0.029, 0.0008)],
      fonteDaCicatriz: FONTES.SENTINEL2,
    })
    expect(() => corridaContinua({ observacoes: crescente, janela, classes: classes(), climas, dominio })).toThrow(
      'Ignição fora do domínio',
    )
  })
})

describe('reescalarNoTempo', () => {
  it('faz a fração queimada do motor coincidir com a observada em cada observação', () => {
    const minutos = [0, 60, 120]
    const observacoes = minutos.map((m) => ({ tempo: m * 60000, areaHa: 1, focos: 1, geometria: null }))
    const celulas = new Set([0, 1, 2, 3, 4, 5, 6, 7])
    const dominio = { celulas, fonte: FONTES.AREA_INFLUENCIA }
    const observada = new Int16Array(16).fill(-1)
    ;[0, 1].forEach((i) => (observada[i] = 0))
    ;[2, 3, 4].forEach((i) => (observada[i] = 1))
    ;[5, 6, 7].forEach((i) => (observada[i] = 2))
    const chegada = new Float64Array(16).fill(Infinity)
    ;[0, 0, 10, 20, 30, 40, 50, 60].forEach((m, i) => (chegada[i] = m))

    const real = reescalarNoTempo({ chegada, observacoes, observada, dominio })
    expect([...real].slice(0, 8)).toEqual([0, 0, 20, 40, 60, 80, 100, 120])
    expect(real[8]).toBe(Infinity)
  })

  it('o tempo real nunca decresce com o tempo do motor', () => {
    const observacoes = [0, 60, 120].map((m) => ({ tempo: m * 60000, areaHa: 1, focos: 1, geometria: null }))
    const dominio = { celulas: new Set([0, 1, 2, 3]), fonte: FONTES.AREA_INFLUENCIA }
    const observada = Int16Array.from([0, 1, 1, 2, -1, -1, -1, -1])
    const chegada = Float64Array.from([0, 5, 9, 70, Infinity, Infinity, Infinity, Infinity])
    const real = reescalarNoTempo({ chegada, observacoes, observada, dominio })
    for (let i = 1; i < 4; i++) expect(real[i]).toBeGreaterThanOrEqual(real[i - 1])
  })
})

describe('observacaoDeCadaCelula com as observações da corrida', () => {
  it('as novas de cada segmento são as células da observação k', () => {
    const dominio = dominioDoEvento({ observacoes: crescente, janela })
    const obsDe = observacaoDeCadaCelula(crescente, janela, dominio)
    const [s1] = corridaPorPassagem({ observacoes: crescente, janela, classes: classes(), climas, dominio })
    expect(s1.novas.every((i) => obsDe[i] === 1)).toBe(true)
  })
})
