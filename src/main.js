import * as maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import './estilo.css'
import { CAIXA_RORAIMA, criarDentroDoEstado, dentroDaCaixa, mascaraForaDoEstado, soDentroDoEstado } from './regiao.js'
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
  umidadeDaMata,
  ventoMedioDe,
} from './clima.js'
import { buscarFocos, descreverSatelite, focosParaGeoJSON } from './focos.js'
import { buscarPainel, CLASSE_FRENTE_24H, frentesDoEvento, STATUS } from './censipam.js'
import { celulasDasGeometrias, centroDasGeometrias } from './rasterizar.js'
import { FAIXAS } from './mancha.js'
import { noCaminhoDoFogo, pessoasNaArea } from './impacto.js'
import { comportamento, fatorDeAtividade } from './motor/taxa.js'
import { areaQueimadaHa } from './motor/propagacao.js'
import { CLASSE, FLORESTA } from './motor/parametros.js'
import {
  blocosDaValidacaoRecente,
  definicaoDoAcerto,
  numerosDeConfianca,
  textoDaApresentacao,
  textoDaValidacao,
  textoDosCenarios,
  textoDosHorizontes,
} from './validacao.js'
import { FUSO, avisoDaClasse, escapar, fogoPresoNaOrigem, fundirCenarios, htmlCaminho, htmlDestaque, htmlFaixas, htmlNotasDasFaixas, textoDaCabeca } from './ui/ficha.js'
import { criarRegua } from './ui/regua.js'
import { criarSomDoFogo } from './ui/som.js'
import { textoDoAviso } from './ui/aviso_texto.js'
import { ligarEnvio } from './ui/enviar_aviso.js'
import { ligarEnvioDireto } from './ui/envio_direto_tela.js'
import { localizarEmRoraima } from './localizacao.js'
import { ligarBuscaDeLugar } from './ui/busca_lugar_tela.js'
import { recolherExplicacoes } from './ui/recolher.js'
import './ui/enviar_e_localizacao.css'
import { criarAceiro } from './ui/aceiro_tela.js'
import { criarAnimacao } from './ui/animacao.js'
import { criarModoPassado } from './ui/passado.js'
import { margensDoMapa } from './ui/enquadro.js'
import { ROTULOS_DO_MAPA } from './ui/rotulos_do_mapa.js'
import { pluralizar } from './ui/erros.js'
import { fogosParaLista, htmlListaDeFogos, lugarMaisProximo, textoDaFrente, textoDoLugar } from './ui/lista_fogos.js'
import { htmlResumoEstadual, resumoEstadual } from './ui/resumo_estadual.js'
import { criarCamadaDoRisco } from './ui/risco_fogo.js'
import { PASSOS, fraseDoClima, fraseDoTerreno, indicadorDoMapa } from './ui/processando.js'
import { criarImagemDeSatelite } from './ui/imagem_satelite.js'
import { regraDaImagem } from './ui/imagem_tela.js'
import { criarCamadaDeFogos, htmlOrigemFogoPequeno, textoDaCamada } from './ui/fogos_pequenos_tela.js'
import { celulasUrbanasDe } from './fogos_pequenos.js'
import { buscarDiasSemChuvaDoInpe } from './secura_inpe.js'
import { partesDaNotaDaMata, partesDaNotaSemChuva, textoElNino, textoElNinoCurto, textoMataSegura, textoMeiaVida, textoSeAMataEstiverSeca } from './ui/avisos.js'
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
// o retrato dos fogos publicado com o site, para quando o Censipam não responde (scripts/censipam/guardar_painel.mjs)
const RESERVA_DO_PAINEL = `${import.meta.env.BASE_URL}dados/painel_reserva.json`
const CURA_DO_CAPIM = 95 // % de capim seco; estação seca

/** `fetch` com tempo-limite: um servidor que não responde não deixa a tela esperando para sempre. */
const buscarComLimite = (url, ms = 12_000) => fetch(url, { signal: AbortSignal.timeout(ms) })

// cores do mapa, as mesmas de estilo.css
const COR = {
  tinta: '#1f2a2e',
  brasa: '#b3261e',
  chama: '#e0662a',
  pessoas: '#3f5ba8',
  terraIndigena: '#6b4fa0',
  conservacao: '#3e7a4f',
  energia: '#4a6670',
}

const NOME_DA_CLASSE = {
  [CLASSE.NAO_QUEIMA]: 'água, área urbana ou solo exposto',
  [CLASSE.LAVRADO]: 'lavrado',
  [CLASSE.FLORESTA]: 'floresta',
  [CLASSE.PASTO]: 'pasto ou lavoura',
  [CLASSE.CAMPO_UMIDO]: 'campo úmido',
  [CLASSE.DERRUBADA]: 'derrubada recente',
}

const $ = (id) => document.getElementById(id)
const NOVA_LINHA = String.fromCharCode(10)
const el = {
  modo: $('modo'),
  manual: $('manual'),
  vento: $('vento'),
  ventoDe: $('vento-de'),
  umidade: $('umidade'),
  mata: $('mata'),
  eventos: $('eventos'),
  eventosInfo: $('eventos-info'),
  eventosInfoMovel: $('eventos-info-movel'),
  fogosPequenos: $('fogos-pequenos'),
  fogosSozinhos: $('fogos-sozinhos'),
  fogosInfo: $('fogos-info'),
  imagemSatelite: $('imagem-satelite'),
  imagemComposicao: $('imagem-composicao'),
  imagemInfo: $('imagem-info'),
  avisoDoMapa: $('aviso-do-mapa'),
  alertas: $('alertas'),
  focos: $('focos'),
  focosInfo: $('focos-info'),
  usoDoSolo: $('uso-do-solo'),
  relevoSombreado: $('relevo-sombreado'),
  territorios: $('territorios'),
  infraestrutura: $('infraestrutura'),
  populacao: $('populacao'),
  previsao: $('previsao'),
  resultado: $('resultado'),
  validacao: $('validacao'),
  cenarios: $('cenarios'),
  inicio: $('inicio'),
  inicioEstado: $('inicio-estado'),
  listaDeFogos: $('lista-de-fogos'),
  resumoEstadual: $('resumo-estadual'),
  origem: $('origem'),
  origemTexto: $('origem-texto'),
  voltar: $('voltar'),
  copiarAviso: $('copiar-aviso'),
  entendaFogo: $('entenda-fogo'),
  entendaTempo: $('entenda-tempo'),
  legendaVisao: $('legenda-visao'),
  legendaProjecao: $('legenda-projecao'),
  conviteDoMapa: $('convite-do-mapa'),
  apresentacao: $('apresentacao'),
  fichaCorpo: $('ficha-corpo'),
  destaque: $('destaque'),
  avisoSeguranca: $('aviso-seguranca'),
  caminho: $('caminho'),
  ficha: $('ficha'),
  alca: $('alca'),
  camadas: $('camadas'),
  abrirCamadas: $('abrir-camadas'),
  fecharCamadas: $('fechar-camadas'),
  sobre: $('sobre'),
  abrirSobre: $('abrir-sobre'),
  regua: $('regua'),
}

const textoValidacao = textoDaValidacao(calibracao)
if (textoValidacao) el.validacao.textContent = textoValidacao
else el.validacao.hidden = true
// a contagem de eventos fica no topo; no celular, onde o topo não tem lugar, vai para a ficha
let situacaoBase = ''
function definirSituacao(texto, completo = texto) {
  el.eventosInfo.textContent = texto
  el.eventosInfo.title = completo
  el.eventosInfoMovel.textContent = texto
}

// em tela de toque, "toque" em vez de "clique"
if (matchMedia('(pointer: coarse)').matches) {
  $('dica-do-mapa').textContent = 'toque em qualquer ponto do mapa'
  $('convite-do-mapa-como').textContent = 'Toque em qualquer ponto do mapa'
  $('mapa').setAttribute('aria-label', 'Mapa de Roraima. Toque num fogo ou num ponto para simular.')
}

// a aba Confiança abre com três números e uma frase; o detalhe fica em "Como foi testado"
const numerosDaConfianca = numerosDeConfianca(calibracao)
$('numeros-de-confianca').innerHTML = numerosDaConfianca
  .map(({ numero, curto, texto }) => `<li title="${numero} ${texto}"><span class="numero">${numero}</span><span>${curto}</span></li>`)
  .join('')
$('numeros-por-extenso').innerHTML = numerosDaConfianca.map(({ numero, texto }) => `<li>${numero} ${texto}.</li>`).join('')
$('el-nino-curto').textContent = textoElNinoCurto()
// em tela baixa (notebook), a lista do que o modelo não vê começa recolhida, para a aba caber sem rolar
if (innerHeight < 860) $('confianca-limites').open = false
$('acerto-o-que-e').textContent = definicaoDoAcerto(calibracao)
el.cenarios.textContent = textoDosCenarios(calibracao)
// incerteza de medida do satélite, erro que faz o aviso chegar tarde e temporada atual: tudo lido do calibracao.json
$('validacao-recente').innerHTML = blocosDaValidacaoRecente(calibracao)
  .map(({ titulo, texto }) => `<p class="validacao"><strong>${titulo}</strong> ${texto}</p>`)
  .join('')
