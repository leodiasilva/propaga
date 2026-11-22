import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  COMPOSICAO,
  criarImagemDeSatelite,
  imagemDoEvento,
  imagemPosteriorA,
  rotuloDaPassagem,
  textoDaLegenda,
  urlDosLadrilhos,
  ZOOM_MINIMO,
} from './imagem_satelite.js'

const PASSAGEM = { quando: Date.UTC(2026, 10, 20, 14, 27), orbita: 53 }
const AGORA = Date.UTC(2026, 10, 22, 22, 0)

describe('endereço dos ladrilhos', () => {
  it('pede a composição ao WMS do Censipam em Web Mercator, com a caixa preenchida pelo mapa', () => {
    const url = urlDosLadrilhos(COMPOSICAO.FOGO)
    expect(url).toContain('https://panorama.sipam.gov.br/geoserver/painel_do_fogo/wms?')
    expect(url).toContain('layers=sentinel_swir')
    expect(url).toContain('srs=EPSG:3857')
    expect(url).toContain('bbox={bbox-epsg-3857}')
    expect(url).toContain('width=256&height=256')
  })

  it('troca para a cor verdadeira', () => {
    expect(urlDosLadrilhos(COMPOSICAO.COR)).toContain('layers=sentinel_tci')
  })
})

describe('rótulo da passagem', () => {
  it('mostra a data e a hora de Boa Vista e a idade em dias', () => {
    expect(rotuloDaPassagem(PASSAGEM.quando, AGORA)).toBe('20/11, 10h27 (há 2 dias)')
  })

  it('conta dias de calendário em Boa Vista, e não blocos de 24 horas', () => {
    // imagem de 21/11 às 10h47; às 8h do dia 22 já é "ontem"
    const ontem = Date.UTC(2026, 10, 21, 14, 47)
    expect(rotuloDaPassagem(ontem, Date.UTC(2026, 10, 22, 12, 0))).toBe('21/11, 10h47 (ontem)')
    expect(rotuloDaPassagem(ontem, Date.UTC(2026, 10, 21, 20, 0))).toBe('21/11, 10h47 (hoje)')
  })
})

describe('imagem posterior ao início do evento', () => {
  it('só vale quando a passagem é depois do início', () => {
    expect(imagemPosteriorA(PASSAGEM, Date.UTC(2026, 10, 20, 4, 38))).toBe(true)
    expect(imagemPosteriorA(PASSAGEM, Date.UTC(2026, 10, 21, 5, 15))).toBe(false)
    expect(imagemPosteriorA(null, 0)).toBe(false)
  })
})

describe('imagem que serve a um evento passado', () => {
  const DIA = 86_400_000

  it('vale durante o fogo e até 14 dias depois da última observação', () => {
    const inicio = Date.UTC(2026, 10, 20, 4, 38)
    expect(imagemDoEvento(PASSAGEM, { inicio, fim: Date.UTC(2026, 10, 21, 17, 0) })).toBe(true)
    expect(imagemDoEvento(PASSAGEM, { inicio: PASSAGEM.quando - 16 * DIA, fim: PASSAGEM.quando - 14 * DIA })).toBe(true)
  })

  it('não vale para evento antigo, que receberia a imagem de hoje, nem para imagem de antes do fogo', () => {
    // evento 6484309, de fevereiro de 2026: a camada devolve a imagem de novembro
    expect(imagemDoEvento(PASSAGEM, { inicio: Date.UTC(2026, 1, 16, 5, 1), fim: Date.UTC(2026, 1, 22, 6, 1) })).toBe(false)
    expect(imagemDoEvento(PASSAGEM, { inicio: PASSAGEM.quando + DIA, fim: PASSAGEM.quando + 2 * DIA })).toBe(false)
    expect(imagemDoEvento(null, { inicio: 0, fim: 0 })).toBe(false)
  })
})

