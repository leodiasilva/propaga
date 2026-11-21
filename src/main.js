import * as maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import './estilo.css'
import { CAIXA_RORAIMA, dentroDaCaixa } from './regiao.js'
import { janelaEmTornoDe } from './grade.js'
import { carregarJanela } from './combustivel.js'
import { FAIXAS, pintarMancha } from './mancha.js'
import { comportamento } from './motor/taxa.js'
import { areaQueimadaHa, simular } from './motor/propagacao.js'
import { CLASSE } from './motor/parametros.js'
// O MapLibre 6 procura o worker ao lado do próprio módulo, o que se perde no
// empacotamento. O Vite empacota o worker e devolve a URL certa.
import urlDoWorker from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'

maplibregl.setWorkerUrl(urlDoWorker)

const [oeste, sul, leste, norte] = CAIXA_RORAIMA
const HORIZONTE_MIN = FAIXAS.at(-1).horas * 60
const BASE_COMBUSTIVEL = `${import.meta.env.BASE_URL}dados/combustivel/`

const NOME_DA_CLASSE = {
  [CLASSE.NAO_QUEIMA]: 'água, área urbana ou solo exposto',
  [CLASSE.LAVRADO]: 'lavrado',
  [CLASSE.FLORESTA]: 'floresta',
  [CLASSE.PASTO]: 'pasto ou lavoura',
  [CLASSE.CAMPO_UMIDO]: 'campo úmido',
}

const el = {
  vento: document.getElementById('vento'),
  ventoDe: document.getElementById('vento-de'),
  umidade: document.getElementById('umidade'),
  mata: document.getElementById('mata'),
  usoDoSolo: document.getElementById('uso-do-solo'),
  resultado: document.getElementById('resultado'),
}

const mapa = new maplibregl.Map({
  container: 'mapa',
  // Mapa-base aberto (OpenFreeMap, dados OpenStreetMap), sem chave de API
  style: 'https://tiles.openfreemap.org/styles/positron',
  bounds: [
    [oeste, sul],
    [leste, norte],
  ],
  fitBoundsOptions: { padding: 24 },
  // fontes de imagem não aceitam atribuição própria
  attributionControl: { customAttribution: 'Cobertura do solo: © ESA WorldCover 2021 (CC BY 4.0)' },
})

mapa.addControl(new maplibregl.NavigationControl(), 'top-right')
mapa.addControl(new maplibregl.ScaleControl({ unit: 'metric' }), 'bottom-left')
mapa.getCanvas().style.cursor = 'crosshair'

let meta = null
let ponto = null
let rodada = 0
const marcador = new maplibregl.Marker({ color: '#14110f' })

function lerClima() {
  return {
    ventoKmh: Number(el.vento.value),
    ventoDe: Number(el.ventoDe.value),
    umidadeCapim: Number(el.umidade.value),
    curaCapim: 95,
    umidadeSerrapilheira: Number(el.mata.value),
  }
}

const formatar = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 })

function mostrarResultado(chegada, celula, clima, classeNoPonto, milissegundos) {
  const { cabeca } = comportamento(classeNoPonto, clima)
  if (!(cabeca > 0)) {
    const motivo =
      classeNoPonto === CLASSE.FLORESTA
        ? 'A mata está úmida demais para o fogo se propagar.'
        : 'Aqui não há combustível.'
    el.resultado.innerHTML = `<p><strong>Ponto em ${NOME_DA_CLASSE[classeNoPonto]}.</strong> ${motivo}</p>`
    return
  }
  const linhas = FAIXAS.map(({ horas, cor }) => {
    const ha = areaQueimadaHa(chegada, horas * 60, celula)
    return `<li><span class="amostra" style="background: rgb(${cor.join(',')})"></span>
      <strong>${horas} h</strong> ${formatar.format(ha)} ha</li>`
  }).join('')
  const taxa = cabeca >= 10 ? formatar.format(cabeca) : cabeca.toFixed(1).replace('.', ',')
  el.resultado.innerHTML = `
    <ul class="faixas">${linhas}</ul>
    <p>Ignição em <strong>${NOME_DA_CLASSE[classeNoPonto]}</strong>. Cabeça do fogo: ${taxa} m/min.</p>
    <p class="nota">Calculado em ${formatar.format(milissegundos)} ms.</p>`
}