// frases que dependem de um ajuste ou de uma data: lidas de um lugar só (src/ui/avisos.js)
const frase = textoMeiaVida(calibracao.ajustes?.decaimento?.meiaVidaHoras)
$('limite-meia-vida').textContent = frase
$('limite-meia-vida').hidden = !frase
$('aviso-el-nino').textContent = textoElNino()
const textoHorizontes = textoDosHorizontes(calibracao)
const paragrafoHorizontes = document.getElementById('horizontes')
if (textoHorizontes) paragrafoHorizontes.textContent = textoHorizontes
else paragrafoHorizontes.hidden = true

// antes da primeira simulação, a ficha mostra quanto o modelo acerta
// o número grande é o do recorte acima da incerteza de posição do satélite, com o total ao lado (ver src/validacao.js)
const apresentacao = textoDaApresentacao(calibracao)
if (apresentacao) {
  el.apresentacao.innerHTML = `<span class="numero">${apresentacao.numero}</span><p>${apresentacao.texto}</p>`
  el.apresentacao.hidden = false
}

const mapa = new maplibregl.Map({
  container: 'mapa',
  locale: ROTULOS_DO_MAPA,
  // Mapa-base aberto (OpenFreeMap, dados OpenStreetMap), sem chave de API
  style: 'https://tiles.openfreemap.org/styles/positron',
  // o enquadramento de Roraima é feito depois, quando o mapa já tem tamanho (ver `enquadrarRoraima`)
  center: [(oeste + leste) / 2, (sul + norte) / 2],
  zoom: 5.4,
  // os créditos completos dos dados ficam em "Como funciona", em "De onde vêm os dados"
  attributionControl: { compact: true, customAttribution: 'MapBiomas · © ESA WorldCover · Censipam · INPE · IBGE · Open-Meteo' },
})

/** Enquadra Roraima inteira, mas só quando o mapa tem tamanho: com o painel oculto ou ainda sem layout, o MapLibre avisa e não enquadra. */
// os limites do próprio estado, quando o contorno carrega; até lá, a caixa com folga
let limitesDoEstado = null
function enquadrarRoraima(duracao = 0) {
  const { clientWidth, clientHeight } = mapa.getContainer()
  if (clientWidth < 100 || clientHeight < 100) return
  const [o, s, l, n] = limitesDoEstado ?? [oeste, sul, leste, norte]
  mapa.fitBounds([[o, s], [l, n]], { padding: margensDoMapa(mapa, { top: 36, bottom: 64, left: 36, right: 36 }), duration: duracao })
}
// 'load' só chega quando todos os blocos do mapa-base carregaram: se a pessoa já abriu um fogo
// (pela lista, que aparece antes), o mapa não pode voltar para Roraima inteira por baixo dela
mapa.once('load', () => {
  if (!origem && !passado.ativo) enquadrarRoraima()
})

/** Botão do mapa que volta a mostrar Roraima inteira, sem desfazer a simulação. */
const controleRoraima = {
  onAdd() {
    this.raiz = document.createElement('div')
    this.raiz.className = 'maplibregl-ctrl maplibregl-ctrl-group'
    this.raiz.innerHTML = `<button type="button" class="ver-roraima" title="Ver Roraima inteira" aria-label="Ver Roraima inteira">
      <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 9.5 10 3l7 6.5M5 8v9h10V8"/></svg></button>`
    this.raiz.firstElementChild.addEventListener('click', () => enquadrarRoraima(600))
    return this.raiz
  },
  onRemove() {
    this.raiz.remove()
  },
}

// só no desenvolvimento: o mapa no console, para depurar
if (import.meta.env.DEV) window.mapa = mapa

mapa.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right')
mapa.addControl(controleRoraima, 'top-right')
mapa.addControl(new maplibregl.ScaleControl({ unit: 'metric' }), 'bottom-left')
mapa.getCanvas().style.cursor = 'crosshair'

let meta = null
// grade de altitude; sem ela o terreno é tratado como plano
let metaRelevo = null
let painel = null
// o teste "cai dentro de Roraima?", pelo contorno do estado; null até o contorno carregar (aí vale a caixa)
let dentroDoEstado = null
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
// itens no caminho da última simulação, para acenderem durante a reprodução
let itensComPonto = []
let acesos = -1
// dias sem chuva da última simulação; `null` quando não há dado de chuva (busca falhou ou mata escolhida à mão)
let diasSemChuva = null
const marcador = new maplibregl.Marker({ color: COR.tinta })

const inteiro = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 })
const decimal = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 })
const horaLocal = (iso, opcoes) => new Date(iso).toLocaleString('pt-BR', { timeZone: FUSO, ...opcoes })
const DIA_E_HORA = { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }
const SO_HORA = { hour: '2-digit', minute: '2-digit' }

// ---------- ficha: abas, folha no celular, camadas e "Sobre" ----------

function abrirFolha(aberta) {
  const mudou = el.ficha.classList.contains('aberta') !== aberta
  el.ficha.classList.toggle('aberta', aberta)
  el.alca.setAttribute('aria-expanded', String(aberta))
  return mudou
}

const abas = [...document.querySelectorAll('[role="tab"]')]
function escolherAba(aba) {
  for (const outra of abas) {
    const ativa = outra === aba
    outra.setAttribute('aria-selected', String(ativa))
    outra.tabIndex = ativa ? 0 : -1
    $(outra.getAttribute('aria-controls')).hidden = !ativa
  }
}
for (const aba of abas) {
  aba.addEventListener('click', () => {
    escolherAba(aba)
    abrirFolha(true) // no celular, tocar numa aba da folha recolhida abre a folha
  })
  aba.addEventListener('keydown', (evento) => {
    const passo = { ArrowRight: 1, ArrowLeft: -1 }[evento.key]
    if (!passo) return
    const proxima = abas[(abas.indexOf(aba) + passo + abas.length) % abas.length]
    escolherAba(proxima)
    proxima.focus()
  })
}

el.alca.addEventListener('click', () => abrirFolha(!el.ficha.classList.contains('aberta')))

function mostrarCamadas(aberta) {
  // no celular, com a folha aberta o mapa é uma faixa de poucos pixels e o painel de camadas não cabe nele
  if (aberta) abrirFolha(false)
  el.camadas.hidden = !aberta
  el.abrirCamadas.setAttribute('aria-expanded', String(aberta))
}
el.abrirCamadas.addEventListener('click', () => mostrarCamadas(el.camadas.hidden))
el.fecharCamadas.addEventListener('click', () => {
  mostrarCamadas(false)
  el.abrirCamadas.focus()
})
document.addEventListener('keydown', (evento) => {
  if (evento.key !== 'Escape' || el.sobre.open) return
  if (!el.camadas.hidden) mostrarCamadas(false)
  // fora de um campo, Esc sai do fogo aberto e volta à lista
  else if (!evento.target.closest?.('input, select, textarea')) voltarAoInicio()
})
el.abrirSobre.addEventListener('click', () => el.sobre.showModal())

// ---------- clima ----------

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
 * chuva no ponto. Os dias vêm do INPE, nos focos de calor perto do ponto (a
 * fonte da calibração); sem foco perto ou sem resposta do INPE, da chuva do
 * Open-Meteo. Sem nenhuma das duas, a mata conta como úmida.
 */
async function obterMata(ponto) {
  if (el.mata.value !== 'auto') return { umidade: Number(el.mata.value), nota: { essencial: '', detalhe: '' }, dias: null }
  const [inpe, chuva] = await Promise.allSettled([buscarDiasSemChuvaDoInpe(ponto), buscarChuvaRecente(ponto)])
  let dias = null
  let fonte = null
  if (inpe.status === 'fulfilled' && inpe.value) {
    dias = inpe.value.dias
    fonte = 'INPE'
  } else if (chuva.status === 'fulfilled') {
    dias = mataPelaChuva(chuva.value).dias
    fonte = 'Open-Meteo'
  }
  if (dias == null) return { umidade: MATA_PELA_CHUVA.umida, nota: partesDaNotaSemChuva(), dias: null }
  const umidade = umidadeDaMata(dias, MATA_PELA_CHUVA)
  return { umidade, nota: partesDaNotaDaMata({ dias, seca: umidade < FLORESTA.LIMIAR_UMIDADE, fonte }), dias }
}