describe('texto da legenda', () => {
  const base = { ligada: true, indisponivel: false, procurando: false, passagem: PASSAGEM, semImagem: false, longe: false }

  it('fica vazio com a camada desligada', () => {
    expect(textoDaLegenda({ ...base, ligada: false }, AGORA)).toBe('')
  })

  it('avisa que a imagem está indisponível', () => {
    expect(textoDaLegenda({ ...base, ligada: false, indisponivel: true }, AGORA)).toBe('Imagem de satélite indisponível agora.')
  })

  it('diz a data e que o fogo pode ter andado', () => {
    expect(textoDaLegenda(base, AGORA)).toBe(
      'Imagem de 20/11, 10h27 (há 2 dias). Foto da manhã: o fogo pode ter andado desde então.',
    )
  })

  it('pede para aproximar quando o mapa está longe', () => {
    expect(textoDaLegenda({ ...base, longe: true }, AGORA)).toContain('Aproxime o mapa')
  })

  it('diz quando não há imagem no ponto ou quando ainda procura a data', () => {
    expect(textoDaLegenda({ ...base, passagem: null, semImagem: true }, AGORA)).toBe('Sem imagem do Sentinel-2 neste ponto.')
    expect(textoDaLegenda({ ...base, passagem: null, procurando: true }, AGORA)).toBe('Procurando a data da imagem…')
  })
})

/** Mapa de mentira: guarda fontes, camadas e ouvintes, como o MapLibre. */
function mapaFalso({ zoom = 12 } = {}) {
  const fontes = new Map()
  const camadas = []
  const ouvintes = {}
  return {
    fontes,
    camadas,
    zoom,
    centro: [-60.68, 3.1],
    addSource: (id, fonte) => fontes.set(id, fonte),
    getSource: (id) => fontes.get(id),
    removeSource: (id) => fontes.delete(id),
    addLayer(camada, antes) {
      camadas.push({ ...camada, antes })
    },
    getLayer: (id) => camadas.find((c) => c.id === id),
    removeLayer(id) {
      camadas.splice(camadas.findIndex((c) => c.id === id), 1)
    },
    on: (tipo, ouvinte) => (ouvintes[tipo] ??= []).push(ouvinte),
    disparar: (tipo, evento = {}) => (ouvintes[tipo] ?? []).forEach((o) => o(evento)),
    getZoom() {
      return this.zoom
    },
    getCenter() {
      return { toArray: () => this.centro }
    },
  }
}

const respostaDaGrade = (features) => ({ ok: true, json: async () => ({ features }) })
const umaPassagem = [{ properties: { orbita_relativa: 53, dt_passagem: '20-11-2026 11:27' } }]

