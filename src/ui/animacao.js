// O fogo andando no mapa: a mancha de cada instante numa camada de canvas do
// MapLibre e as chamas, desenhadas num canvas por cima do mapa, nas células
// da frente. As contas ficam em chamas.js; aqui só o desenho.

import { celulasDaFrente, faseDaChama, pintarInstante, recorteDoFogo } from './chamas.js'
import { prefereMenosMovimento } from './regua.js'

const ID_PADRAO = 'mancha'

/**
 * @param {import('maplibre-gl').Map} mapa
 * @param {() => string|undefined} antesDe camada sob a qual a mancha entra
 * @param {{id?: string}} [opcoes] `id` da fonte e da camada, para ter mais de uma animação no mapa
 */
export function criarAnimacao(mapa, antesDe, { id: ID = ID_PADRAO } = {}) {
  const mancha = document.createElement('canvas')
  const ctxMancha = mancha.getContext('2d')
  const camadaDasChamas = document.createElement('canvas')
  camadaDasChamas.className = 'chamas'
  camadaDasChamas.setAttribute('aria-hidden', 'true')
  mapa.getContainer().appendChild(camadaDasChamas)
  const ctxChamas = camadaDasChamas.getContext('2d')

  let sim = null
  let imagem = null
  let instante = 0
  let frente = []
  let tocando = false

  function coordenadasDoRecorte(r) {
    const { cantos, nx, ny } = sim
    const [o, n] = cantos[0]
    const [l, s] = cantos[2]
    const lon = (c) => o + (c / nx) * (l - o)
    const lat = (li) => n - (li / ny) * (n - s)
    return [
      [lon(r.c0), lat(r.l0)],
      [lon(r.c0 + r.largura), lat(r.l0)],
      [lon(r.c0 + r.largura), lat(r.l0 + r.altura)],
      [lon(r.c0), lat(r.l0 + r.altura)],
    ]
  }

  function centroDaCelula(i) {
    const { cantos, nx, ny } = sim
    const [o, n] = cantos[0]
    const [l, s] = cantos[2]
    const col = i % nx
    const lin = (i - col) / nx
    return [o + ((col + 0.5) / nx) * (l - o), n - ((lin + 0.5) / ny) * (n - s)]
  }

  function pintar(cinzas) {
    pintarInstante(imagem.data, sim.chegada, sim.piorCaso, sim.nx, sim.recorte, instante, {
      cinzas,
      horizonte: sim.horizonte,
      ...sim.escala,
    })
    ctxMancha.putImageData(imagem, 0, 0)
    const fonte = mapa.getSource(ID)
    if (fonte) {
      // a fonte de canvas relê o desenho a cada quadro enquanto toca
      fonte.play()
      if (!tocando) requestAnimationFrame(() => mapa.getSource(ID)?.pause())
    }
  }

  function ajustarTamanho() {
    const { clientWidth: w, clientHeight: h } = mapa.getContainer()
    const r = devicePixelRatio || 1
    if (camadaDasChamas.width !== Math.round(w * r) || camadaDasChamas.height !== Math.round(h * r)) {
      camadaDasChamas.width = Math.round(w * r)
      camadaDasChamas.height = Math.round(h * r)
      camadaDasChamas.style.width = `${w}px`
      camadaDasChamas.style.height = `${h}px`
    }
    return r
  }

  function desenharChamas(relogio) {
    const r = ajustarTamanho()
    ctxChamas.setTransform(r, 0, 0, r, 0, 0)
    ctxChamas.clearRect(0, 0, camadaDasChamas.width, camadaDasChamas.height)
    if (!sim || !frente.length || prefereMenosMovimento()) return
    // tamanho de uma célula na tela, para a chama acompanhar o zoom
    const a = mapa.project(centroDaCelula(0))
    const b = mapa.project(centroDaCelula(1))
    const celulaPx = Math.hypot(b.x - a.x, b.y - a.y)
    const base = Math.max(11, Math.min(34, celulaPx * 2.6))
    const hora = Math.min(sim.climas.length - 1, Math.floor(instante / 60))
    const clima = sim.climas[hora]
    const escala = sim.escalaDaHora(clima)
    // o vento sopra para o lado oposto de onde vem; a chama se inclina para lá
    const rumo = (((clima.ventoDe ?? 0) + 180 - mapa.getBearing()) * Math.PI) / 180
    const forcaDoVento = Math.min(1, (clima.ventoKmh ?? 0) / 25)
    for (const i of frente) {
      const p = mapa.project(centroDaCelula(i))
      const fase = faseDaChama(i)
      const tremor = 0.78 + 0.22 * Math.sin(relogio / 140 + fase) + 0.08 * Math.sin(relogio / 53 + 2 * fase)
      const h = base * escala * tremor
      const w = h * 0.55
      const inclinacao = Math.sin(rumo) * h * 0.45 * forcaDoVento
      // brilho em volta da chama
      const brilho = ctxChamas.createRadialGradient(p.x, p.y - h * 0.3, 0, p.x, p.y - h * 0.3, h * 0.75)
      brilho.addColorStop(0, 'rgba(255, 170, 70, 0.35)')
      brilho.addColorStop(1, 'rgba(255, 170, 70, 0)')
      ctxChamas.fillStyle = brilho
      ctxChamas.fillRect(p.x - h, p.y - h * 1.1, h * 2, h * 1.6)
      const gradiente = ctxChamas.createLinearGradient(p.x, p.y, p.x + inclinacao, p.y - h)
      gradiente.addColorStop(0, 'rgba(179, 38, 30, 0.95)')
      gradiente.addColorStop(0.45, 'rgba(224, 102, 42, 0.9)')
      gradiente.addColorStop(1, 'rgba(255, 214, 122, 0.7)')
      ctxChamas.fillStyle = gradiente
      ctxChamas.beginPath()
      ctxChamas.moveTo(p.x - w / 2, p.y)
      ctxChamas.quadraticCurveTo(p.x - w * 0.6, p.y - h * 0.45, p.x + inclinacao, p.y - h)
      ctxChamas.quadraticCurveTo(p.x + w * 0.6, p.y - h * 0.45, p.x + w / 2, p.y)
      ctxChamas.closePath()
      ctxChamas.fill()
    }
  }

  // com o fogo parado, as chamas seguem tremulando enquanto a frente existir
  let quadroDasChamas = null
  function animarChamas(relogio) {
    desenharChamas(relogio)
    quadroDasChamas = frente.length && !prefereMenosMovimento() ? requestAnimationFrame(animarChamas) : null
  }
  function garantirChamas() {
    if (quadroDasChamas === null && frente.length && !prefereMenosMovimento()) quadroDasChamas = requestAnimationFrame(animarChamas)
    if (!frente.length) desenharChamas(performance.now())
  }
  mapa.on('move', () => desenharChamas(performance.now()))
  mapa.on('resize', () => desenharChamas(performance.now()))

  return {
    /**
     * Uma simulação nova.
     * @param {{chegada: Float64Array, piorCaso: Float64Array, nx: number, ny: number,
     *   cantos: number[][], climas: object[], horizonte: number, escalaDaHora: (clima: object) => number,
     *   faixa?: (minutos: number) => {cor: number[]}|null, larguraDaFrente?: number, tempoDasCinzas?: number}} dados
     *   `faixa`, `larguraDaFrente` e `tempoDasCinzas` dão a cor e a escala de tempo
     *   de um fogo que dura dias; sem eles valem as faixas de 3, 6 e 12 h
     */
    mostrar({ faixa, larguraDaFrente, tempoDasCinzas, ...dados }) {
      sim = {
        ...dados,
        escala: { faixa, larguraDaFrente, tempoDasCinzas },
        recorte: recorteDoFogo(dados.chegada, dados.piorCaso, dados.nx, dados.ny, dados.horizonte),
      }
      frente = []
      if (!sim.recorte) {
        if (mapa.getLayer(ID)) mapa.setLayoutProperty(ID, 'visibility', 'none')
        desenharChamas(performance.now())
        return
      }
      mancha.width = sim.recorte.largura
      mancha.height = sim.recorte.altura
      imagem = ctxMancha.createImageData(mancha.width, mancha.height)
      const coordinates = coordenadasDoRecorte(sim.recorte)
      if (mapa.getSource(ID)) {
        mapa.getSource(ID).setCoordinates(coordinates)
        mapa.setLayoutProperty(ID, 'visibility', 'visible')
      } else {
        mapa.addSource(ID, { type: 'canvas', canvas: mancha, coordinates, animate: false })
        mapa.addLayer(
          { id: ID, type: 'raster', source: ID, paint: { 'raster-fade-duration': 0, 'raster-resampling': 'nearest' } },
          antesDe(),
        )
      }
    },

    /** Mostra o instante t (minutos). Durante a reprodução o queimado escurece. */
    irPara(t, { tocando: agoraTocando }) {
      if (!sim?.recorte) return
      instante = t
      tocando = agoraTocando
      const fim = t >= sim.horizonte
      pintar(!fim)
      frente = fim ? [] : celulasDaFrente(sim.chegada, sim.nx, sim.recorte, t, 300, sim.escala.larguraDaFrente)
      garantirChamas()
    },

    limpar() {
      sim = null
      frente = []
      if (mapa.getLayer(ID)) mapa.setLayoutProperty(ID, 'visibility', 'none')
      desenharChamas(performance.now())
    },
  }
}