/** Clima da simulação: a previsão real hora a hora, ou os valores digitados. */
async function obterClimas(ponto) {
  const mata = await obterMata(ponto)
  diasSemChuva = mata.dias
  el.entendaTempo.innerHTML = mata.nota.detalhe
  if (el.modo.value === 'manual') {
    el.previsao.innerHTML = mata.nota.essencial
    // um clima por hora, para o enfraquecimento do fogo valer ao longo das 12 h
    return Array.from({ length: 13 }, () => climaManual(mata.umidade))
  }
  try {
    const resposta = await buscarPrevisao(ponto)
    const climas = climasDaPrevisao(resposta, {
      curaCapim: CURA_DO_CAPIM,
      umidadeSerrapilheira: mata.umidade,
    })
    mostrarPrevisao(climas)
    el.previsao.insertAdjacentHTML('beforeend', mata.nota.essencial)
    el.entendaTempo.insertAdjacentHTML('beforeend', mata.nota.detalhe)
    return climas
  } catch {
    const manual = climaManual(mata.umidade)
    el.previsao.innerHTML =
      `<p class="alerta">Sem acesso à previsão do tempo agora. Usando valores fixos: vento de ${inteiro.format(manual.ventoKmh)} km/h do ${pontoCardeal(manual.ventoDe)} e umidade do capim de ${inteiro.format(manual.umidadeCapim)}%. Dá para mudar em "Mudar o clima e a condição da mata".</p>` +
      mata.nota.essencial
    return Array.from({ length: 13 }, () => climaManual(mata.umidade))
  }
}

function mostrarPrevisao(climas) {
  const agora = climas[0]
  const ventos = climas.map((c) => c.ventoKmh)
  const umidades = climas.map((c) => c.umidadeRelativa)
  el.previsao.innerHTML = `<p>Vento de ${inteiro.format(agora.ventoKmh)} km/h do ${pontoCardeal(agora.ventoDe)} ·
    ${inteiro.format(agora.temperatura)} °C · umidade ${inteiro.format(agora.umidadeRelativa)}%</p>`
  el.entendaTempo.innerHTML = `<p class="nota">Nas próximas 12 h: vento de ${inteiro.format(Math.min(...ventos))} a ${inteiro.format(Math.max(...ventos))} km/h
    e umidade do ar de ${inteiro.format(Math.min(...umidades))}% a ${inteiro.format(Math.max(...umidades))}% (previsão do Open-Meteo para o ponto do fogo).</p>`
}

// ---------- origem da simulação ----------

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
    const ponto = centroDasGeometrias(geometrias)
    // o mesmo centro que a lista de fogos usa, para a distância ser a mesma nos dois lugares
    const lugar = textoDoLugar(lugarMaisProximo(centroDasGeometrias([origem.geometria]), territorio.localidades))
    // com cópia guardada, a idade da detecção conta desde o instante em que a cópia foi tirada
    const idadeDaCopiaH = painel.doCache ? Math.max(0, (Date.now() - Date.parse(painel.quando)) / 3600_000) : 0
    // a última detecção é a do evento, como na lista; a frente só diz de onde a projeção parte
    const frente = textoDaFrente({ horasDaFrente: horas, recentes, ultimaDeteccao: Date.parse(p.dt_maxima), agora: Date.now(), idadeDaCopiaH })
    const duracao = p.persistencia_dias >= 2 ? `em ${inteiro.format(p.persistencia_dias)} dias` : p.persistencia_dias >= 1 ? 'em 1 dia' : 'em menos de 1 dia'
    return {
      geometrias,
      // a área que o evento já atingiu não queima de novo
      jaQueimado: frentes.length ? [origem.geometria] : [],
      ponto,
      texto: `<h2 class="origem-titulo">${lugar ? escapar(lugar) : `Evento de fogo ${escapar(p.id_evento)}`}</h2>
        <p class="nota">${lugar ? `Evento ${escapar(p.id_evento)}, ${situacao} · ` : `${situacao[0].toUpperCase()}${situacao.slice(1)} · `}${decimal.format(p.area_total_evento)} km² ${duracao} · ${frente.nota}</p>${frente.alerta ? `<p class="alerta">${frente.alerta}</p>` : ''}`,
    }
  }
  if (origem.tipo === 'alerta') {
    const p = origem.propriedades
    return {
      geometrias: [origem.geometria],
      ponto: centroDasGeometrias([origem.geometria]),
      texto: `<h2 class="origem-titulo">Alerta de possível novo evento</h2>
        <p class="nota">Visto pelo satélite GOES ${inteiro.format(p.n_recorrencia)} vezes entre ${horaLocal(p.dt_minima, SO_HORA)} e
        ${horaLocal(p.dt_maxima, DIA_E_HORA)}. Chance de virar evento de fogo em 12 h: ${inteiro.format(p.acuracia)}%.</p>`,
    }
  }
  if (origem.tipo === 'fogo-pequeno') {
    const f = origem.fogo
    return {
      geometrias: [f.geometria],
      ponto: { lon: f.lon, lat: f.lat },
      texto: htmlOrigemFogoPequeno(f, (iso) => horaLocal(iso, DIA_E_HORA)),
    }
  }
  if (origem.tipo === 'foco') {
    const p = origem.propriedades
    return {
      geometrias: [],
      ponto: origem.ponto,
      texto: `<h2 class="origem-titulo">Foco de calor em ${escapar(p.municipio)}</h2>
        <p class="nota">Satélite ${descreverSatelite(p.satelite)}, detectado em ${horaLocal(p.hora, DIA_E_HORA)}.</p>`,
    }
  }
  const lugarDoPonto = textoDoLugar(lugarMaisProximo(origem.ponto, territorio.localidades))
  return {
    geometrias: [],
    ponto: origem.ponto,
    texto: `<h2 class="origem-titulo">E se pegar fogo aqui?</h2>
      <p class="nota">Fogo simulado no ponto escolhido${lugarDoPonto ? `, ${escapar(lugarDoPonto[0].toLowerCase() + lugarDoPonto.slice(1))}` : ''}, começando agora.</p>`,
  }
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

// ---------- resultado ----------

/** A parte (0 a 1) da área nova de um cenário que é mata: de onde vem o número dos cenários adversos. */
function parteDeMata(chegada, classes) {
  let total = 0
  let mata = 0
  for (let i = 0; i < chegada.length; i++) {
    if (!(chegada[i] > 0 && chegada[i] <= HORIZONTE_MIN)) continue
    total++
    if (classes[i] === CLASSE.FLORESTA) mata++
  }
  return total > 0 ? mata / total : 0
}

// o que a projeção na tela diz, para o botão "Copiar aviso" (src/ui/aviso_texto.js)
let dadosDoAviso = null

function guardarAviso({ areas, piorCasoHa, impacto, climas, inicio, limite = '' }) {
  const [titulo = '', detalhe = ''] = el.origemTexto.innerText.split(NOVA_LINHA).map((linha) => linha.trim()).filter(Boolean)
  // o que a ficha avisa vai junto na mensagem: a frente antiga e o limite da classe de origem
  const alerta = [el.origemTexto.querySelector('.alerta')?.textContent.trim(), limite].filter(Boolean).join(' ')
  dadosDoAviso = { titulo, detalhe, alerta, inicio, areas, piorCasoHa, itens: impacto.itens, pessoas: impacto.pessoas, clima: climas[0] ?? null }
  el.copiarAviso.disabled = false
}

function mostrarResultado({ chegada, celula, climas, classe, impacto, piorCasoHa, piorCasoMataPct, inicio }) {
  // a maior taxa da cabeça ao longo da previsão
  const cabeca = Math.max(...climas.map((c) => comportamento(classe, c, calibracao.ajustes).cabeca))
  const razaoLonga = calibracao.validacao?.longos?.razaoMediana
  el.caminho.innerHTML = htmlCaminho(impacto, inicio, { razaoLonga })
  if (!(cabeca > 0)) {
    const mata = classe === CLASSE.FLORESTA
    const motivo = mata ? textoMataSegura(diasSemChuva) : 'O mapa de vegetação não mostra o que queimar neste ponto.'
    el.destaque.innerHTML = htmlDestaque({
      itens: [],
      semPropagacao: motivo,
      soNoCenarioProvavel: mata,
      seAMataEstiverSeca: mata ? textoSeAMataEstiverSeca(diasSemChuva) : '',
      piorCasoHa,
    })
    el.resultado.innerHTML = `${piorCasoHa >= 1 ? htmlFaixas([], piorCasoHa, { soPiorCaso: true, mataPct: piorCasoMataPct }) : ''}<p>O fogo começa em ${NOME_DA_CLASSE[classe]}.</p>`
    el.entendaFogo.innerHTML = ''
    guardarAviso({ areas: null, piorCasoHa, impacto, climas, inicio })
    return
  }
  const jaQueimando = areaQueimadaHa(chegada, 0, celula)
  const areas = FAIXAS.map(({ horas }) => areaQueimadaHa(chegada, horas * 60, celula) - jaQueimando)
  const taxa = cabeca >= 10 ? inteiro.format(cabeca) : decimal.format(cabeca)
  const preso = fogoPresoNaOrigem(areas.at(-1), piorCasoHa)
  el.destaque.innerHTML = htmlDestaque({ itens: impacto.itens, inicio, areaHa12: areas.at(-1) })
  // preso, a frase da cabeça já diz quanto dos cenários adversos é mata; solto, a nota fica sob os números
  const cabecaDoFogo = `<p>${textoDaCabeca({ classe: NOME_DA_CLASSE[classe], taxa, preso, mataPct: piorCasoMataPct, piorCasoHa, diasSemChuva })}</p>`
  // à vista, só a tabela (com a marca "alcance possível" na linha) e, se o de referência ficou parado, a frase que explica;
  // as notas dos números vão para "Entenda esta projeção", para a ficha caber na tela
  const opcoesDasFaixas = { mataPct: preso ? 0 : piorCasoMataPct, razaoLonga }
  el.resultado.innerHTML = `${htmlFaixas(areas, piorCasoHa, { ...opcoesDasFaixas, notas: false })}${preso ? cabecaDoFogo : ''}`
  el.entendaFogo.innerHTML = `${preso ? '' : cabecaDoFogo}${htmlNotasDasFaixas(piorCasoHa, opcoesDasFaixas)}`
  const limite = avisoDaClasse(classe)
  if (limite) el.resultado.insertAdjacentHTML('afterbegin', `<p class="alerta">${limite}</p>`)
  guardarAviso({ areas, piorCasoHa, impacto, climas, inicio, limite })
}

