import * as maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import './estilo.css'
import { CAIXA_RORAIMA, dentroDaCaixa } from './regiao.js'
import { janelaEmTornoDe } from './grade.js'
import { carregarJanela } from './combustivel.js'
import { buscarPrevisao, climasDaPrevisao, pontoCardeal, ventoMedioDe } from './clima.js'
import { buscarFocos, focosParaGeoJSON } from './focos.js'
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
const FUSO = 'America/Boa_Vista'
const CURA_DO_CAPIM = 95 // % de capim seco; estação seca

const NOME_DA_CLASSE = {
  [CLASSE.NAO_QUEIMA]: 'água, área urbana ou solo exposto',
  [CLASSE.LAVRADO]: 'lavrado',
  [CLASSE.FLORESTA]: 'floresta',
  [CLASSE.PASTO]: 'pasto ou lavoura',
  [CLASSE.CAMPO_UMIDO]: 'campo úmido',
}

const el = {
  modo: document.getElementById('modo'),
  manual: document.getElementById('manual'),
  vento: document.getElementById('vento'),
  ventoDe: document.getElementById('vento-de'),
  umidade: document.getElementById('umidade'),
  mata: document.getElementById('mata'),
  usoDoSolo: document.getElementById('uso-do-solo'),
  focos: document.getElementById('focos'),
  focosInfo: document.getElementById('focos-info'),
  previsao: document.getElementById('previsao'),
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
  // os créditos completos dos dados ficam no rodapé do painel
  attributionControl: { compact: true, customAttribution: '© ESA WorldCover · INPE · Open-Meteo' },
})

mapa.addControl(new maplibregl.NavigationControl(), 'top-right')
mapa.addControl(new maplibregl.ScaleControl({ unit: 'metric' }), 'bottom-left')
mapa.getCanvas().style.cursor = 'crosshair'

let meta = null
let ponto = null
let focoEscolhido = null
let rodada = 0
const marcador = new maplibregl.Marker({ color: '#14110f' })

const inteiro = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 })
const horaLocal = (iso, opcoes) => new Date(iso).toLocaleString('pt-BR', { timeZone: FUSO, ...opcoes })

function climaManual() {
  return {
    ventoKmh: Number(el.vento.value),
    ventoDe: Number(el.ventoDe.value),
    umidadeCapim: Number(el.umidade.value),
    curaCapim: CURA_DO_CAPIM,
    umidadeSerrapilheira: Number(el.mata.value),
  }
}

/** Clima da simulação: a previsão real hora a hora, ou os valores digitados. */
async function obterClimas() {
  if (el.modo.value === 'manual') {
    el.previsao.textContent = ''
    return [climaManual()]
  }
  try {
    const resposta = await buscarPrevisao(ponto)
    const climas = climasDaPrevisao(resposta, {
      curaCapim: CURA_DO_CAPIM,
      umidadeSerrapilheira: Number(el.mata.value),
    })
    mostrarPrevisao(climas)
    return climas
  } catch {
    el.previsao.innerHTML =
      '<p class="alerta">Sem acesso à previsão do tempo agora. Usando os valores manuais.</p>'
    return [climaManual()]
  }
}

function mostrarPrevisao(climas) {
  const agora = climas[0]
  const ventos = climas.map((c) => c.ventoKmh)
  const umidades = climas.map((c) => c.umidadeRelativa)
  el.previsao.innerHTML = `
    <p><strong>Agora:</strong> vento de ${inteiro.format(agora.ventoKmh)} km/h vindo do ${pontoCardeal(agora.ventoDe)},
      ${inteiro.format(agora.temperatura)} °C, umidade do ar ${inteiro.format(agora.umidadeRelativa)}%.</p>
    <p><strong>Próximas 12 h:</strong> vento de ${inteiro.format(Math.min(...ventos))} a ${inteiro.format(Math.max(...ventos))} km/h,
      umidade do ar de ${inteiro.format(Math.min(...umidades))}% a ${inteiro.format(Math.max(...umidades))}%.</p>`
}