async function simularNoPonto() {
  if (!ponto || !meta) return
  const estaRodada = ++rodada
  const clima = lerClima()
  const janela = janelaEmTornoDe(ponto, clima, meta)
  const classes = await carregarJanela(meta, BASE_COMBUSTIVEL, janela.col0, janela.lin0, janela.n)
  if (estaRodada !== rodada) return // o usuário já pediu outra simulação

  const grade = { nx: janela.n, ny: janela.n, celula: janela.celula, classes }
  const inicio = performance.now()
  const { chegada } = simular(grade, clima, janela.ignicao, { tempoMaximo: HORIZONTE_MIN })
  const milissegundos = performance.now() - inicio

  const imagem = { url: pintarMancha(chegada, grade.nx, grade.ny), coordinates: janela.cantos }
  const fonte = mapa.getSource('mancha')
  if (fonte) {
    fonte.updateImage(imagem)
  } else {
    mapa.addSource('mancha', { type: 'image', ...imagem })
    mapa.addLayer(
      { id: 'mancha', type: 'raster', source: 'mancha', paint: { 'raster-fade-duration': 0, 'raster-resampling': 'nearest' } },
      'roraima-contorno',
    )
  }
  marcador.setLngLat([ponto.lon, ponto.lat]).addTo(mapa)
  const classeNoPonto = classes[janela.ignicao.lin * janela.n + janela.ignicao.col]
  mostrarResultado(chegada, grade.celula, clima, classeNoPonto, milissegundos)
  enquadrar(chegada, grade, janela.cantos)
}

/** Aproxima o mapa da área atingida até o horizonte da projeção. */
function enquadrar(chegada, { nx, ny }, cantos) {
  let c0 = nx
  let c1 = -1
  let l0 = ny
  let l1 = -1
  for (let i = 0; i < chegada.length; i++) {
    if (chegada[i] === Infinity) continue
    const col = i % nx
    const lin = (i - col) / nx
    if (col < c0) c0 = col
    if (col > c1) c1 = col
    if (lin < l0) l0 = lin
    if (lin > l1) l1 = lin
  }
  if (c1 < 0) return
  const [o, n] = cantos[0]
  const [l, s] = cantos[2]
  const lon = (col) => o + (col / nx) * (l - o)
  const lat = (lin) => n - (lin / ny) * (n - s)
  mapa.fitBounds(
    [
      [lon(c0), lat(l1 + 1)],
      [lon(c1 + 1), lat(l0)],
    ],
    { padding: 60, maxZoom: 13, duration: 600 },
  )
}

mapa.on('load', async () => {
  mapa.addSource('roraima', {
    type: 'geojson',
    data: `${import.meta.env.BASE_URL}dados/roraima.geojson`,
    attribution: 'Limite estadual: IBGE',
  })
  mapa.addLayer({
    id: 'roraima-contorno',
    type: 'line',
    source: 'roraima',
    paint: { 'line-color': '#e8590c', 'line-width': 2 },
  })

  try {
    meta = await (await fetch(`${BASE_COMBUSTIVEL}meta.json`)).json()
  } catch {
    el.resultado.textContent = 'Não foi possível carregar os dados de uso do solo.'
    return
  }

  mapa.addSource('uso-do-solo', {
    type: 'image',
    url: `${BASE_COMBUSTIVEL}${meta.visao.arquivo}`,
    coordinates: [
      [meta.oeste, meta.norte],
      [meta.visao.leste, meta.norte],
      [meta.visao.leste, meta.visao.sul],
      [meta.oeste, meta.visao.sul],
    ],
  })
  mapa.addLayer(
    { id: 'uso-do-solo', type: 'raster', source: 'uso-do-solo', paint: { 'raster-opacity': 0.55 } },
    'roraima-contorno',
  )

  mapa.on('click', (evento) => {
    const { lng, lat } = evento.lngLat
    if (!dentroDaCaixa(lng, lat)) {
      el.resultado.textContent = 'Escolha um ponto dentro de Roraima.'
      return
    }
    ponto = { lon: lng, lat }
    simularNoPonto()
  })
})

for (const campo of [el.vento, el.ventoDe, el.umidade, el.mata]) {
  campo.addEventListener('change', simularNoPonto)
}

el.usoDoSolo.addEventListener('change', () => {
  if (mapa.getLayer('uso-do-solo')) {
    mapa.setLayoutProperty('uso-do-solo', 'visibility', el.usoDoSolo.checked ? 'visible' : 'none')
  }
})