/** Acende na lista e no mapa o que o fogo já alcançou no instante t. */
function acenderAlcancados(t) {
  for (const li of el.caminho.querySelectorAll('li[data-minutos]')) {
    const minutos = li.dataset.minutos === '' ? Infinity : Number(li.dataset.minutos)
    li.classList.toggle('alcancado', minutos <= t)
  }
  const alcancados = itensComPonto.filter((item) => item.minutos <= t)
  if (alcancados.length === acesos) return
  acesos = alcancados.length
  mapa.getSource('alcancados')?.setData({
    type: 'FeatureCollection',
    features: alcancados.map((item) => ({ type: 'Feature', geometry: { type: 'Point', coordinates: item.ponto }, properties: {} })),
  })
}

// ---------- simulação ----------

// o indicador no centro do mapa: o sinal principal de que há um cálculo em andamento (src/ui/processando.js)
const processando = indicadorDoMapa(mapa)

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

const antesDaMancha = () => (mapa.getLayer('roraima-contorno') ? 'roraima-contorno' : undefined)
const animacao = criarAnimacao(mapa, antesDaMancha)
// simulador de aceiros: a linha riscada no mapa vira faixa sem combustível (src/ui/aceiro_tela.js)
const aceiro = criarAceiro({ mapa, raiz: $('aceiro'), aoMudar: () => simularOrigem(), aoDesenhar: () => abrirFolha(false) })
// o som do fogo, gerado no navegador e desligado até a pessoa ligar no botão da régua (src/ui/som.js)
const som = criarSomDoFogo()
const regua = criarRegua(
  el.regua,
  (t, opcoes) => {
    animacao.irPara(t, opcoes)
    acenderAlcancados(t)
  },
  { som },
)

// o modo "Incêndios passados" tem a própria animação, régua e painel (src/ui/passado.js);
// ao abri-lo, a projeção sai de cena
const passado = criarModoPassado({
  mapa,
  antesDe: antesDaMancha,
  dadosDoMapa: () => ({ meta, metaRelevo }),
  som,
  bases: { combustivel: BASE_COMBUSTIVEL, relevo: BASE_RELEVO },
  ajustes: calibracao.ajustes,
  aoVoltar: () => {
    imagem.atualizar()
    enquadrarRoraima(600)
  },
  aoEsconderEvento: () => mostrarFogosDeAgora(true),
  lugarDe: (ponto) => textoDoLugar(lugarMaisProximo(ponto, territorio.localidades)),
  aoMostrarEvento: () => {
    // com um incêndio passado aberto, os fogos de hoje saem do mapa: são de outra época
    mostrarFogosDeAgora(false)
    imagem.atualizar()
    // no celular o evento aparece no mapa: a folha desce para ele ter altura
    return abrirFolha(false)
  },
  aoMudarModo: (ativo) => {
    // a regra da imagem muda com o modo: em Passados ela só vale depois do início do evento
    queueMicrotask(() => aplicarRegraDaImagem(imagem.estado))
    if (!ativo) {
      mostrarFogosDeAgora(true)
      // a ficha inicial voltou à tela: a lista se ajusta à altura de novo
      queueMicrotask(desenharListaDeFogos)
    }
    el.legendaVisao.hidden = ativo || Boolean(origem)
    el.conviteDoMapa.hidden = ativo || Boolean(origem)
    el.legendaProjecao.hidden = ativo || !origem
    if (!ativo) {
      // na volta para a projeção, a ficha e o mapa refletem a origem escolhida antes
      if (origem) simularOrigem()
      return
    }
    rodada++ // uma simulação em andamento é descartada
    processando.terminar('projecao') // e o indicador dela sai do mapa na hora
    aceiro.esquecer()
    animacao.limpar()
    regua.esconder()
    marcador.remove()
    mapa.getSource('alcancados')?.setData({ type: 'FeatureCollection', features: [] })
  },
})

// as chamas diminuem nas horas em que o fogo é menos ativo (se o ciclo diário estiver calibrado)
const escalaDaHora = (clima) =>
  calibracao.ajustes.ciclo ? 0.5 + 0.5 * fatorDeAtividade(clima.horaLocal, calibracao.ajustes.ciclo) : 1

/** A ficha tem dois estados: a lista de fogos (o começo) ou um fogo aberto. */
function mostrarFicha(comFogo) {
  el.inicio.hidden = comFogo
  el.origem.hidden = !comFogo
  el.destaque.hidden = !comFogo
  el.avisoSeguranca.hidden = !comFogo
  el.fichaCorpo.hidden = !comFogo
  el.legendaVisao.hidden = comFogo
  el.legendaProjecao.hidden = !comFogo
  el.conviteDoMapa.hidden = comFogo
  el.inicioEstado.hidden = true
}

/** Sai do fogo aberto: a lista volta à ficha e o mapa volta a mostrar Roraima inteira. */
function voltarAoInicio() {
  if (!origem || passado.ativo) return
  origem = null
  rodada++ // uma simulação em andamento é descartada
  processando.terminar('projecao') // e o indicador dela sai do mapa na hora
  pontoDaOrigem = null
  itensComPonto = []
  aceiro.esquecer()
  animacao.limpar()
  regua.esconder()
  marcador.remove()
  mapa.getSource('alcancados')?.setData({ type: 'FeatureCollection', features: [] })
  mostrarFicha(false)
  el.ficha.scrollTop = 0
  listaInteira = false
  desenharListaDeFogos()
  imagem.atualizar()
  enquadrarRoraima(600)
}
el.voltar.addEventListener('click', voltarAoInicio)

// "Copiar aviso": o resumo do fogo aberto em texto, para mandar por mensagem. No celular abre o
// compartilhamento do aparelho; no computador vai para a área de transferência.
let voltaDoRotulo = null
function dizerNoBotao(texto) {
  el.copiarAviso.textContent = texto
  clearTimeout(voltaDoRotulo)
  voltaDoRotulo = setTimeout(() => (el.copiarAviso.textContent = 'Copiar aviso'), 2500)
}
el.copiarAviso.addEventListener('click', async () => {
  if (!dadosDoAviso) return
  const texto = textoDoAviso(dadosDoAviso)
  try {
    if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ text: texto })
    else {
      await navigator.clipboard.writeText(texto)
      dizerNoBotao('Copiado')
    }
  } catch (erro) {
    // quem fecha o compartilhamento do celular não precisa de aviso; o resto, sim
    if (erro?.name !== 'AbortError') dizerNoBotao('Não deu para copiar')
  }
})

// "WhatsApp" e "E-mail": o mesmo texto do "Copiar aviso", aberto no aplicativo da pessoa, que escolhe
// o destinatário e envia. Habilitados junto com o "Copiar aviso" (specs/08-enviar-e-localizacao.md).
// Menos texto na ficha do fogo: as explicações abrem no toque; os números e o aviso de segurança ficam à vista.
recolherExplicacoes(el.destaque, ':scope > p.destaque-pior', 'Entenda')
recolherExplicacoes($('resultado'), ':scope > p:not(.alerta)', 'Entenda estes números')

// Envio direto pelo serviço de envio, só quando ele está configurado (specs/10-envio-do-aviso.md).
const envioDireto = ligarEnvioDireto({
  depoisDe: $('origem-texto'),
  referencia: el.copiarAviso,
  aviso: () => (dadosDoAviso ? { texto: textoDoAviso(dadosDoAviso), lugar: dadosDoAviso.titulo } : null),
})