function mostrarResultado(chegada, celula, climas, classeNoPonto, milissegundos) {
  // a maior taxa da cabeça ao longo da previsão
  const cabeca = Math.max(...climas.map((c) => comportamento(classeNoPonto, c).cabeca))
  const origem = focoEscolhido
    ? `<p>Foco do satélite ${focoEscolhido.satelite}, detectado em
        ${horaLocal(focoEscolhido.hora, { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })},
        em ${focoEscolhido.municipio}.</p>`
    : ''
  if (!(cabeca > 0)) {
    const motivo =
      classeNoPonto === CLASSE.FLORESTA
        ? 'A mata está úmida demais para o fogo se propagar.'
        : 'Aqui não há combustível.'
    el.resultado.innerHTML = `${origem}<p><strong>Ponto em ${NOME_DA_CLASSE[classeNoPonto]}.</strong> ${motivo}</p>`
    return
  }
  const linhas = FAIXAS.map(({ horas, cor }) => {
    const ha = areaQueimadaHa(chegada, horas * 60, celula)
    return `<li><span class="amostra" style="background: rgb(${cor.join(',')})"></span>
      <strong>${horas} h</strong> ${inteiro.format(ha)} ha</li>`
  }).join('')
  const taxa = cabeca >= 10 ? inteiro.format(cabeca) : cabeca.toFixed(1).replace('.', ',')
  el.resultado.innerHTML = `
    ${origem}
    <ul class="faixas">${linhas}</ul>
    <p>Ignição em <strong>${NOME_DA_CLASSE[classeNoPonto]}</strong>. Cabeça do fogo: até ${taxa} m/min.</p>
    <p class="nota">Calculado em ${inteiro.format(milissegundos)} ms.</p>`
}

async function simularNoPonto() {
  if (!ponto || !meta) return
  const estaRodada = ++rodada
  el.resultado.textContent = 'Calculando…'

  const climas = await obterClimas()
  if (estaRodada !== rodada) return // o usuário já pediu outra simulação
  const janela = janelaEmTornoDe(ponto, { ventoDe: ventoMedioDe(climas) }, meta)
  const classes = await carregarJanela(meta, BASE_COMBUSTIVEL, janela.col0, janela.lin0, janela.n)
  if (estaRodada !== rodada) return

  const grade = { nx: janela.n, ny: janela.n, celula: janela.celula, classes }
  const inicio = performance.now()
  const { chegada } = simular(grade, climas, janela.ignicao, { tempoMaximo: HORIZONTE_MIN })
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
  mostrarResultado(chegada, grade.celula, climas, classeNoPonto, milissegundos)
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

async function carregarFocos() {
  try {
    const focos = await buscarFocos()
    mapa.addSource('focos', { type: 'geojson', data: focosParaGeoJSON(focos) })
    mapa.addLayer({
      id: 'focos',
      type: 'circle',
      source: 'focos',
      paint: {
        'circle-radius': ['interpolate', ['linear'], ['zoom'], 5, 3, 10, 6],
        'circle-color': '#d7263d',
        'circle-stroke-color': '#ffffff',
        'circle-stroke-width': 1,
      },
    })
    const ultimo = focos.reduce((maior, f) => (f.hora > maior ? f.hora : maior), '')
    el.focosInfo.textContent = focos.length
      ? `${inteiro.format(focos.length)} focos em Roraima desde ontem. Último às ${horaLocal(ultimo, { hour: '2-digit', minute: '2-digit' })}. Clique num foco para simular a partir dele.`
      : 'Nenhum foco em Roraima desde ontem.'
  } catch {
    el.focosInfo.textContent = 'Não foi possível carregar os focos do INPE agora.'
  }
}

// 'style.load' chega antes de 'load', que espera todos os blocos do mapa-base
mapa.once('style.load', async () => {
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

  carregarFocos()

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
    // um clique perto de um foco usa a posição exata do foco
    const { x, y } = evento.point
    const perto = mapa.getLayer('focos')
      ? mapa.queryRenderedFeatures(
          [
            [x - 8, y - 8],
            [x + 8, y + 8],
          ],
          { layers: ['focos'] },
        )
      : []
    if (perto.length) {
      const [lon, lat] = perto[0].geometry.coordinates
      ponto = { lon, lat }
      focoEscolhido = perto[0].properties
    } else {
      const { lng, lat } = evento.lngLat
      if (!dentroDaCaixa(lng, lat)) {
        el.resultado.textContent = 'Escolha um ponto dentro de Roraima.'
        return
      }
      ponto = { lon: lng, lat }
      focoEscolhido = null
    }
    simularNoPonto()
  })
})

function aplicarModo() {
  el.manual.disabled = el.modo.value !== 'manual'
}

el.modo.addEventListener('change', () => {
  aplicarModo()
  simularNoPonto()
})
for (const campo of [el.vento, el.ventoDe, el.umidade, el.mata]) {
  campo.addEventListener('change', simularNoPonto)
}
aplicarModo()

function ligarChave(caixa, camada) {
  caixa.addEventListener('change', () => {
    if (mapa.getLayer(camada)) {
      mapa.setLayoutProperty(camada, 'visibility', caixa.checked ? 'visible' : 'none')
    }
  })
}
ligarChave(el.usoDoSolo, 'uso-do-solo')
ligarChave(el.focos, 'focos')
