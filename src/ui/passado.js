// O modo "Incêndios passados": escolher um evento do Painel do Fogo pelo ID e
// ver o fogo andar de novo, passagem de satélite a passagem, dentro da área
// que ele realmente tomou, com o vento e a umidade da época. Só desenha e
// liga as partes; as contas estão em src/reconstituicao/.

import { buscarCatalogo, eventoPorId, eventosNaData, exemplosDoCatalogo } from '../reconstituicao/catalogo.js'
import { climasAPartirDe } from '../reconstituicao/clima_passado.js'
import { prepararReconstituicao } from '../reconstituicao/executar.js'
import { buscarCicatriz, buscarImagens, buscarPacote, buscarVitrine, ordenarVitrine } from '../reconstituicao/vitrine.js'
import { criarAnimacao } from './animacao.js'
import { faixaPorDuracao } from './chamas.js'
import {
  htmlAgora,
  htmlAgregada,
  htmlFonte,
  htmlListaDeEventos,
  htmlMedidas,
  intervaloMedianoEmHoras,
  htmlTitulo,
  marcasDoEvento,
  rotuloDoDia,
  rotuloDoInstante,
} from './ficha_passado.js'
import { margensDoMapa } from './enquadro.js'
import { mensagemDeErro } from './erros.js'
import { PASSOS, indicadorDoMapa } from './processando.js'
import { criarRegua, duracaoPeloRitmo } from './regua.js'

const ID_DA_ANIMACAO = 'mancha-passada'
const ID_DA_IMAGEM = 'passado-imagem'
const CAMADAS = ['passado-cicatriz-fundo', 'passado-cicatriz-borda', 'passado-perimetros', 'passado-atual']
// com a imagem de satélite por baixo, o fogo simulado fica translúcido para a área queimada aparecer
const OPACIDADE_SOBRE_A_IMAGEM = 0.55
const COR_DO_PERIMETRO = '#1f2a2e'
const COR_DO_ATUAL = '#b3261e'
// A reprodução anda devagar: cada dia de fogo leva 6 s de tela (com um mínimo de 14 s para o incêndio
// curto), para dar tempo de ver cada passagem. Antes eram 14 s para o evento inteiro, e num incêndio de
// três semanas o primeiro dia, o mais ativo, passava em meio segundo. Quem quiser, acelera no botão.
const RITMO_DA_REPRODUCAO = { msPorDia: 6000, minimoMs: 14000 }
const VELOCIDADES = [1, 2, 4, 8]

/** Caixa [oeste, sul, leste, norte] das geometrias das observações. */
function caixaDasObservacoes(observacoes) {
  let o = Infinity
  let s = Infinity
  let l = -Infinity
  let n = -Infinity
  const percorrer = (c) => {
    if (typeof c[0] === 'number') {
      o = Math.min(o, c[0])
      l = Math.max(l, c[0])
      s = Math.min(s, c[1])
      n = Math.max(n, c[1])
    } else c.forEach(percorrer)
  }
  for (const obs of observacoes) if (obs.geometria) percorrer(obs.geometria.coordinates)
  return [o, s, l, n]
}

/**
 * @param {object} p
 * @param {import('maplibre-gl').Map} p.mapa
 * @param {() => string|undefined} p.antesDe camada sob a qual entra a mancha
 * @param {() => {meta: object|null, metaRelevo: object|null}} p.dadosDoMapa grades de combustível e de altitude
 * @param {{combustivel: string, relevo: string}} p.bases
 * @param {object} p.ajustes os de `src/motor/calibracao.json`
 * @param {(ativo: boolean) => void} p.aoMudarModo para a projeção sair de cena
 * @param {() => void} [p.aoVoltar] chamado quando a pessoa sai do evento aberto e volta à busca
 * @param {(ponto: {lon: number, lat: number}) => string} [p.lugarDe] a localidade mais próxima de um ponto, em palavras ('' se não souber)
 * @param {() => void} [p.aoEsconderEvento] chamado quando o evento sai da tela (os fogos de agora voltam ao mapa)
 * @param {() => boolean|void} [p.aoMostrarEvento] chamado quando um evento passa a ser mostrado (a imagem de satélite reavalia a data);
 *   devolve `true` se mudou o tamanho do mapa (a folha do celular se recolheu), e o enquadramento espera a mudança terminar
 * @returns {{ativo: boolean, abrir: () => void, fechar: () => void, carregar: (id: string) => Promise<void>}}
 */