// "WhatsApp" e "E-mail": com o serviço de envio ligado, abrem o envio direto já no canal escolhido, e o
// Propaga manda o aviso (WhatsApp pela Evolution API, e-mail pelo Resend). Sem o serviço, abrem o
// aplicativo da própria pessoa com o texto pronto (specs/08-enviar-e-localizacao.md).
ligarEnvio({
  referencia: el.copiarAviso,
  botoes: { whatsapp: $('enviar-whatsapp'), email: $('enviar-email') },
  aviso: () => (dadosDoAviso ? { texto: textoDoAviso(dadosDoAviso), lugar: dadosDoAviso.titulo } : null),
  antes: (canal) => {
    if (!envioDireto) return false
    const seletor = envioDireto.querySelector('select[name="canal"]')
    seletor.value = canal
    seletor.dispatchEvent(new Event('change'))
    envioDireto.open = true
    el.ficha.scrollTop = 0 // o bloco fica no alto da ficha; rolar só a ficha, não a página
    envioDireto.querySelector('input[name="destino"]').focus({ preventScroll: true })
    return true
  },
})

// "Usar minha localização": um fogo começando onde a pessoa está, pelo caminho do clique no mapa.
// A posição só é pedida aqui, no toque, e não é guardada nem registrada (src/localizacao.js).
$('usar-localizacao').addEventListener('click', async (evento) => {
  if (passado.ativo) return
  const botao = evento.currentTarget
  botao.disabled = true
  avisarNoInicio('Pedindo a localização ao aparelho…')
  const resultado = await localizarEmRoraima({ dentro: dentroDoEstado })
  botao.disabled = false
  if (!resultado.ok) return avisarNoInicio(resultado.mensagem)
  if (origem || passado.ativo) return avisarNoInicio('') // a pessoa já abriu outro fogo enquanto esperava
  avisarNoInicio('')
  origem = { tipo: 'ponto', ponto: resultado.ponto }
  mostrarCamadas(false)
  aproximarDoPonto(resultado.ponto)
  simularOrigem()
})

// "Buscar um lugar ou endereço": procura primeiro nas localidades que a página já carregou; no Nominatim
// (OpenStreetMap), só se a lista não achar ou a pessoa pedir. O lugar escolhido vira a origem pelo mesmo
// caminho do "Usar minha localização". Nada roda enquanto a pessoa digita (specs/11-busca-de-lugar.md).
ligarBuscaDeLugar({
  formulario: $('busca-lugar'),
  campo: $('busca-lugar-texto'),
  estado: $('busca-lugar-estado'),
  lista: $('busca-lugar-lista'),
  credito: $('busca-lugar-credito'),
  botaoDoOsm: $('busca-lugar-osm'),
  localidades: () => territorio.localidades,
  dentro: () => dentroDoEstado,
  aoBuscar: () => avisarNoInicio(''),
  aoEscolher: (lugar) => {
    if (origem || passado.ativo) return false
    if (!meta) {
      avisarNoInicio('Os dados do mapa ainda estão carregando. Tente de novo em instantes.')
      return false
    }
    avisarNoInicio('')
    origem = { tipo: 'ponto', ponto: lugar.ponto }
    mostrarCamadas(false)
    aproximarDoPonto(lugar.ponto)
    simularOrigem()
  },
})

/** Leva o mapa até o ponto escolhido pela busca ou pela localização; a projeção, quando sai, enquadra de novo. */
function aproximarDoPonto(ponto) {
  const reduzido = matchMedia('(prefers-reduced-motion: reduce)').matches
  mapa.flyTo({ center: [ponto.lon, ponto.lat], zoom: Math.max(mapa.getZoom(), 11), duration: reduzido ? 0 : 900 })
}

/** Aviso curto na ficha inicial (clique fora de Roraima, dado que não carregou). */
function avisarNoInicio(texto) {
  el.inicioEstado.textContent = texto
  el.inicioEstado.hidden = !texto
}

// ---------- lista de fogos ----------

// A ficha inicial cabe inteira na altura da tela, sem barra de rolagem: a lista mostra só os fogos
// que cabem (de 2 a 8), e o resto fica atrás de "Ver mais". No celular a folha rola de qualquer modo.
const FOGOS_NA_LISTA = { maximo: 8, minimo: 2, noCelular: 5 }
let listaInteira = false
let listaDeFogos = null

/** Desenha a lista com tantos fogos quantos cabem na ficha sem rolar. */
function desenharListaDeFogos() {
  if (!listaDeFogos) return
  const desenhar = (maximo) => (el.listaDeFogos.innerHTML = htmlListaDeFogos(listaDeFogos, { agora: Date.now(), maximo }))
  if (listaInteira) return desenhar(listaDeFogos.length)
  if (matchMedia('(max-width: 760px)').matches) return desenhar(FOGOS_NA_LISTA.noCelular)
  // com a ficha inicial fora da tela (fogo aberto ou incêndios passados) não há o que medir: fica para a volta
  if (el.inicio.hidden || passado.ativo) return
  let quantos = FOGOS_NA_LISTA.maximo
  desenhar(quantos)
  while (quantos > FOGOS_NA_LISTA.minimo && el.ficha.scrollHeight > el.ficha.clientHeight + 1) desenhar(--quantos)
}

let quadroDaLista = null
addEventListener('resize', () => {
  cancelAnimationFrame(quadroDaLista)
  quadroDaLista = requestAnimationFrame(desenharListaDeFogos)
})
// a fonte da página muda a altura das linhas quando termina de carregar
document.fonts?.ready.then(desenharListaDeFogos)

/** Preenche a lista da ficha inicial com os eventos do painel e a localidade mais próxima de cada um. */
function atualizarListaDeFogos() {
  if (!painel) return
  const fogosDoPainel = painel.eventos.features.map((f) => ({
    id: f.properties.id_evento,
    ativo: f.properties.id_status_evento === STATUS.ATIVO,
    areaKm2: f.properties.area_total_evento,
    dias: f.properties.persistencia_dias,
    ultima: Date.parse(f.properties.dt_maxima),
    centro: centroDasGeometrias([f.geometry]),
  }))
  listaDeFogos = fogosParaLista(fogosDoPainel, territorio.localidades)
  desenharResumoEstadual(fogosDoPainel)
  desenharListaDeFogos()
}

/** O resumo de Roraima no topo da ficha inicial (src/ui/resumo_estadual.js); se falhar, a lista segue sem ele. */
function desenharResumoEstadual(fogosDoPainel) {
  if (!el.resumoEstadual) return
  try {
    const resumo = resumoEstadual({ fogos: fogosDoPainel, alertas: painel.alertas.features.length, ...territorio })
    const quando = horaLocal(painel.quando, painel.doCache ? DIA_E_HORA : SO_HORA)
    el.resumoEstadual.innerHTML = htmlResumoEstadual(resumo, { quando, doCache: painel.doCache, daReserva: painel.daReserva })
  } catch (erro) {
    console.error(erro)
    el.resumoEstadual.innerHTML = ''
  }
  el.resumoEstadual.hidden = el.resumoEstadual.innerHTML === ''
}

el.listaDeFogos.addEventListener('click', (evento) => {
  if (evento.target.closest('.mais-fogos')) {
    listaInteira = true
    desenharListaDeFogos()
    return
  }
  const botao = evento.target.closest('button[data-id]')
  const original = botao && painel?.eventos.features.find((f) => String(f.properties.id_evento) === botao.dataset.id)
  if (!original) return
  if (!meta) {
    avisarNoInicio('Os dados do mapa ainda estão carregando. Tente de novo em instantes.')
    return
  }
  origem = { tipo: 'evento', propriedades: original.properties, geometria: original.geometry }
  abrirFolha(false) // no celular, a folha desce para o mapa aparecer
  simularOrigem()
})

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
    el.destaque.innerHTML =
      '<p class="alerta">Não foi possível calcular agora: algum dado do mapa não carregou. Confira a conexão e tente de novo.</p>'
  } finally {
    // resultado, erro ou abandono: o indicador some, a não ser que outra simulação já tenha tomado a frente
    processando.terminar('projecao', minhaRodada)
  }
}