describe('camada de imagem de satélite', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('não pede nada enquanto está desligada', () => {
    const fetchFalso = vi.fn()
    vi.stubGlobal('fetch', fetchFalso)
    const mapa = mapaFalso()
    criarImagemDeSatelite({ mapa })
    mapa.disparar('moveend')
    expect(fetchFalso).not.toHaveBeenCalled()
    expect(mapa.fontes.size).toBe(0)
  })

  it('ao ligar, põe a imagem por baixo da camada indicada e devolve a data da passagem', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => respostaDaGrade(umaPassagem)))
    const mapa = mapaFalso()
    const estados = []
    const imagem = criarImagemDeSatelite({ mapa, antesDe: () => 'eventos-area', aoMudar: (e) => estados.push(e) })
    await imagem.ligar()
    expect(mapa.fontes.get('imagem-satelite').tiles[0]).toContain('sentinel_swir')
    expect(mapa.fontes.get('imagem-satelite').minzoom).toBe(ZOOM_MINIMO)
    expect(mapa.camadas[0]).toMatchObject({ id: 'imagem-satelite', type: 'raster', antes: 'eventos-area' })
    expect(estados.at(-1)).toMatchObject({ ligada: true, indisponivel: false, passagem: { orbita: 53 } })
  })

  it('usa o ponto indicado para procurar a data, e não o centro do mapa', async () => {
    const fetchFalso = vi.fn(async () => respostaDaGrade(umaPassagem))
    vi.stubGlobal('fetch', fetchFalso)
    const imagem = criarImagemDeSatelite({ mapa: mapaFalso(), lugar: () => [-61.2, 3.2] })
    await imagem.ligar()
    expect(decodeURIComponent(fetchFalso.mock.calls[0][0]).replaceAll('+', ' ')).toContain('POINT(-61.2 3.2)')
  })

  it('se o serviço não responde, a camada some e o estado avisa', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => {
      throw new Error('sem rede')
    }))
    const mapa = mapaFalso()
    const estados = []
    const imagem = criarImagemDeSatelite({ mapa, aoMudar: (e) => estados.push(e) })
    await imagem.ligar()
    expect(mapa.fontes.size).toBe(0)
    expect(mapa.camadas).toEqual([])
    expect(estados.at(-1)).toMatchObject({ ligada: false, indisponivel: true })
  })

  it('se o mapa ainda não aceita camadas, avisa em vez de quebrar a tela', async () => {
    const fetchFalso = vi.fn()
    vi.stubGlobal('fetch', fetchFalso)
    const mapa = mapaFalso()
    mapa.addSource = () => {
      throw new Error('Style is not done loading')
    }
    const imagem = criarImagemDeSatelite({ mapa })
    await imagem.ligar()
    expect(imagem.estado).toMatchObject({ ligada: false, indisponivel: true })
    expect(fetchFalso).not.toHaveBeenCalled()
  })

  it('se os ladrilhos falham em seguida, a camada some', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => respostaDaGrade(umaPassagem)))
    const mapa = mapaFalso()
    const imagem = criarImagemDeSatelite({ mapa })
    await imagem.ligar()
    for (let i = 0; i < 3; i++) mapa.disparar('error', { sourceId: 'imagem-satelite' })
    expect(imagem.estado.ligada).toBe(true)
    mapa.disparar('error', { sourceId: 'outra-fonte' })
    mapa.disparar('error', { sourceId: 'imagem-satelite' })
    expect(imagem.estado).toMatchObject({ ligada: false, indisponivel: true })
    expect(mapa.fontes.size).toBe(0)
  })

  it('ao desligar, tira a fonte do mapa e para de pedir', async () => {
    const fetchFalso = vi.fn(async () => respostaDaGrade(umaPassagem))
    vi.stubGlobal('fetch', fetchFalso)
    const mapa = mapaFalso()
    const imagem = criarImagemDeSatelite({ mapa })
    await imagem.ligar()
    imagem.desligar()
    mapa.centro = [-63, 1]
    mapa.disparar('moveend')
    expect(mapa.fontes.size).toBe(0)
    expect(fetchFalso).toHaveBeenCalledTimes(1)
    expect(imagem.estado).toMatchObject({ ligada: false, indisponivel: false })
  })

  it('procura a data de novo quando o mapa anda para longe, e avisa quando o zoom é pequeno', async () => {
    const fetchFalso = vi.fn(async () => respostaDaGrade(umaPassagem))
    vi.stubGlobal('fetch', fetchFalso)
    const mapa = mapaFalso()
    const imagem = criarImagemDeSatelite({ mapa })
    await imagem.ligar()
    mapa.centro = [-60.7, 3.12] // perto: não pergunta de novo
    mapa.disparar('moveend')
    expect(fetchFalso).toHaveBeenCalledTimes(1)
    mapa.centro = [-63, 1]
    mapa.zoom = 8
    mapa.disparar('moveend')
    expect(fetchFalso).toHaveBeenCalledTimes(2)
    expect(imagem.estado.longe).toBe(true)
  })

  it('troca a composição sem desligar', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => respostaDaGrade(umaPassagem)))
    const mapa = mapaFalso()
    const imagem = criarImagemDeSatelite({ mapa })
    await imagem.ligar()
    imagem.trocar(COMPOSICAO.COR)
    expect(mapa.fontes.get('imagem-satelite').tiles[0]).toContain('sentinel_tci')
    expect(mapa.camadas).toHaveLength(1)
  })
})
