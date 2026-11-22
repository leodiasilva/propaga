import * as maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import './estilo.css'
import { CAIXA_RORAIMA, dentroDaCaixa } from './regiao.js'
import { janelaEmTornoDe } from './grade.js'
import { carregarJanela } from './combustivel.js'
import { carregarAltitude } from './relevo.js'
import {
  buscarChuvaRecente,
  buscarPrevisao,
  climasDaPrevisao,
  MATA_PELA_CHUVA,
  mataPelaChuva,
  pontoCardeal,
  ventoMedioDe,
} from './clima.js'
import { buscarFocos, descreverSatelite, focosParaGeoJSON } from './focos.js'
import { buscarPainel, CLASSE_FRENTE_24H, frentesDoEvento, STATUS } from './censipam.js'
import { celulasDasGeometrias, centroDasGeometrias } from './rasterizar.js'
import { FAIXAS, pintarMancha } from './mancha.js'
import { arredondarPessoas, carbonoDoLavrado, noCaminhoDoFogo, pessoasNaArea } from './impacto.js'
import { comportamento } from './motor/taxa.js'
import { areaQueimadaHa } from './motor/propagacao.js'
import { CLASSE, FLORESTA } from './motor/parametros.js'
import { textoDaValidacao, textoDosCenarios } from './validacao.js'
// os mesmos ajustes calibrados que o worker usa
import calibracao from './motor/calibracao.json'
// O MapLibre 6 procura o worker ao lado do próprio módulo, o que se perde no
// empacotamento. O Vite empacota o worker e devolve a URL certa.
import urlDoWorker from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'

maplibregl.setWorkerUrl(urlDoWorker)

const [oeste, sul, leste, norte] = CAIXA_RORAIMA
const HORIZONTE_MIN = FAIXAS.at(-1).horas * 60
const BASE_COMBUSTIVEL = `${import.meta.env.BASE_URL}dados/combustivel/`
const BASE_TERRITORIO = `${import.meta.env.BASE_URL}dados/territorio/`
const BASE_INFRAESTRUTURA = `${import.meta.env.BASE_URL}dados/infraestrutura/`
const BASE_RELEVO = `${import.meta.env.BASE_URL}dados/relevo/`
const FUSO = 'America/Boa_Vista'
const CURA_DO_CAPIM = 95 // % de capim seco; estação seca

const NOME_DA_CLASSE = {
  [CLASSE.NAO_QUEIMA]: 'água, área urbana ou solo exposto',
  [CLASSE.LAVRADO]: 'lavrado',
  [CLASSE.FLORESTA]: 'floresta',
  [CLASSE.PASTO]: 'pasto ou lavoura',
  [CLASSE.CAMPO_UMIDO]: 'campo úmido',
  [CLASSE.DERRUBADA]: 'derrubada recente',
}

const el = {
  modo: document.getElementById('modo'),
  manual: document.getElementById('manual'),
  vento: document.getElementById('vento'),
  ventoDe: document.getElementById('vento-de'),
  umidade: document.getElementById('umidade'),
  mata: document.getElementById('mata'),
  eventos: document.getElementById('eventos'),
  eventosInfo: document.getElementById('eventos-info'),
  alertas: document.getElementById('alertas'),
  focos: document.getElementById('focos'),
  focosInfo: document.getElementById('focos-info'),
  usoDoSolo: document.getElementById('uso-do-solo'),
  territorios: document.getElementById('territorios'),
  infraestrutura: document.getElementById('infraestrutura'),
  populacao: document.getElementById('populacao'),
  previsao: document.getElementById('previsao'),
  resultado: document.getElementById('resultado'),
  validacao: document.getElementById('validacao'),
}

const textoValidacao = textoDaValidacao(calibracao)
if (textoValidacao) el.validacao.textContent = textoValidacao
else el.validacao.hidden = true

const mapa = new maplibregl.Map({
  container: 'mapa',
  // Mapa-base aberto (OpenFreeMap, dados OpenStreetMap), sem chave de API
  style: 'https://tiles.openfreemap.org/styles/positron',
  bounds: [
    [oeste, sul],
    [leste, norte],
  ],
  fitBoundsOptions: { padding: 24 },
  // os créditos completos dos dados ficam no rodapé do painel
  attributionControl: { compact: true, customAttribution: 'MapBiomas · © ESA WorldCover · Censipam · INPE · Open-Meteo' },
})

mapa.addControl(new maplibregl.NavigationControl(), 'top-right')
mapa.addControl(new maplibregl.ScaleControl({ unit: 'metric' }), 'bottom-left')
mapa.getCanvas().style.cursor = 'crosshair'