async function simularOrigemSemProtecao() {
  if (!origem || !meta) return
  const estaRodada = ++rodada
  aceiro.paraOrigem(origem) // o aceiro vale só para o fogo em que foi desenhado
  const { geometrias, jaQueimado = [], ponto, texto } = prepararOrigem()
  pontoDaOrigem = [ponto.lon, ponto.lat]
  imagem.atualizar()
  el.origemTexto.innerHTML = texto
  el.ficha.scrollTop = 0
  dadosDoAviso = null
  el.copiarAviso.disabled = true // até a projeção terminar
  mostrarFicha(true)
  el.destaque.innerHTML = '<p class="destaque-rotulo">Calculando até onde o fogo pode chegar…</p>'
  // no mapa, uma frase por passo: o clima, o terreno e os cenários
  processando.comecar('projecao', fraseDoClima({ previsao: el.modo.value !== 'manual', diasSemChuva: el.mata.value === 'auto' }), estaRodada)

  const climas = await obterClimas(ponto)
  if (estaRodada !== rodada) return // o usuário já pediu outra simulação
  processando.dizer('projecao', fraseDoTerreno(Boolean(metaRelevo)), estaRodada)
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
  const gradeSemAceiro = { nx: janela.n, ny: janela.n, celula: janela.celula, classes, ...(elevacao ? { elevacao } : {}) }
  // sem aceiro desenhado, `grade` é a própria grade de sempre
  const grade = aceiro.aplicar(gradeSemAceiro, janela, ignicao)
  processando.dizer('projecao', grade === gradeSemAceiro ? PASSOS.cenarios : PASSOS.comAceiro, estaRodada)
  const { provavel: chegada, piorCaso } = await simularCenarios(grade, climas, ignicao)
  if (estaRodada !== rodada) return
  if (grade !== gradeSemAceiro) {
    // com aceiro, a projeção sem ele roda também, para a ficha comparar as duas
    processando.dizer('projecao', PASSOS.semAceiro, estaRodada)
    const semAceiro = await simularCenarios(gradeSemAceiro, climas, ignicao)
    if (estaRodada !== rodada) return
    aceiro.comparar(semAceiro, { provavel: chegada, piorCaso }, grade)
  }
  const inicio = Date.now()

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
  // tudo o que os cenários adversos alcançam; a hora vem do cenário de referência quando ele também alcança
  // as duas horas de chegada de cada item (fogo típico e fogo livre), em ordem de chegada mais cedo
  const itens = fundirCenarios(
    noCaminhoDoFogo({ ...baseDaJanela, chegada }, territorio),
    noCaminhoDoFogo({ ...baseDaJanela, chegada: piorCaso }, territorio),
  )
  // pessoas na área: cenário de referência em 3, 6 e 12 h e os cenários adversos em 12 h
  const pessoas = populacao
    ? {
        provavel: pessoasNaArea({ ...baseDaJanela, chegada }, populacao, FAIXAS.map(({ horas }) => horas * 60)),
        piorCaso: pessoasNaArea({ ...baseDaJanela, chegada: piorCaso }, populacao, [HORIZONTE_MIN])[0],
      }
    : null
  itensComPonto = itens.filter((item) => item.ponto && !item.soNoPiorCaso)
  // só no desenvolvimento: a última simulação no console, para conferir casos reais
  if (import.meta.env.DEV) window.ultimaSimulacao = { chegada, piorCaso, janela, inicio, origem }
  acesos = -1

  mostrarResultado({
    chegada,
    celula: grade.celula,
    climas,
    classe: classeDaOrigem,
    impacto: { itens, vegetacao, pessoas },
    piorCasoHa: areaQueimadaHa(piorCaso, HORIZONTE_MIN, grade.celula) - areaQueimadaHa(piorCaso, 0, grade.celula),
    piorCasoMataPct: parteDeMata(piorCaso, classes),
    inicio,
  })
  animacao.mostrar({
    chegada,
    piorCaso,
    nx: grade.nx,
    ny: grade.ny,
    cantos: janela.cantos,
    climas,
    horizonte: HORIZONTE_MIN,
    escalaDaHora,
  })
  // começa a tocar depois que o mapa termina de se aproximar (ou logo, se ele não se mover)
  let comecou = false
  const comecar = () => {
    if (comecou || estaRodada !== rodada) return
    comecou = true
    regua.preparar(HORIZONTE_MIN, inicio)
  }
  mapa.once('moveend', comecar)
  setTimeout(comecar, 900)
  enquadrar(chegada, piorCaso, grade, janela.cantos)
}

/** Aproxima o mapa da área que algum cenário alcança até o horizonte. */
function enquadrar(chegada, piorCaso, { nx, ny }, cantos) {
  let c0 = nx
  let c1 = -1
  let l0 = ny
  let l1 = -1
  for (let i = 0; i < chegada.length; i++) {
    if (!(chegada[i] <= HORIZONTE_MIN) && !(piorCaso[i] <= HORIZONTE_MIN)) continue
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
    { padding: margensDoMapa(mapa, { top: 70, bottom: 70, left: 70, right: 70 }), maxZoom: 13, duration: 700 },
  )
}

const visibilidade = (caixa) => (caixa.checked ? 'visible' : 'none')

/** A camada sob a qual entra o contexto do mapa (territórios, estradas, população): abaixo da máscara que recorta o estado. */
const abaixoDaMascara = () => (mapa.getLayer('fora-do-estado') ? 'fora-do-estado' : mapa.getLayer('mancha') ? 'mancha' : 'roraima-contorno')

/** Mostra ou tira do mapa os fogos de agora (eventos, alertas, fogos pequenos e focos), respeitando as caixas das camadas. */
function mostrarFogosDeAgora(visivel) {
  const grupos = [
    [el.eventos, ['eventos-area', 'eventos-borda', 'frentes', 'eventos-pontos']],
    [el.alertas, ['alertas-area', 'alertas-borda']],
    [el.focos, ['focos']],
  ]
  for (const [caixa, camadas] of grupos) {
    for (const id of camadas) {
      if (mapa.getLayer(id)) mapa.setLayoutProperty(id, 'visibility', visivel ? visibilidade(caixa) : 'none')
    }
  }
  fogos.visivel(visivel && el.fogosPequenos.checked)
}

// ---------- camadas do mapa ----------

/** Eventos de fogo, frentes e alertas do Painel do Fogo do Censipam. */
async function carregarPainel() {
  processando.comecar('painel', PASSOS.painel)
  try {
    painel = await buscarPainel(CAIXA_RORAIMA, { reserva: RESERVA_DO_PAINEL })
    // só o que está dentro de Roraima: os eventos e os alertas pelo centro, e as frentes dos eventos que ficaram
    const eventosDoEstado = soDentroDoEstado(painel.eventos, dentroDoEstado)
    const ids = new Set(eventosDoEstado.features.map((f) => f.properties.id_evento))
    painel = {
      ...painel,
      eventos: eventosDoEstado,
      frentes: dentroDoEstado ? { ...painel.frentes, features: painel.frentes.features.filter((f) => ids.has(f.properties.id_evento)) } : painel.frentes,
      alertas: soDentroDoEstado(painel.alertas, dentroDoEstado),
    }
  } catch {
    el.eventosInfo.textContent = 'Dados ao vivo indisponíveis: o Painel do Fogo (Censipam) não respondeu.'
    el.listaDeFogos.innerHTML = '<li class="vazio">Os dados ao vivo estão indisponíveis: o Painel do Fogo (Censipam) não respondeu, e não há registros guardados para mostrar. Clique num ponto do mapa para simular um fogo ali.</li>'
    return
  } finally {
    processando.terminar('painel') // com os fogos ou com o aviso de falha, a busca acabou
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
      paint: { 'fill-color': ['case', ativo, COR.brasa, COR.chama], 'fill-opacity': ['case', ativo, 0.28, 0.18] },
    },
    {
      id: 'eventos-borda',
      type: 'line',
      source: 'eventos',
      paint: { 'line-color': ['case', ativo, COR.brasa, COR.chama], 'line-width': ['case', ativo, 1.8, 1] },
    },
    {
      // só as frentes das últimas 24 horas; quanto mais nova, mais escura
      id: 'frentes',
      type: 'fill',
      source: 'frentes',
      filter: ['>=', ['get', 'classe'], CLASSE_FRENTE_24H],
      paint: {
        'fill-color': ['match', ['get', 'classe'], 3, COR.brasa, 2, COR.chama, '#f2b84b'],
        'fill-opacity': 0.9,
      },
    },
  ]
  for (const camada of camadasDeEventos) {
    mapa.addLayer({ ...camada, layout: { visibility: visibilidade(el.eventos) } })
  }
  // de longe, o polígono do evento some: um marcador no centro de cada um
  mapa.addSource('eventos-pontos', {
    type: 'geojson',
    data: {
      type: 'FeatureCollection',
      features: painel.eventos.features.map((f) => {
        const { lon, lat } = centroDasGeometrias([f.geometry])
        return { type: 'Feature', geometry: { type: 'Point', coordinates: [lon, lat] }, properties: f.properties }
      }),
    },
  })
  mapa.addLayer({
    id: 'eventos-pontos',
    type: 'circle',
    source: 'eventos-pontos',
    maxzoom: 10,
    layout: { visibility: visibilidade(el.eventos), 'circle-sort-key': ['case', ativo, 1, 0] },
    paint: {
      'circle-radius': ['interpolate', ['linear'], ['zoom'], 5, ['case', ativo, 5, 3.5], 9, ['case', ativo, 8, 5]],
      'circle-color': ['case', ativo, COR.brasa, COR.chama],
      'circle-stroke-color': '#ffffff',
      'circle-stroke-width': 1.5,
    },
  })
  mapa.addLayer({
    id: 'alertas-area',
    type: 'fill',
    source: 'alertas',
    layout: { visibility: visibilidade(el.alertas) },
    paint: { 'fill-color': COR.terraIndigena, 'fill-opacity': 0.12 },
  })
  mapa.addLayer({
    id: 'alertas-borda',
    type: 'line',
    source: 'alertas',
    layout: { visibility: visibilidade(el.alertas) },
    paint: { 'line-color': COR.terraIndigena, 'line-width': 1.6, 'line-dasharray': [2, 1.5] },
  })

  atualizarListaDeFogos()
  const eventos = painel.eventos.features
  const ativos = eventos.filter((f) => f.properties.id_status_evento === STATUS.ATIVO).length
  const quando = horaLocal(painel.quando, painel.doCache ? DIA_E_HORA : SO_HORA)
  const alertas = painel.alertas.features.length
  situacaoBase = painel.doCache
    ? `Dados ao vivo indisponíveis. Registros de ${quando}, do Painel do Fogo (Censipam)`
    : `${ativos} ${ativos === 1 ? 'ativo' : 'ativos'} · ${eventos.length - ativos} em observação${alertas > 0 ? ` · ${pluralizar(alertas, 'alerta', 'alertas')}` : ''}`
  definirSituacao(situacaoBase, `${ativos} eventos de fogo ativos, ${eventos.length - ativos} em observação e ${pluralizar(alertas, 'alerta', 'alertas')} de possível novo evento (Painel do Fogo, Censipam, às ${quando})`)
}

