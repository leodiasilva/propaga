import * as maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import './estilo.css'
import { CAIXA_RORAIMA, dentroDaCaixa } from './regiao.js'
import { gradeEmTornoDe } from './grade.js'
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

const el = {
  vento: document.getElementById('vento'),
  ventoDe: document.getElementById('vento-de'),
  umidade: document.getElementById('umidade'),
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
})

mapa.addControl(new maplibregl.NavigationControl(), 'top-right')
mapa.addControl(new maplibregl.ScaleControl({ unit: 'metric' }), 'bottom-left')
mapa.getCanvas().style.cursor = 'crosshair'

let ponto = null
const marcador = new maplibregl.Marker({ color: '#14110f' })

function lerClima() {
  return {
    ventoKmh: Number(el.vento.value),
    ventoDe: Number(el.ventoDe.value),
    umidadeCapim: Number(el.umidade.value),
    curaCapim: 95,
    umidadeSerrapilheira: 30,
  }
}

const formatar = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 })

function mostrarResultado(chegada, celula, clima, milissegundos) {
  const linhas = FAIXAS.map(({ horas, cor }) => {
    const ha = areaQueimadaHa(chegada, horas * 60, celula)
    return `<li><span class="amostra" style="background: rgb(${cor.join(',')})"></span>
      <strong>${horas} h</strong> ${formatar.format(ha)} ha</li>`
  }).join('')
  const { cabeca } = comportamento(CLASSE.LAVRADO, clima)
  el.resultado.innerHTML = `
    <ul class="faixas">${linhas}</ul>
    <p>Cabeça do fogo: ${formatar.format(cabeca)} m/min</p>
    <p class="nota">Combustível uniforme (lavrado), provisório. Calculado em ${formatar.format(milissegundos)} ms.</p>`
}

function simularNoPonto() {
  if (!ponto) return
  const clima = lerClima()
  const inicio = performance.now()
  const { grade, ignicao, cantos } = gradeEmTornoDe(ponto, clima)
  const { chegada } = simular(grade, clima, ignicao, { tempoMaximo: HORIZONTE_MIN })
  const milissegundos = performance.now() - inicio

  const imagem = { url: pintarMancha(chegada, grade.nx, grade.ny), coordinates: cantos }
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
  mostrarResultado(chegada, grade.celula, clima, milissegundos)
  enquadrar(chegada, grade, cantos)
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
    { padding: 60, maxZoom: 14, duration: 600 },
  )
}

mapa.on('load', () => {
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

for (const campo of [el.vento, el.ventoDe, el.umidade]) {
  campo.addEventListener('change', simularNoPonto)
}