let meta = null
// grade de altitude; sem ela o terreno é tratado como plano
let metaRelevo = null
let painel = null
// terras indígenas, unidades de conservação, localidades e rodovias; escolas,
// unidades de saúde e linhas de transmissão
const territorio = {
  terrasIndigenas: [],
  unidadesConservacao: [],
  localidades: [],
  rodovias: [],
  escolas: [],
  saude: [],
  linhasTransmissao: [],
}
// células da Grade Estatística do Censo 2022: longitude, latitude, lado, pessoas
let populacao = null
// De onde a simulação parte: { tipo: 'ponto' | 'foco' | 'evento' | 'alerta', ... }
let origem = null
let rodada = 0
const marcador = new maplibregl.Marker({ color: '#14110f' })

const inteiro = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 })
const decimal = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 })
const horaLocal = (iso, opcoes) => new Date(iso).toLocaleString('pt-BR', { timeZone: FUSO, ...opcoes })
const DIA_E_HORA = { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }
const SO_HORA = { hour: '2-digit', minute: '2-digit' }

function climaManual(umidadeSerrapilheira) {
  return {
    ventoKmh: Number(el.vento.value),
    ventoDe: Number(el.ventoDe.value),
    umidadeCapim: Number(el.umidade.value),
    curaCapim: CURA_DO_CAPIM,
    umidadeSerrapilheira,
  }
}

/**
 * Umidade da mata: a escolhida na tela ou, no modo automático, a dos dias sem
 * chuva no ponto. Sem acesso à chuva, a mata conta como úmida.
 */
async function obterMata(ponto) {
  if (el.mata.value !== 'auto') return { umidade: Number(el.mata.value), nota: '' }
  try {
    const { dias, umidade } = mataPelaChuva(await buscarChuvaRecente(ponto))
    const estado = umidade < FLORESTA.LIMIAR_UMIDADE ? 'seca o bastante para queimar' : 'úmida, segura o fogo'
    const quantos = dias >= 30 ? '30 dias ou mais' : `${dias} ${dias === 1 ? 'dia' : 'dias'}`
    return { umidade, nota: `<p class="nota">Mata: ${quantos} sem chuva aqui (Open-Meteo), ${estado}.</p>` }
  } catch {
    return {
      umidade: MATA_PELA_CHUVA.umida,
      nota: '<p class="alerta">Sem acesso à chuva recente: a mata foi considerada úmida.</p>',
    }
  }
}