const fogos = criarCamadaDeFogos({ mapa })

// Imagem de satélite recente (Sentinel-2, Censipam): opcional, desligada por padrão, sem nenhuma
// requisição enquanto desligada. Em Incêndios passados só aparece quando é posterior ao início do evento.
let pontoDaOrigem = null
function aplicarRegraDaImagem(estado) {
  const evento = passado.evento
  const { visivel, texto, aviso } = regraDaImagem(estado, { passado: passado.ativo, evento })
  el.imagemInfo.textContent = texto
  el.avisoDoMapa.textContent = aviso
  el.avisoDoMapa.hidden = !aviso
  if (mapa.getLayer('imagem-satelite')) mapa.setLayoutProperty('imagem-satelite', 'visibility', visivel ? 'visible' : 'none')
}
const imagem = criarImagemDeSatelite({
  mapa,
  antesDe: () => (mapa.getLayer('eventos-area') ? 'eventos-area' : undefined),
  lugar: () => (passado.ativo && passado.evento ? passado.evento.centro : pontoDaOrigem),
  aoMudar: aplicarRegraDaImagem,
})
el.imagemSatelite.addEventListener('change', () => (el.imagemSatelite.checked ? imagem.ligar() : imagem.desligar()))
el.imagemComposicao.addEventListener('change', () => imagem.trocar(el.imagemComposicao.value))

/** Fogos pequenos e urbanos: as detecções dos satélites que não viraram evento no Painel do Fogo. */
async function carregarFogosPequenos() {
  el.fogosInfo.textContent = 'Carregando os fogos pequenos…'
  try {
    const resumo = await fogos.carregar({
      eventos: painel?.eventos ?? null,
      celulasUrbanas: celulasUrbanasDe({ celulas: populacao ?? [] }),
      visivel: el.fogosPequenos.checked,
      comSozinhos: el.fogosSozinhos.checked,
      dentro: dentroDoEstado,
    })
    el.fogosInfo.textContent = textoDaCamada(resumo)
    if (painel && !painel.doCache) definirSituacao(`${situacaoBase} · ${resumo.total} fogos pequenos`, el.eventosInfo.title)
  } catch (erro) {
    console.warn(erro)
    el.fogosInfo.textContent = 'Não foi possível carregar os fogos pequenos agora.'
  }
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
        'circle-color': COR.tinta,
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
  const noEvento = feicaoSob(evento.point, ['frentes', 'eventos-area']) ?? feicaoSob(evento.point, ['eventos-pontos'], 8)
  if (noEvento) {
    // a feição do mapa pode vir recortada: usa a original, pelo identificador
    const id = noEvento.properties.id_evento
    const original = painel.eventos.features.find((f) => f.properties.id_evento === id)
    if (original) return { tipo: 'evento', propriedades: original.properties, geometria: original.geometry }
  }
  const noAlerta = feicaoSob(evento.point, ['alertas-area'])
  if (noAlerta) return { tipo: 'alerta', propriedades: noAlerta.properties, geometria: noAlerta.geometry }

  const noFogo = feicaoSob(evento.point, [fogos.camada], 8)
  if (noFogo) {
    const fogo = fogos.porId(noFogo.properties.id)
    if (fogo) return { tipo: 'fogo-pequeno', fogo }
  }

  const noFoco = feicaoSob(evento.point, ['focos'], 8)
  if (noFoco) {
    const [lon, lat] = noFoco.geometry.coordinates
    return { tipo: 'foco', propriedades: noFoco.properties, ponto: { lon, lat } }
  }
  const { lng, lat } = evento.lngLat
  if (!(dentroDoEstado ? dentroDoEstado(lng, lat) : dentroDaCaixa(lng, lat))) return null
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
        const geo = await (await buscarComLimite(`${BASE_TERRITORIO}${nome}.geojson`)).json()
        territorio[chave] = geo.features
        mapa.addSource(`territorio-${nome}`, { type: 'geojson', data: geo })
      } catch {
        // sem a camada, o painel de impacto segue com as demais
      }
    }),
  )
  atualizarListaDeFogos() // agora com a localidade mais próxima de cada fogo
  const visivel = visibilidade(el.territorios)
  const antesDe = abaixoDaMascara()
  if (mapa.getSource('territorio-terras_indigenas')) {
    mapa.addLayer(
      {
        id: 'territorio-ti',
        type: 'line',
        source: 'territorio-terras_indigenas',
        layout: { visibility: visivel },
        paint: { 'line-color': COR.terraIndigena, 'line-width': 1.2, 'line-dasharray': [3, 2] },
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
        paint: { 'line-color': COR.conservacao, 'line-width': 1.2, 'line-dasharray': [1, 1.5] },
      },
      antesDe,
    )
  }
  // rodovias e vicinais (SIGGARR) por cima do uso do solo: traço escuro sobre fundo claro, para aparecer
  // tanto no verde da mata quanto no amarelo do lavrado; as vicinais só entram quando o mapa se aproxima
  if (mapa.getSource('territorio-rodovias')) {
    const principal = ['in', ['get', 'tipo'], ['literal', ['Rodovia federal', 'Rodovia estadual']]]
    const largura = (fator) => ['interpolate', ['linear'], ['zoom'], 6, ['*', fator, ['case', principal, 1.2, 0.5]], 12, ['*', fator, ['case', principal, 3, 1.8]]]
    const estilo = { visibility: visivel, 'line-cap': 'round', 'line-join': 'round' }
    const sohPrincipaisDeLonge = ['any', principal, ['>=', ['zoom'], 7.5]]
    mapa.addLayer(
      { id: 'territorio-rodovias-fundo', type: 'line', source: 'territorio-rodovias', filter: sohPrincipaisDeLonge, layout: estilo, paint: { 'line-color': '#ffffff', 'line-opacity': 0.85, 'line-width': largura(2.2) } },
      antesDe,
    )
    mapa.addLayer(
      { id: 'territorio-rodovias', type: 'line', source: 'territorio-rodovias', filter: sohPrincipaisDeLonge, layout: estilo, paint: { 'line-color': '#3a3f42', 'line-width': largura(1) } },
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
      paint: { 'circle-radius': 3, 'circle-color': COR.tinta, 'circle-stroke-color': '#ffffff', 'circle-stroke-width': 1 },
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
        const geo = await (await buscarComLimite(`${BASE_INFRAESTRUTURA}${nome}.geojson`)).json()
        for (const f of geo.features) f.properties.grupo = grupo
        territorio[chave] = geo.features
        mapa.addSource(`infra-${nome}`, { type: 'geojson', data: geo })
      } catch {
        // sem a camada, o painel de impacto segue com as demais
      }
    }),
    (async () => {
      try {
        const { celulas } = await (await buscarComLimite(`${BASE_INFRAESTRUTURA}populacao.json`)).json()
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
  const antesDe = abaixoDaMascara()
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
          'heatmap-color': ['interpolate', ['linear'], ['heatmap-density'], 0, 'rgba(63, 91, 168, 0)', 0.3, '#9fb2e0', 1, COR.pessoas],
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
        paint: { 'line-color': COR.energia, 'line-width': 1.6 },
      },
      antesDe,
    )
  }
  // escola: ponto cheio; unidade de saúde: anel
  const estilos = {
    escolas: { 'circle-radius': 3.5, 'circle-color': COR.pessoas, 'circle-stroke-color': '#ffffff', 'circle-stroke-width': 1 },
    saude: { 'circle-radius': 3.5, 'circle-color': '#ffffff', 'circle-stroke-color': COR.pessoas, 'circle-stroke-width': 2 },
  }
  for (const [nome, paint] of Object.entries(estilos)) {
    if (!mapa.getSource(`infra-${nome}`)) continue
    mapa.addLayer({ id: `infra-${nome}`, type: 'circle', source: `infra-${nome}`, minzoom: 8, layout: { visibility: visivel }, paint })
  }
}

