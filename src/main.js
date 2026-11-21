import * as maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import './estilo.css'
import { CAIXA_RORAIMA } from './regiao.js'
// O MapLibre 6 procura o worker ao lado do próprio módulo, o que se perde no
// empacotamento. O Vite empacota o worker e devolve a URL certa.
import urlDoWorker from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'

maplibregl.setWorkerUrl(urlDoWorker)

const [oeste, sul, leste, norte] = CAIXA_RORAIMA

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
})