/** Clima da simulação: a previsão real hora a hora, ou os valores digitados. */
async function obterClimas(ponto) {
  const mata = await obterMata(ponto)
  if (el.modo.value === 'manual') {
    el.previsao.innerHTML = mata.nota
    return [climaManual(mata.umidade)]
  }
  try {
    const resposta = await buscarPrevisao(ponto)
    const climas = climasDaPrevisao(resposta, {
      curaCapim: CURA_DO_CAPIM,
      umidadeSerrapilheira: mata.umidade,
    })
    mostrarPrevisao(climas)
    el.previsao.insertAdjacentHTML('beforeend', mata.nota)
    return climas
  } catch {
    el.previsao.innerHTML =
      '<p class="alerta">Sem acesso à previsão do tempo agora. Usando os valores manuais.</p>' + mata.nota
    return [climaManual(mata.umidade)]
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

/**
 * O que está em chamas no início: as geometrias de ignição, um ponto de
 * referência (para a previsão e a janela) e o texto que descreve a origem.
 */
function prepararOrigem() {
  if (origem.tipo === 'evento') {
    const p = origem.propriedades
    const { frentes, recentes, horas } = frentesDoEvento(painel.frentes, p.id_evento)
    const geometrias = frentes.length ? frentes.map((f) => f.geometry) : [origem.geometria]
    const situacao = p.id_status_evento === STATUS.ATIVO ? 'ativo' : 'em observação'
    const ignicao = recentes
      ? `Partindo da frente de fogo das últimas 24 h (detecção mais nova há ${decimal.format(horas)} h). A área de influência do evento conta como já queimada.`
      : horas === null
        ? 'Sem frente registrada: partindo da área do evento.'
        : `Sem detecção nas últimas 24 h: partindo da mais recente, de ${inteiro.format(horas)} h atrás.`
    return {
      geometrias,
      // a área que o evento já atingiu não queima de novo
      jaQueimado: frentes.length ? [origem.geometria] : [],
      ponto: centroDasGeometrias(geometrias),
      texto: `<p><strong>Evento de fogo ${p.id_evento}</strong>, ${situacao}: ${decimal.format(p.area_total_evento)} km²,
        ${inteiro.format(p.persistencia_dias)} dias, ${inteiro.format(p.qtd_deteccoes)} detecções.
        Última em ${horaLocal(p.dt_maxima, DIA_E_HORA)}.</p><p class="nota">${ignicao}</p>`,
    }
  }
  if (origem.tipo === 'alerta') {
    const p = origem.propriedades
    return {
      geometrias: [origem.geometria],
      ponto: centroDasGeometrias([origem.geometria]),
      texto: `<p><strong>Alerta de possível novo evento</strong> (GOES), ${String(p.tipo_alerta ?? '').toLowerCase()}.
        Visto ${inteiro.format(p.n_recorrencia)} vezes entre ${horaLocal(p.dt_minima, SO_HORA)} e
        ${horaLocal(p.dt_maxima, DIA_E_HORA)}. Chance de virar evento de fogo em 12 h: ${inteiro.format(p.acuracia)}%.</p>`,
    }
  }
  if (origem.tipo === 'foco') {
    const p = origem.propriedades
    return {
      geometrias: [],
      ponto: origem.ponto,
      texto: `<p>Foco do satélite ${descreverSatelite(p.satelite)}, detectado em ${horaLocal(p.hora, DIA_E_HORA)}, em ${p.municipio}.</p>`,
    }
  }
  return { geometrias: [], ponto: origem.ponto, texto: '' }
}

/** Classe de combustível mais comum entre as células de ignição que queimam. */
function classeDaIgnicao(classes, n, celulas, climas) {
  const contagem = new Map()
  for (const { col, lin } of celulas) {
    const classe = classes[lin * n + col]
    contagem.set(classe, (contagem.get(classe) ?? 0) + 1)
  }
  const queima = (classe) => climas.some((c) => comportamento(classe, c, calibracao.ajustes).cabeca > 0)
  const ordenadas = [...contagem.entries()].sort((a, b) => b[1] - a[1])
  return (ordenadas.find(([classe]) => queima(classe)) ?? ordenadas[0])?.[0] ?? CLASSE.NAO_QUEIMA
}

/** "já na área do fogo", "em menos de 1 h" ou "em cerca de N h". */
function quando(minutos) {
  if (minutos <= 0) return 'já na área do fogo'
  if (minutos < 60) return 'em menos de 1 h'
  return `em cerca de ${inteiro.format(Math.round(minutos / 60))} h`
}

const MAX_ITENS = 8

/** Os nomes vêm de cadastros públicos; escapados antes de entrar no HTML. */
const escapar = (texto) =>
  String(texto ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])

// grupo de cada item, para o resumo "ao todo" (singular e plural)
const GRUPOS = [
  ['escola', 'escola', 'escolas'],
  ['saude', 'unidade de saúde', 'unidades de saúde'],
  ['energia', 'linha de transmissão', 'linhas de transmissão'],
  ['Localidade', 'localidade', 'localidades'],
  ['Terra indígena', 'terra indígena', 'terras indígenas'],
  ['Unidade de conservação', 'unidade de conservação', 'unidades de conservação'],
  ['Rodovia', 'rodovia', 'rodovias'],
]
const grupoDe = (item) => GRUPOS.find(([chave]) => (item.grupo ?? item.tipo ?? '').startsWith(chave))

/** "ao todo: 3 escolas, 1 unidade de saúde…", quando a lista não cabe inteira. */
function resumoDosItens(itens) {
  const contagem = new Map()
  for (const item of itens) {
    const grupo = grupoDe(item)
    if (grupo) contagem.set(grupo, (contagem.get(grupo) ?? 0) + 1)
  }
  return GRUPOS.filter((g) => contagem.has(g))
    .map((g) => `${inteiro.format(contagem.get(g))} ${contagem.get(g) === 1 ? g[1] : g[2]}`)
    .join(', ')
}

/** "Cerca de N pessoas na área projetada…", pela Grade Estatística do Censo 2022. */
function linhaDaPopulacao(pessoas) {
  if (!pessoas) return ''
  const porFaixa = FAIXAS.map(({ horas }, i) => ({ horas, n: arredondarPessoas(pessoas.provavel[i]) }))
  const em12 = porFaixa.at(-1).n
  const amais = arredondarPessoas(pessoas.piorCaso - pessoas.provavel.at(-1))
  const pior = amais >= 1 ? `; no pior caso, cerca de ${inteiro.format(amais)} a mais` : ''
  if (em12 < 1 && amais < 1) return '<p class="nota">Nenhuma pessoa recenseada na área projetada (Censo 2022).</p>'
  const faixas = porFaixa.map(({ horas, n }) => `${inteiro.format(n)} em ${horas} h`).join(', ')
  return `<p><strong>Cerca de ${inteiro.format(em12)} pessoas</strong> na área projetada (${faixas})${pior}. <span class="nota">Censo 2022, IBGE.</span></p>`
}

/** Bloco "no caminho do fogo": o que o fogo alcança até o horizonte e o carbono em jogo. */
function blocoDeImpacto({ itens, vegetacao, pessoas }) {
  const lista = itens.length
    ? `<ul class="impacto">${itens
        .slice(0, MAX_ITENS)
        .map((item) => {
          const area = item.areaHa ? `, ${inteiro.format(item.areaHa)} ha` : ''
          const tempo = item.soNoPiorCaso ? `só no pior caso, ${quando(item.minutos)}` : quando(item.minutos)
          return `<li${item.soNoPiorCaso ? ' class="pior-caso"' : ''}><strong>${escapar(item.nome)}</strong> <span class="nota">${escapar(item.tipo)}${area}</span><br><span class="quando">${tempo}</span></li>`
        })
        .join('')}</ul>${itens.length > MAX_ITENS ? `<p class="nota">e mais ${itens.length - MAX_ITENS} itens. Ao todo: ${resumoDosItens(itens)}.</p>` : ''}`
    : '<p class="nota">Nenhuma localidade, escola, unidade de saúde, terra indígena, unidade de conservação, rodovia ou linha de transmissão mapeada na área projetada.</p>'
  const carbono = carbonoDoLavrado(vegetacao.lavradoHa)
  const partes = []
  if (vegetacao.lavradoHa >= 1) {
    partes.push(
      `${inteiro.format(vegetacao.lavradoHa)} ha de lavrado, que liberariam de ${inteiro.format(carbono.minimo)} a ${inteiro.format(carbono.maximo)} t de carbono`,
    )
  }
  if (vegetacao.florestaHa >= 1) partes.push(`${inteiro.format(vegetacao.florestaHa)} ha de floresta`)
  const emJogo = partes.length ? `<p class="nota">Vegetação em risco em 12 h: ${partes.join('; ')}.</p>` : ''
  return `<p class="rotulo">No caminho do fogo, em 12 h</p>${linhaDaPopulacao(pessoas)}${lista}${emJogo}`
}

function mostrarResultado({ chegada, celula, climas, classe, texto, milissegundos, impacto, piorCasoHa }) {
  // a maior taxa da cabeça ao longo da previsão
  const cabeca = Math.max(...climas.map((c) => comportamento(classe, c, calibracao.ajustes).cabeca))
  if (!(cabeca > 0)) {
    const motivo =
      classe === CLASSE.FLORESTA
        ? 'A mata está úmida demais para o fogo se propagar.'
        : 'Aqui não há combustível.'
    // o pior caso pode queimar assim mesmo (a mata pela borda)
    const pior =
      piorCasoHa >= 1
        ? `<ul class="faixas"><li><span class="amostra listrada"></span><strong>12 h</strong> até + ${inteiro.format(piorCasoHa)} ha no pior caso, com a mata queimando pela borda</li></ul>`
        : ''
    el.resultado.innerHTML = `${texto}<p><strong>Ignição em ${NOME_DA_CLASSE[classe]}.</strong> ${motivo}</p>${pior}`
    return
  }
  const jaQueimando = areaQueimadaHa(chegada, 0, celula)
  const linhas = FAIXAS.map(({ horas, cor }) => {
    const novo = areaQueimadaHa(chegada, horas * 60, celula) - jaQueimando
    return `<li><span class="amostra" style="background: rgb(${cor.join(',')})"></span>
      <strong>${horas} h</strong> + ${inteiro.format(novo)} ha</li>`
  }).join('')
  const taxa = cabeca >= 10 ? inteiro.format(cabeca) : cabeca.toFixed(1).replace('.', ',')
  el.resultado.innerHTML = `
    ${texto}
    <p class="rotulo">Área nova projetada</p>
    <ul class="faixas">${linhas}${
      piorCasoHa >= 1
        ? `<li><span class="amostra listrada"></span><strong>12 h</strong> até + ${inteiro.format(piorCasoHa)} ha no pior caso</li>`
        : ''
    }</ul>
    <p>Ignição em <strong>${NOME_DA_CLASSE[classe]}</strong>. Cabeça do fogo: até ${taxa} m/min.</p>
    ${impacto ? blocoDeImpacto(impacto) : ''}
    <p class="nota">${textoDosCenarios(calibracao)} Calculados em ${inteiro.format(milissegundos)} ms.</p>`
}

// Os cenários rodam num processo separado, para a tela não travar.
const simulador = new Worker(new URL('./simulador.worker.js', import.meta.url), { type: 'module' })
let pedidoDoSimulador = 0

/** Roda os cenários da projeção no processo separado. */
function simularCenarios(grade, climas, ignicao) {
  const pedido = ++pedidoDoSimulador
  return new Promise((ok) => {
    const ouvir = ({ data }) => {
      if (data.pedido !== pedido) return
      simulador.removeEventListener('message', ouvir)
      ok(data)
    }
    simulador.addEventListener('message', ouvir)
    simulador.postMessage({ pedido, grade, climas, ignicao, tempoMaximo: HORIZONTE_MIN })
  })
}

/**
 * Roda a simulação e, se algum dado do mapa não carregar (sem conexão, bloco
 * fora do ar), avisa em vez de deixar a tela presa em "Calculando…".
 */
async function simularOrigem() {
  const minhaRodada = rodada + 1
  try {
    await simularOrigemSemProtecao()
  } catch (erro) {
    console.error(erro)
    if (rodada !== minhaRodada) return // já há outra simulação na frente
    el.resultado.innerHTML =
      '<p class="alerta">Não foi possível calcular agora: algum dado do mapa não carregou. Confira a conexão e clique de novo.</p>'
  }
}

async function simularOrigemSemProtecao() {
  if (!origem || !meta) return
  const estaRodada = ++rodada
  el.resultado.textContent = 'Calculando…'

  const { geometrias, jaQueimado = [], ponto, texto } = prepararOrigem()
  const climas = await obterClimas(ponto)
  if (estaRodada !== rodada) return // o usuário já pediu outra simulação
  const janela = janelaEmTornoDe(ponto, { ventoDe: ventoMedioDe(climas) }, meta)
  const [classes, elevacao] = await Promise.all([
    carregarJanela(meta, BASE_COMBUSTIVEL, janela.col0, janela.lin0, janela.n),
    metaRelevo ? carregarAltitude(metaRelevo, BASE_RELEVO, janela.col0, janela.lin0, janela.n) : null,
  ])
  if (estaRodada !== rodada) return

  const ignicao = geometrias.length ? celulasDasGeometrias(geometrias, janela) : [janela.ignicao]
  const classeDaOrigem = classeDaIgnicao(classes, janela.n, ignicao, climas)
  if (jaQueimado.length) {
    const naFrente = new Set(ignicao.map(({ col, lin }) => lin * janela.n + col))
    for (const { col, lin } of celulasDasGeometrias(jaQueimado, janela)) {
      const i = lin * janela.n + col
      if (!naFrente.has(i)) classes[i] = CLASSE.NAO_QUEIMA
    }
  }
  const grade = { nx: janela.n, ny: janela.n, celula: janela.celula, classes, ...(elevacao ? { elevacao } : {}) }
  const { provavel: chegada, piorCaso, milissegundos } = await simularCenarios(grade, climas, ignicao)
  if (estaRodada !== rodada) return

  const imagem = { url: pintarMancha(chegada, grade.nx, grade.ny, piorCaso), coordinates: janela.cantos }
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
  if (geometrias.length) marcador.remove()
  else marcador.setLngLat([ponto.lon, ponto.lat]).addTo(mapa)

  // vegetação que o fogo alcança até o horizonte, fora do que já queimava
  const haPorCelula = (grade.celula * grade.celula) / 10000
  const vegetacao = { lavradoHa: 0, florestaHa: 0 }
  for (let i = 0; i < chegada.length; i++) {
    if (!(chegada[i] > 0 && chegada[i] <= HORIZONTE_MIN)) continue
    if (classes[i] === CLASSE.LAVRADO || classes[i] === CLASSE.CAMPO_UMIDO) vegetacao.lavradoHa += haPorCelula
    else if (classes[i] === CLASSE.FLORESTA) vegetacao.florestaHa += haPorCelula
  }
  const baseDaJanela = {
    n: janela.n,
    oeste: janela.oeste,
    norte: janela.norte,
    celulaGraus: janela.celulaGraus,
    celula: janela.celula,
    horizonte: HORIZONTE_MIN,
  }
  // tudo o que o pior caso alcança; a hora vem do cenário provável quando ele também alcança
  const provaveis = new Map(
    noCaminhoDoFogo({ ...baseDaJanela, chegada }, territorio).map((item) => [`${item.tipo}|${item.nome}`, item]),
  )
  const itens = noCaminhoDoFogo({ ...baseDaJanela, chegada: piorCaso }, territorio)
    .map((item) => provaveis.get(`${item.tipo}|${item.nome}`) ?? { ...item, soNoPiorCaso: true })
    .sort((a, b) => (a.soNoPiorCaso === b.soNoPiorCaso ? a.minutos - b.minutos : a.soNoPiorCaso ? 1 : -1))
  // pessoas na área: cenário provável em 3, 6 e 12 h e o pior caso em 12 h
  const pessoas = populacao
    ? {
        provavel: pessoasNaArea({ ...baseDaJanela, chegada }, populacao, FAIXAS.map(({ horas }) => horas * 60)),
        piorCaso: pessoasNaArea({ ...baseDaJanela, chegada: piorCaso }, populacao, [HORIZONTE_MIN])[0],
      }
    : null

  mostrarResultado({
    chegada,
    celula: grade.celula,
    climas,
    classe: classeDaOrigem,
    texto,
    milissegundos,
    impacto: { itens, vegetacao, pessoas },
    piorCasoHa: areaQueimadaHa(piorCaso, HORIZONTE_MIN, grade.celula) - areaQueimadaHa(piorCaso, 0, grade.celula),
  })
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

const visibilidade = (caixa) => (caixa.checked ? 'visible' : 'none')

/** Eventos de fogo, frentes e alertas do Painel do Fogo do Censipam. */
async function carregarPainel() {
  try {
    painel = await buscarPainel(CAIXA_RORAIMA)
  } catch {
    el.eventosInfo.textContent = 'Não foi possível carregar os eventos de fogo do Censipam agora.'
    return
  }

  mapa.addSource('eventos', { type: 'geojson', data: painel.eventos })
  mapa.addSource('frentes', { type: 'geojson', data: painel.frentes })
  mapa.addSource('alertas', { type: 'geojson', data: painel.alertas })

  const ativo = ['==', ['get', 'id_status_evento'], STATUS.ATIVO]
  const camadasDeEventos = [
    {
      id: 'eventos-area',
      type: 'fill',
      source: 'eventos',
      paint: { 'fill-color': ['case', ativo, '#d7263d', '#f29f05'], 'fill-opacity': ['case', ativo, 0.3, 0.2] },
    },
    {
      id: 'eventos-borda',
      type: 'line',
      source: 'eventos',
      paint: { 'line-color': ['case', ativo, '#d7263d', '#c17d00'], 'line-width': ['case', ativo, 2, 1] },
    },
    {
      // só as frentes das últimas 24 horas; quanto mais nova, mais viva a cor
      id: 'frentes',
      type: 'fill',
      source: 'frentes',
      filter: ['>=', ['get', 'classe'], CLASSE_FRENTE_24H],
      paint: {
        'fill-color': ['match', ['get', 'classe'], 3, '#ff1f1f', 2, '#ff6a00', '#ffa200'],
        'fill-opacity': 0.85,
        'fill-outline-color': '#5c0000',
      },
    },
  ]
  for (const camada of camadasDeEventos) {
    mapa.addLayer({ ...camada, layout: { visibility: visibilidade(el.eventos) } })
  }
  mapa.addLayer({
    id: 'alertas-area',
    type: 'fill',
    source: 'alertas',
    layout: { visibility: visibilidade(el.alertas) },
    paint: { 'fill-color': '#8338ec', 'fill-opacity': 0.25 },
  })
  mapa.addLayer({
    id: 'alertas-borda',
    type: 'line',
    source: 'alertas',
    layout: { visibility: visibilidade(el.alertas) },
    paint: { 'line-color': '#8338ec', 'line-width': 2, 'line-dasharray': [2, 1.5] },
  })

  const eventos = painel.eventos.features
  const ativos = eventos.filter((f) => f.properties.id_status_evento === STATUS.ATIVO).length
  const quando = horaLocal(painel.quando, painel.doCache ? DIA_E_HORA : SO_HORA)
  el.eventosInfo.textContent = painel.doCache
    ? `Servidor do Censipam fora do ar: mostrando os dados de ${quando}.`
    : `${ativos} ativos e ${eventos.length - ativos} em observação na região. ` +
      `${painel.alertas.features.length} alertas de possível novo evento. Consultado às ${quando}. ` +
      'Clique num evento para simular a partir da frente de fogo.'
}

let focosCarregados = false

/** Focos de calor do INPE: só baixados se o usuário ligar a camada. */
async function carregarFocos() {
  if (focosCarregados) return
  focosCarregados = true
  el.focosInfo.textContent = 'Carregando os focos…'
  try {
    const focos = await buscarFocos()
    mapa.addSource('focos', { type: 'geojson', data: focosParaGeoJSON(focos) })
    mapa.addLayer({
      id: 'focos',
      type: 'circle',
      source: 'focos',
      // o foco mais fino (VIIRS, 375 m) fica por cima do mais grosseiro
      layout: { visibility: visibilidade(el.focos), 'circle-sort-key': ['-', ['coalesce', ['get', 'resolucao'], 9999]] },
      paint: {
        'circle-radius': ['interpolate', ['linear'], ['zoom'], 5, 3, 10, 6],
        'circle-color': '#111111',
        'circle-stroke-color': '#ffffff',
        'circle-stroke-width': 1,
      },
    })
    const viirs = focos.filter((f) => f.resolucao === 375).length
    el.focosInfo.textContent = `${inteiro.format(focos.length)} focos em Roraima desde ontem, ${inteiro.format(viirs)} do VIIRS (375 m).`
  } catch {
    focosCarregados = false
    el.focosInfo.textContent = 'Não foi possível carregar os focos do INPE agora.'
  }
}

/** Primeira feição sob o clique numa das camadas, se a camada existir e estiver visível. */
function feicaoSob(ponto, camadas, folga = 0) {
  const existentes = camadas.filter((id) => mapa.getLayer(id))
  if (existentes.length === 0) return null
  const area = folga
    ? [
        [ponto.x - folga, ponto.y - folga],
        [ponto.x + folga, ponto.y + folga],
      ]
    : ponto
  return mapa.queryRenderedFeatures(area, { layers: existentes })[0] ?? null
}

function escolherOrigem(evento) {
  const noEvento = feicaoSob(evento.point, ['frentes', 'eventos-area'])
  if (noEvento) {
    // a feição do mapa pode vir recortada: usa a original, pelo identificador
    const id = noEvento.properties.id_evento
    const original = painel.eventos.features.find((f) => f.properties.id_evento === id)
    if (original) return { tipo: 'evento', propriedades: original.properties, geometria: original.geometry }
  }
  const noAlerta = feicaoSob(evento.point, ['alertas-area'])
  if (noAlerta) return { tipo: 'alerta', propriedades: noAlerta.properties, geometria: noAlerta.geometry }

  const noFoco = feicaoSob(evento.point, ['focos'], 8)
  if (noFoco) {
    const [lon, lat] = noFoco.geometry.coordinates
    return { tipo: 'foco', propriedades: noFoco.properties, ponto: { lon, lat } }
  }
  const { lng, lat } = evento.lngLat
  if (!dentroDaCaixa(lng, lat)) return null
  return { tipo: 'ponto', ponto: { lon: lng, lat } }
}

/** Camadas de território: para o mapa e para o cálculo do que está no caminho. */
async function carregarTerritorio() {
  const arquivos = {
    terrasIndigenas: 'terras_indigenas',
    unidadesConservacao: 'unidades_conservacao',
    localidades: 'localidades',
    rodovias: 'rodovias',
  }
  await Promise.all(
    Object.entries(arquivos).map(async ([chave, nome]) => {
      try {
        const geo = await (await fetch(`${BASE_TERRITORIO}${nome}.geojson`)).json()
        territorio[chave] = geo.features
        mapa.addSource(`territorio-${nome}`, { type: 'geojson', data: geo })
      } catch {
        // sem a camada, o painel de impacto segue com as demais
      }
    }),
  )
  const visivel = visibilidade(el.territorios)
  const antesDe = mapa.getLayer('mancha') ? 'mancha' : 'roraima-contorno'
  if (mapa.getSource('territorio-terras_indigenas')) {
    mapa.addLayer(
      {
        id: 'territorio-ti',
        type: 'line',
        source: 'territorio-terras_indigenas',
        layout: { visibility: visivel },
        paint: { 'line-color': '#7b2cbf', 'line-width': 1.2, 'line-dasharray': [3, 2] },
      },
      antesDe,
    )
  }
  if (mapa.getSource('territorio-unidades_conservacao')) {
    mapa.addLayer(
      {
        id: 'territorio-uc',
        type: 'line',
        source: 'territorio-unidades_conservacao',
        layout: { visibility: visivel },
        paint: { 'line-color': '#1b7f3b', 'line-width': 1.2, 'line-dasharray': [1, 1.5] },
      },
      antesDe,
    )
  }
  if (mapa.getSource('territorio-localidades')) {
    mapa.addLayer({
      id: 'territorio-localidades',
      type: 'circle',
      source: 'territorio-localidades',
      minzoom: 7,
      layout: { visibility: visivel },
      paint: { 'circle-radius': 3, 'circle-color': '#14110f', 'circle-stroke-color': '#ffffff', 'circle-stroke-width': 1 },
    })
  }
}

/**
 * Escolas, unidades de saúde, linhas de transmissão e a população do Censo
 * 2022: para o mapa e para o cálculo do que está no caminho.
 */
async function carregarInfraestrutura() {
  const arquivos = {
    escolas: ['escolas', 'escola'],
    saude: ['saude', 'saude'],
    linhasTransmissao: ['linhas_transmissao', 'energia'],
  }
  await Promise.all([
    ...Object.entries(arquivos).map(async ([chave, [nome, grupo]]) => {
      try {
        const geo = await (await fetch(`${BASE_INFRAESTRUTURA}${nome}.geojson`)).json()
        for (const f of geo.features) f.properties.grupo = grupo
        territorio[chave] = geo.features
        mapa.addSource(`infra-${nome}`, { type: 'geojson', data: geo })
      } catch {
        // sem a camada, o painel de impacto segue com as demais
      }
    }),
    (async () => {
      try {
        const { celulas } = await (await fetch(`${BASE_INFRAESTRUTURA}populacao.json`)).json()
        populacao = Float64Array.from(celulas)
        const pontos = []
        for (let k = 0; k + 3 < celulas.length; k += 4) {
          pontos.push({
            type: 'Feature',
            geometry: { type: 'Point', coordinates: [celulas[k], celulas[k + 1]] },
            properties: { pessoas: celulas[k + 3] },
          })
        }
        mapa.addSource('populacao', { type: 'geojson', data: { type: 'FeatureCollection', features: pontos } })
      } catch {
        // sem a grade, o painel não mostra a população
      }
    })(),
  ])
  const antesDe = mapa.getLayer('mancha') ? 'mancha' : 'roraima-contorno'
  if (mapa.getSource('populacao')) {
    mapa.addLayer(
      {
        id: 'populacao',
        type: 'heatmap',
        source: 'populacao',
        layout: { visibility: visibilidade(el.populacao) },
        paint: {
          'heatmap-weight': ['interpolate', ['linear'], ['get', 'pessoas'], 0, 0, 200, 1],
          'heatmap-radius': ['interpolate', ['linear'], ['zoom'], 5, 4, 10, 18],
          'heatmap-opacity': 0.7,
          'heatmap-color': [
            'interpolate',
            ['linear'],
            ['heatmap-density'],
            0,
            'rgba(37, 99, 235, 0)',
            0.3,
            '#93c5fd',
            1,
            '#1e3a8a',
          ],
        },
      },
      antesDe,
    )
  }
  const visivel = visibilidade(el.infraestrutura)
  if (mapa.getSource('infra-linhas_transmissao')) {
    mapa.addLayer(
      {
        id: 'infra-linhas',
        type: 'line',
        source: 'infra-linhas_transmissao',
        layout: { visibility: visivel },
        paint: { 'line-color': '#0b7285', 'line-width': 1.6 },
      },
      antesDe,
    )
  }
  const pontos = { escolas: '#1d4ed8', saude: '#be185d' }
  for (const [nome, cor] of Object.entries(pontos)) {
    if (!mapa.getSource(`infra-${nome}`)) continue
    mapa.addLayer({
      id: `infra-${nome}`,
      type: 'circle',
      source: `infra-${nome}`,
      minzoom: 8,
      layout: { visibility: visivel },
      paint: { 'circle-radius': 3, 'circle-color': cor, 'circle-stroke-color': '#ffffff', 'circle-stroke-width': 1 },
    })
  }
}

// 'style.load' chega antes de 'load, que espera todos os blocos do mapa-base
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
    paint: { 'line-color': '#3a312b', 'line-width': 1.5 },
  })

  carregarPainel()
  carregarTerritorio()
  carregarInfraestrutura()
  fetch(`${BASE_RELEVO}meta.json`)
    .then((r) => (r.ok ? r.json() : null))
    .then((m) => (metaRelevo = m))
    .catch(() => {})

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
    const escolhida = escolherOrigem(evento)
    if (!escolhida) {
      el.resultado.textContent = 'Escolha um ponto dentro de Roraima.'
      return
    }
    origem = escolhida
    simularOrigem()
  })
})

function aplicarModo() {
  el.manual.disabled = el.modo.value !== 'manual'
}

el.modo.addEventListener('change', () => {
  aplicarModo()
  simularOrigem()
})
for (const campo of [el.vento, el.ventoDe, el.umidade, el.mata]) {
  campo.addEventListener('change', simularOrigem)
}
aplicarModo()

function ligarChave(caixa, camadas) {
  caixa.addEventListener('change', () => {
    for (const camada of camadas) {
      if (mapa.getLayer(camada)) mapa.setLayoutProperty(camada, 'visibility', visibilidade(caixa))
    }
  })
}
ligarChave(el.eventos, ['eventos-area', 'eventos-borda', 'frentes'])
ligarChave(el.alertas, ['alertas-area', 'alertas-borda'])
ligarChave(el.usoDoSolo, ['uso-do-solo'])
ligarChave(el.territorios, ['territorio-ti', 'territorio-uc', 'territorio-localidades'])
ligarChave(el.infraestrutura, ['infra-linhas', 'infra-escolas', 'infra-saude'])
ligarChave(el.populacao, ['populacao'])
ligarChave(el.focos, ['focos'])
el.focos.addEventListener('change', () => {
  if (el.focos.checked) carregarFocos()
})