/**
 * O Positron desenha água e estradas em cinza claro, que some sobre o uso do
 * solo: rios e igarapés passam a azul e as estradas ganham contraste.
 */
function realcarMapaBase() {
  const pintar = (id, propriedade, valor) => {
    if (mapa.getLayer(id)) mapa.setPaintProperty(id, propriedade, valor)
  }
  pintar('water', 'fill-color', '#8fb8d8')
  pintar('waterway', 'line-color', '#4f8fc0')
  pintar('waterway', 'line-width', ['interpolate', ['linear'], ['zoom'], 6, 0.6, 10, 1.4, 14, 3])
  for (const id of ['highway_minor', 'highway_path']) pintar(id, 'line-color', '#7a7a7a')
  for (const id of ['highway_major_casing', 'highway_motorway_casing', 'tunnel_motorway_casing']) pintar(id, 'line-color', '#5a5a5a')
  for (const id of ['highway_major_subtle', 'highway_motorway_subtle']) pintar(id, 'line-color', 'rgba(70, 70, 70, 0.85)')
}

// 'style.load' chega antes de 'load', que espera todos os blocos do mapa-base
mapa.once('style.load', async () => {
  // o contorno do estado vem primeiro: ele recorta tudo o que o mapa mostra
  const endereco = `${import.meta.env.BASE_URL}dados/roraima.geojson`
  const limite = await buscarComLimite(endereco)
    .then((r) => (r.ok ? r.json() : null))
    .catch(() => null)
  dentroDoEstado = criarDentroDoEstado(limite)
  if (limite) {
    const pontos = limite.features.flatMap((f) => f.geometry.coordinates.flat(f.geometry.type === 'MultiPolygon' ? 2 : 1))
    const lons = pontos.map(([lon]) => lon)
    const lats = pontos.map(([, lat]) => lat)
    limitesDoEstado = [Math.min(...lons), Math.min(...lats), Math.max(...lons), Math.max(...lats)]
    if (!origem && !passado.ativo) enquadrarRoraima()
  }
  mapa.addSource('roraima', { type: 'geojson', data: limite ?? endereco, attribution: 'Limite estadual: IBGE' })
  mapa.addLayer({
    id: 'roraima-contorno',
    type: 'line',
    source: 'roraima',
    paint: { 'line-color': COR.tinta, 'line-width': 1.6, 'line-opacity': 0.8 },
  })
  // Tudo o que fica fora de Roraima é coberto pela cor do papel: o uso do solo, o relevo, as estradas e o
  // mapa-base só aparecem dentro do estado. A máscara fica abaixo do contorno e do fogo simulado.
  const mascara = mascaraForaDoEstado(limite)
  if (mascara) {
    mapa.addSource('fora-do-estado', { type: 'geojson', data: mascara })
    mapa.addLayer({ id: 'fora-do-estado', type: 'fill', source: 'fora-do-estado', paint: { 'fill-color': '#eef1ef', 'fill-antialias': false } }, 'roraima-contorno')
  }
  // o que o fogo já alcançou durante a reprodução: um anel de brasa
  mapa.addSource('alcancados', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } })
  mapa.addLayer({
    id: 'alcancados',
    type: 'circle',
    source: 'alcancados',
    paint: {
      'circle-radius': 9,
      'circle-color': 'rgba(179, 38, 30, 0.15)',
      'circle-stroke-color': COR.brasa,
      'circle-stroke-width': 2.5,
    },
  })

  // os créditos do mapa começam recolhidos (a lista completa está em "Como funciona")
  document.querySelector('.maplibregl-ctrl-attrib')?.classList.remove('maplibregl-compact-show')

  const painelPronto = carregarPainel()
  carregarTerritorio()
  const infraPronta = carregarInfraestrutura()
  // os fogos pequenos precisam dos eventos (para tirar os que já são evento) e da população (para marcar os urbanos)
  Promise.allSettled([painelPronto, infraPronta]).then(carregarFogosPequenos)
  buscarComLimite(`${BASE_RELEVO}meta.json`)
    .then((r) => (r.ok ? r.json() : null))
    .then((m) => (metaRelevo = m))
    .catch(() => {})

  try {
    meta = await (await buscarComLimite(`${BASE_COMBUSTIVEL}meta.json`)).json()
  } catch {
    avisarNoInicio('Não foi possível carregar os dados de uso do solo. Recarregue a página.')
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
  // o uso do solo fica logo acima do fundo do mapa-base: rios, igarapés,
  // estradas e nomes do mapa-base continuam visíveis por cima dele
  const porCima = ['water', 'territorio-ti', 'territorio-uc', 'populacao', 'infra-linhas', 'mancha', 'roraima-contorno']
  mapa.addLayer(
    { id: 'uso-do-solo', type: 'raster', source: 'uso-do-solo', paint: { 'raster-opacity': 0.5 } },
    porCima.find((id) => mapa.getLayer(id)),
  )
  // Relevo sombreado, para as serras aparecerem: o MapLibre calcula a sombra a partir de um modelo de
  // elevação aberto (Terrain Tiles, no AWS Open Data). Fica logo acima do uso do solo e abaixo de todo o resto;
  // se o serviço não responder, o mapa segue sem a sombra.
  mapa.addSource('relevo-sombreado', {
    type: 'raster-dem',
    tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'],
    encoding: 'terrarium',
    tileSize: 256,
    maxzoom: 12,
    attribution: 'Relevo sombreado: Mapzen Terrain Tiles; dados SRTM e GMTED2010, cortesia do U.S. Geological Survey, e ETOPO1, NOAA',
  })
  mapa.addLayer(
    {
      id: 'relevo-sombreado',
      type: 'hillshade',
      source: 'relevo-sombreado',
      layout: { visibility: visibilidade(el.relevoSombreado) },
      paint: {
        'hillshade-exaggeration': 0.55,
        'hillshade-shadow-color': '#1f2a2e',
        'hillshade-highlight-color': '#ffffff',
        'hillshade-accent-color': '#3a3f42',
      },
    },
    porCima.find((id) => mapa.getLayer(id)),
  )
  realcarMapaBase()

  mapa.on('click', (evento) => {
    if (passado.ativo) {
      // no modo dos incêndios passados, clicar num evento do mapa abre a reconstituição dele
      const noEvento = feicaoSob(evento.point, ['frentes', 'eventos-area']) ?? feicaoSob(evento.point, ['eventos-pontos'], 8)
      if (noEvento) passado.carregar(String(noEvento.properties.id_evento))
      return
    }
    // desenhando um aceiro, o clique marca um ponto da linha e não simula
    if (aceiro.desenhando) return aceiro.ponto(evento.lngLat)
    const escolhida = escolherOrigem(evento)
    if (!escolhida) {
      if (!origem) avisarNoInicio('Escolha um ponto dentro de Roraima.')
      return
    }
    origem = escolhida
    mostrarCamadas(false)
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
ligarChave(el.eventos, ['eventos-area', 'eventos-borda', 'frentes', 'eventos-pontos'])
ligarChave(el.alertas, ['alertas-area', 'alertas-borda'])
ligarChave(el.usoDoSolo, ['uso-do-solo'])
ligarChave(el.relevoSombreado, ['relevo-sombreado'])
ligarChave(el.territorios, ['territorio-ti', 'territorio-uc', 'territorio-localidades', 'territorio-rodovias-fundo', 'territorio-rodovias'])
ligarChave(el.infraestrutura, ['infra-linhas', 'infra-escolas', 'infra-saude'])
ligarChave(el.populacao, ['populacao'])
ligarChave(el.focos, ['focos'])
// Risco de Fogo do INPE (src/ui/risco_fogo.js): opcional, desligada, só baixa quando ligada; por baixo da máscara de fora do estado e dos fogos
criarCamadaDoRisco({
  mapa,
  caixa: $('risco-fogo'),
  nota: $('risco-fogo-info'),
  legenda: $('risco-fogo-legenda'),
  base: `${import.meta.env.BASE_URL}dados/risco_fogo/`,
  antesDe: () => ['fora-do-estado', 'eventos-area', 'mancha', 'roraima-contorno'].find((id) => mapa.getLayer(id)),
})
el.fogosPequenos.addEventListener('change', () => fogos.visivel(el.fogosPequenos.checked))
el.fogosSozinhos.addEventListener('change', () => fogos.filtrar(el.fogosSozinhos.checked))
el.focos.addEventListener('change', () => {
  if (el.focos.checked) carregarFocos()
})