/** A folha do celular leva 250 ms para descer (estilo.css); o mapa só tem o tamanho final depois disso. */
const ESPERA_DA_FOLHA_MS = 300

export function criarModoPassado({ mapa, antesDe, dadosDoMapa, bases, ajustes, aoMudarModo, aoMostrarEvento, aoEsconderEvento, aoVoltar, lugarDe, som = null }) {
  const $ = (id) => document.getElementById(id)
  const el = {
    botaoProjecao: $('modo-projecao'),
    botaoPassado: $('modo-passado'),
    painel: $('passado'),
    busca: $('passado-busca'),
    campo: $('passado-id'),
    buscaData: $('passado-data-form'),
    data: $('passado-data'),
    lista: $('passado-lista'),
    exemplos: $('passado-exemplos'),
    destaques: $('passado-destaques'),
    destaquesArea: $('passado-destaques-area'),
    exemplosArea: $('passado-exemplos-area'),
    estado: $('passado-estado'),
    resultado: $('passado-resultado'),
    voltar: $('passado-voltar'),
    imagemArea: $('passado-imagem-area'),
    imagem: $('passado-imagem'),
    imagemRotulo: $('passado-imagem-rotulo'),
    titulo: $('passado-titulo'),
    agora: $('passado-agora'),
    medidas: $('passado-medidas'),
    fonte: $('passado-fonte'),
    buscaArea: $('passado-busca-area'),
    regua: $('regua-passado'),
    legenda: $('passado-legenda'),
    legendaCicatriz: $('passado-legenda-cicatriz'),
  }

  const worker = new Worker(new URL('../reconstituicao/reconstituicao.worker.js', import.meta.url), { type: 'module' })
  // o indicador no centro do mapa, o mesmo da projeção (src/ui/processando.js)
  const processando = indicadorDoMapa(mapa)
  let pedidoDoCalculo = 0
  let rodada = 0
  let ativo = false
  let ultimo = null // o que está na tela: { dados, inicio, climas, instantes, leituras, semRelevo }

  /**
   * Roda o cálculo no processo separado, que responde em duas etapas: a corrida
   * contínua (`aoContinua`, a animação) e depois as medidas.
   */
  const calcular = (entrada, { aoContinua } = {}) =>
    new Promise((ok, falha) => {
      const meu = ++pedidoDoCalculo
      let parcial = null
      const ouvir = ({ data }) => {
        if (data.pedido !== meu) return
        if (data.erro) {
          worker.removeEventListener('message', ouvir)
          falha(new Error(data.erro))
        } else if (data.etapa === 'continua') {
          parcial = data.resultado
          aoContinua?.(parcial)
        } else {
          worker.removeEventListener('message', ouvir)
          if (import.meta.env.DEV) console.info(`Medidas calculadas em ${Math.round(data.milissegundos)} ms`)
          ok({ ...parcial, leituras: data.leituras })
        }
      }
      worker.addEventListener('message', ouvir)
      worker.postMessage({ pedido: meu, entrada })
    })

  const animacao = criarAnimacao(mapa, antesDe, { id: ID_DA_ANIMACAO })
  const regua = criarRegua(
    el.regua,
    (t, opcoes) => {
      animacao.irPara(t, opcoes)
      mostrarInstante(t)
    },
    {
      id: 'instante-passado',
      nome: 'o incêndio',
      marcas: (horizonte) => marcasDoEvento(horizonte, ultimo?.inicio ?? 0, matchMedia('(max-width: 760px)').matches ? 4 : 8),
      rotulo: (t) => rotuloDoInstante(ultimo?.inicio ?? 0, t),
      rotuloDaMarca: (minutos, inicio) => rotuloDoDia(inicio, minutos),
      horaDaMarca: () => '',
      duracaoMs: (horizonte) => duracaoPeloRitmo(horizonte, RITMO_DA_REPRODUCAO),
      velocidades: VELOCIDADES,
      som,
    },
  )

  const dizer = (texto) => (el.estado.textContent = texto)

  // os eventos de vitrine, com cicatriz de imagem (public/dados/reconstituicao/vitrine.json)
  const BASE = import.meta.env.BASE_URL
  let vitrine = null
  const obterVitrine = () => {
    vitrine ??= buscarVitrine(BASE).catch((erro) => {
      vitrine = null
      throw erro
    })
    return vitrine
  }
  /** A cicatriz do evento, se ele é da vitrine; sem ela (ou sem rede), a área de influência. */
  const cicatrizDoEvento = async (id) => {
    try {
      const { ids } = await obterVitrine()
      return ids.has(Number(id)) ? await buscarCicatriz(BASE, id) : null
    } catch {
      return null
    }
  }

  /** Os dados guardados do evento, se ele é da vitrine; sem eles (ou sem o arquivo), a rede. */
  const pacoteDoEvento = async (id) => {
    try {
      const { ids } = await obterVitrine()
      return ids.has(Number(id)) ? await buscarPacote(BASE, id) : null
    } catch {
      return null
    }
  }

  // o catálogo (todos os eventos reconstituíveis) só é baixado na primeira busca por data
  let catalogo = null
  const obterCatalogo = () => {
    catalogo ??= buscarCatalogo(`${import.meta.env.BASE_URL}dados/reconstituicao/catalogo.json`).catch((erro) => {
      catalogo = null
      throw erro
    })
    return catalogo
  }
  /** Área e passagens do evento no catálogo (baixa o catálogo se preciso); sem ele, o evento é desconhecido. */
  const medidasDoEvento = async (id) => {
    try {
      const e = eventoPorId(await obterCatalogo(), id)
      return e ? { areaHa: e.areaHa, passagens: e.observacoes } : {}
    } catch {
      return {}
    }
  }
  el.data.max = new Date(Date.now() - 4 * 3600000).toISOString().slice(0, 10) // hoje em Boa Vista
  const visibilidade = (visivel) => (visivel ? 'visible' : 'none')

  function garantirCamadas() {
    if (mapa.getSource('passado-perimetros')) return
    mapa.addSource('passado-perimetros', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } })
    mapa.addSource('passado-cicatriz', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } })
    // a cicatriz em branco tracejado sobre fundo escuro: aparece em cima do fogo simulado e da imagem
    mapa.addLayer({
      id: 'passado-cicatriz-fundo',
      type: 'line',
      source: 'passado-cicatriz',
      paint: { 'line-color': COR_DO_PERIMETRO, 'line-width': 4 },
    })
    mapa.addLayer({
      id: 'passado-cicatriz-borda',
      type: 'line',
      source: 'passado-cicatriz',
      paint: { 'line-color': '#ffffff', 'line-width': 2, 'line-dasharray': [2.5, 1.5] },
    })
    mapa.addLayer({
      id: 'passado-perimetros',
      type: 'line',
      source: 'passado-perimetros',
      paint: { 'line-color': COR_DO_PERIMETRO, 'line-width': 1.2, 'line-opacity': 0.6 },
    })
    mapa.addLayer({
      id: 'passado-atual',
      type: 'line',
      source: 'passado-perimetros',
      paint: { 'line-color': COR_DO_ATUAL, 'line-width': 2.6 },
    })
  }

  // a imagem de satélite de depois do fogo, só nos eventos da vitrine (public/dados/reconstituicao/imagens/)
  let imagens = null
  const obterImagens = () => (imagens ??= buscarImagens(BASE).catch(() => new Map()))
  let imagemAtual = null

  /** Liga ou desliga a imagem conforme o evento na tela e a caixa da ficha, e ajusta a opacidade do fogo simulado. */
  function aplicarImagem() {
    const visivel = ativo && Boolean(ultimo) && Boolean(imagemAtual) && el.imagem.checked
    if (mapa.getLayer(ID_DA_IMAGEM)) mapa.setLayoutProperty(ID_DA_IMAGEM, 'visibility', visibilidade(visivel))
    if (mapa.getLayer(ID_DA_ANIMACAO)) mapa.setPaintProperty(ID_DA_ANIMACAO, 'raster-opacity', visivel ? OPACIDADE_SOBRE_A_IMAGEM : 1)
  }

  /** Põe no mapa, por baixo do fogo simulado, a imagem de depois do fogo do evento (se ele tiver uma). */
  async function mostrarImagemDoEvento(id) {
    const imagem = (await obterImagens()).get(Number(id)) ?? null
    if (!ultimo || ultimo.dados.id !== id) return // a pessoa já abriu outro evento
    imagemAtual = imagem
    el.imagemArea.hidden = !imagem
    if (imagem) {
      el.imagemRotulo.textContent = `Imagem de satélite depois do fogo (Sentinel-2, ${imagem.data.split('-').reverse().join('/')})`
      if (mapa.getSource(ID_DA_IMAGEM)) mapa.getSource(ID_DA_IMAGEM).updateImage({ url: imagem.url, coordinates: imagem.cantos })
      else {
        mapa.addSource(ID_DA_IMAGEM, { type: 'image', url: imagem.url, coordinates: imagem.cantos })
        mapa.addLayer(
          { id: ID_DA_IMAGEM, type: 'raster', source: ID_DA_IMAGEM, paint: { 'raster-fade-duration': 0 } },
          mapa.getLayer(ID_DA_ANIMACAO) ? ID_DA_ANIMACAO : antesDe(),
        )
      }
    }
    aplicarImagem()
  }
  el.imagem.addEventListener('change', aplicarImagem)

  /** O perímetro de cada observação aparece na hora dela; o último visto fica em destaque. */
  function mostrarInstante(t) {
    if (!ultimo || !mapa.getLayer('passado-perimetros')) return
    mapa.setFilter('passado-perimetros', ['<=', ['get', 't'], t])
    let k = -1
    ultimo.instantes.forEach((instante, i) => {
      if (instante <= t) k = i
    })
    mapa.setFilter('passado-atual', ['==', ['get', 'k'], k])
    const hora = Math.min(ultimo.climas.length - 1, Math.floor(t / 60))
    el.agora.textContent = htmlAgora(ultimo.climas[hora])
  }

  // a amostra sorteada de eventos (medida_agregada.json) dá o contexto das medidas de um evento só
  let agregada = null
  fetch(`${import.meta.env.BASE_URL}dados/reconstituicao/medida_agregada.json`)
    .then((r) => (r.ok ? r.json() : null))
    .then((j) => (agregada = j))
    .catch(() => {})

  /** As medidas, quando chegam (a parte pesada do cálculo). */
  function mostrarMedidas(id, leituras, semRelevo) {
    if (!ultimo || ultimo.dados.id !== id) return
    ultimo.leituras = leituras
    ultimo.semRelevo = semRelevo
    el.medidas.innerHTML =
      htmlMedidas(leituras, { intervaloH: intervaloMedianoEmHoras(ultimo.dados.observacoes.map((o) => o.tempo)) }) +
      htmlAgregada(agregada) +
      (semRelevo ? '<p class="alerta">Sem dados de relevo nesta área: o terreno foi tratado como plano.</p>' : '')
  }

  /**
   * A animação e o resultado do evento, assim que a corrida contínua termina.
   * As medidas ainda estão sendo calculadas e chegam em `mostrarMedidas`.
   */
  function mostrarEvento(r) {
    const { resultado, observacoes, janela } = r
    const inicio = resultado.continua.inicio
    const horizonte = resultado.continua.horizonteMin
    const instantes = observacoes.map((o) => (o.tempo - inicio) / 60000)
    const mesmo = ultimo?.dados.id === r.id
    ultimo = {
      dados: r,
      inicio,
      climas: climasAPartirDe(r.climas, inicio),
      instantes,
      leituras: mesmo ? ultimo.leituras : null,
      semRelevo: mesmo ? ultimo.semRelevo : false,
    }

    el.titulo.innerHTML = htmlTitulo({ id: r.id, inicio, fim: observacoes.at(-1).tempo, observacoes: observacoes.length, guardadoEm: r.guardadoEm })
    el.fonte.innerHTML = htmlFonte(resultado.fonte, r.cicatriz, r.guardadoEm)
    el.medidas.innerHTML = '<p class="passado-calculando" role="status">Calculando as medidas…</p>'
    if (ultimo.leituras) mostrarMedidas(r.id, ultimo.leituras, ultimo.semRelevo)
    el.resultado.hidden = false
    el.painel.classList.add('com-resultado')
    el.buscaArea.open = false // o resultado primeiro; a busca fica a um toque
    // no celular, a folha se recolhe para o mapa aparecer; o enquadramento espera a folha descer
    const folhaMudou = aoMostrarEvento?.() === true

    garantirCamadas()
    mapa.getSource('passado-perimetros').setData({
      type: 'FeatureCollection',
      features: observacoes
        .map((o, k) => (o.geometria ? { type: 'Feature', geometry: o.geometria, properties: { k, t: instantes[k] } } : null))
        .filter(Boolean),
    })
    mapa.getSource('passado-cicatriz').setData({
      type: 'FeatureCollection',
      features: (r.cicatrizGeometrias ?? []).map((geometry) => ({ type: 'Feature', geometry, properties: {} })),
    })
    for (const camada of CAMADAS) mapa.setLayoutProperty(camada, 'visibility', 'visible')
    el.imagemArea.hidden = true // até saber se este evento tem imagem
    mostrarImagemDoEvento(r.id)
    el.legenda.hidden = false
    el.legendaCicatriz.hidden = !(r.cicatrizGeometrias?.length > 0)

    animacao.mostrar({
      chegada: resultado.continua.chegada,
      piorCaso: null,
      nx: janela.n,
      ny: janela.n,
      cantos: janela.cantos,
      climas: ultimo.climas,
      horizonte,
      escalaDaHora: () => 1,
      faixa: faixaPorDuracao(horizonte),
      larguraDaFrente: Math.max(20, horizonte / 40),
      tempoDasCinzas: Math.max(150, horizonte / 4),
    })

    const [o, s, l, n] = caixaDasObservacoes(observacoes)
    let comecou = false
    const comecar = () => {
      if (comecou || !ativo) return
      comecou = true
      regua.preparar(horizonte, inicio)
    }
    mapa.once('moveend', comecar)
    setTimeout(comecar, 1200)
    const enquadrarEvento = () =>
      mapa.fitBounds(
        [
          [o, s],
          [l, n],
        ],
        { padding: margensDoMapa(mapa, { top: 60, bottom: 130, left: 60, right: 60 }), maxZoom: 12, duration: 700 },
      )
    if (folhaMudou) setTimeout(enquadrarEvento, ESPERA_DA_FOLHA_MS)
    else enquadrarEvento()
  }

  function esconderDoMapa() {
    el.legenda.hidden = true
    regua.esconder()
    animacao.limpar()
    for (const camada of [...CAMADAS, ID_DA_IMAGEM]) if (mapa.getLayer(camada)) mapa.setLayoutProperty(camada, 'visibility', 'none')
  }

  /** Tira o evento da tela (mapa, régua e ficha) e volta à busca. */
  function esconderResultado() {
    ultimo = null
    aoEsconderEvento?.()
    el.resultado.hidden = true
    el.painel.classList.remove('com-resultado')
    el.buscaArea.open = true
    esconderDoMapa()
  }

  async function carregar(texto) {
    // espaços e quebras entram fácil ao colar o número
    const id = String(texto).replace(/\s+/g, '')
    if (!/^\d{1,12}$/.test(id)) {
      esconderResultado()
      dizer('Digite o número do evento, só com dígitos. Ele aparece no Painel do Fogo.')
      return
    }
    const { meta, metaRelevo } = dadosDoMapa()
    if (!meta) {
      esconderResultado()
      dizer('Os dados de uso do solo ainda estão carregando. Tente de novo em instantes.')
      return
    }
    const minha = ++rodada
    // o evento anterior sai da tela enquanto o novo carrega: título e medidas de outro fogo sob o aviso confundem
    esconderResultado()
    el.campo.value = id
    el.lista.innerHTML = ''
    el.busca.setAttribute('aria-busy', 'true')
    processando.comecar('passado', PASSOS.passado, minha)
    try {
      const r = await prepararReconstituicao(id, {
        meta,
        metaRelevo,
        baseCombustivel: bases.combustivel,
        baseRelevo: bases.relevo,
        ajustes,
        calcular,
        ...(await medidasDoEvento(id)),
        buscarCicatriz: cicatrizDoEvento,
        pacote: pacoteDoEvento,
        aoProgresso: (texto) => {
          if (minha !== rodada) return
          dizer(texto)
          processando.dizer('passado', texto, minha) // a mesma frase, no centro do mapa
        },
        aoContinua: (parcial) => {
          if (minha !== rodada) return
          dizer('')
          // o fogo já aparece no mapa: o indicador sai da frente e as medidas seguem na ficha
          processando.terminar('passado', minha)
          mostrarEvento(parcial)
        },
      })
      if (minha !== rodada) return
      dizer('')
      mostrarMedidas(r.id, r.resultado.leituras, r.semRelevo)
    } catch (erro) {
      if (minha !== rodada) return
      console.warn(erro)
      esconderResultado() // o evento anterior não fica na tela sob a mensagem de erro
      dizer(mensagemDeErro(erro))
    } finally {
      if (minha === rodada) el.busca.removeAttribute('aria-busy')
      processando.terminar('passado', minha) // resultado, erro ou abandono
    }
  }

  function abrir() {
    if (ativo) return
    ativo = true
    document.body.dataset.modo = 'passado'
    el.painel.hidden = false
    el.botaoPassado.setAttribute('aria-pressed', 'true')
    el.botaoProjecao.setAttribute('aria-pressed', 'false')
    aoMudarModo(true)
    if (ultimo) {
      mostrarEvento(ultimo.dados)
      // fechou no meio do cálculo: as medidas se perderam
      if (!ultimo.leituras) el.medidas.innerHTML = '<p class="nota">As medidas foram interrompidas. Reconstitua o evento de novo.</p>'
    }
    mostrarExemplos()
  }

  function fechar() {
    if (!ativo) return
    ativo = false
    rodada++ // um cálculo em andamento é descartado
    processando.terminar('passado') // e o indicador dele sai do mapa na hora
    delete document.body.dataset.modo
    el.painel.hidden = true
    el.botaoPassado.setAttribute('aria-pressed', 'false')
    el.botaoProjecao.setAttribute('aria-pressed', 'true')
    esconderDoMapa()
    aoMudarModo(false)
  }

  // sai do evento aberto e volta à busca, com o mapa em Roraima inteira
  el.voltar.addEventListener('click', () => {
    rodada++ // um cálculo em andamento é descartado
    processando.terminar('passado') // e o indicador dele sai do mapa na hora
    esconderResultado()
    dizer('')
    aoVoltar?.()
  })
  el.botaoPassado.addEventListener('click', abrir)
  el.botaoProjecao.addEventListener('click', fechar)
  el.busca.addEventListener('submit', (evento) => {
    evento.preventDefault()
    carregar(el.campo.value)
  })
  el.buscaData.addEventListener('submit', async (evento) => {
    evento.preventDefault()
    if (!el.data.value) {
      dizer('Escolha um dia.')
      return
    }
    dizer('Procurando os eventos do dia…')
    try {
      el.lista.innerHTML = htmlListaDeEventos(eventosNaData(await obterCatalogo(), el.data.value))
      dizer('')
    } catch (erro) {
      console.error(erro)
      dizer(mensagemDeErro(erro))
    }
  })
  for (const lista of [el.lista, el.exemplos, el.destaques]) {
    lista.addEventListener('click', (evento) => {
      const botao = evento.target.closest('button[data-id]')
      if (botao) carregar(botao.dataset.id)
    })
  }

  // exemplos visíveis sem digitar nada, para quem não sabe um número
  let exemplosPedidos = false
  function mostrarExemplos() {
    if (exemplosPedidos) return
    exemplosPedidos = true
    // os casos de destaque: os do ano mais recente e os maiores primeiro, com o lugar (o centro vem do catálogo)
    Promise.all([obterVitrine(), obterCatalogo().catch(() => null)])
      .then(([{ eventos }, catalogo]) => {
        if (eventos.length === 0) return
        el.destaques.innerHTML = htmlListaDeEventos(
          ordenarVitrine(eventos).map((e) => {
            const noCatalogo = catalogo ? eventoPorId(catalogo, e.id) : null
            return {
              id: e.id,
              inicio: Date.parse(`${e.inicio}T12:00:00Z`),
              fim: Date.parse(`${e.fim}T12:00:00Z`),
              observacoes: e.passagens,
              areaHa: e.ha,
              lugar: noCatalogo ? (lugarDe?.({ lon: noCatalogo.lon, lat: noCatalogo.lat }) ?? '') : '',
            }
          }),
          eventos.length,
        )
        el.destaquesArea.hidden = false
      })
      .catch(() => {}) // sem a vitrine, ficam os exemplos
    obterCatalogo()
      .then((c) => {
        const lista = exemplosDoCatalogo(c)
        if (lista.length === 0) return
        el.exemplos.innerHTML = htmlListaDeEventos(lista, lista.length)
        el.exemplosArea.hidden = false
      })
      .catch(() => {
        exemplosPedidos = false // tenta de novo na próxima vez que abrir
      })
  }

  return {
    get ativo() {
      return ativo
    },
    /** O evento na tela: instantes (ms) da primeira e da última observação e o centro [lon, lat]; null sem evento. */
    get evento() {
      if (!ultimo) return null
      const { observacoes, janela } = ultimo.dados
      return { inicio: ultimo.inicio, fim: observacoes.at(-1).tempo, centro: [janela.centro.lon, janela.centro.lat] }
    },
    abrir,
    fechar,
    carregar,
  }
}
