// Imagem de satélite recente: o mosaico do Sentinel-2 que o Painel do Fogo do
// Censipam publica por WMS, sem chave. É uma foto da manhã do dia da passagem
// (a mais recente de cada órbita), e não um dado do modelo: mostra o terreno,
// o que já queimou e onde a frente estava naquela hora.
// Desligada, a camada não existe no mapa e não faz nenhuma requisição.
// Detalhes em docs/pesquisa/sentinel2-painel-do-fogo.md.

import { buscarPassagensSentinel } from '../censipam.js'
import { FUSO } from './ficha.js'

const WMS = 'https://panorama.sipam.gov.br/geoserver/painel_do_fogo/wms'
const ID = 'imagem-satelite'
const DIA_MS = 86_400_000
// ladrilhos seguidos com erro antes de desistir: fora da cobertura o serviço
// devolve imagem transparente, então erro é falha de verdade
const FALHAS_TOLERADAS = 3
// distância, em graus, a partir da qual a data da imagem é procurada de novo
const PASSO_DA_CONSULTA = 0.25

export const COMPOSICAO = Object.freeze({
  FOGO: 'sentinel_swir', // B11, B8A e B4, 20 m: queimado em marrom escuro, frente acesa em laranja
  COR: 'sentinel_tci', // cor verdadeira, 10 m: fumaça e uso do solo
})

// O serviço desenha cada ladrilho na hora: com o estado inteiro na tela a
// camada não pede nada, para não pesar no servidor do Censipam.
export const ZOOM_MINIMO = 10

export const CREDITO = 'Imagem Sentinel-2: Copernicus, processada pelo Censipam (Painel do Fogo)'

/** Endereço dos ladrilhos; o MapLibre troca `{bbox-epsg-3857}` pela caixa de cada um. */
export function urlDosLadrilhos(composicao) {
  return (
    `${WMS}?service=WMS&version=1.1.1&request=GetMap&layers=${composicao}&styles=` +
    // JPEG onde há imagem (leve) e PNG transparente onde falta
    '&format=image/vnd.jpeg-png&transparent=true' +
    '&srs=EPSG:3857&bbox={bbox-epsg-3857}&width=256&height=256'
  )
}

const partesEmBoaVista = (instante) =>
  Object.fromEntries(
    new Intl.DateTimeFormat('pt-BR', {
      timeZone: FUSO,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(instante)
      .map((p) => [p.type, p.value]),
  )

const diaDoCalendario = (instante) => {
  const p = partesEmBoaVista(instante)
  return Date.UTC(Number(p.year), Number(p.month) - 1, Number(p.day)) / DIA_MS
}

/** "20/11, 10h27 (há 2 dias)": hora de Boa Vista e idade em dias de calendário. */
export function rotuloDaPassagem(quando, agora = Date.now()) {
  const p = partesEmBoaVista(quando)
  const dias = diaDoCalendario(agora) - diaDoCalendario(quando)
  const idade = dias <= 0 ? 'hoje' : dias === 1 ? 'ontem' : `há ${dias} dias`
  return `${p.day}/${p.month}, ${p.hour}h${p.minute} (${idade})`
}

/**
 * A imagem só ajuda a ler um evento quando a passagem é posterior ao início
 * dele: antes disso ela mostra o terreno ainda sem o fogo.
 * @param {{quando: number}|null} passagem
 * @param {number} inicio instante (ms) da primeira detecção do evento
 */
export function imagemPosteriorA(passagem, inicio) {
  return Boolean(passagem) && passagem.quando > inicio
}

// Nas capturas de 22/11/2026 a cor de queimado ainda aparecia até 14 dias
// depois do fim do fogo; mais velha que isso, a foto já não é a do evento
// (um evento de fevereiro recebe a imagem de novembro).
export const DIAS_DE_VALIDADE_DA_IMAGEM = 14

/**
 * A imagem serve de fundo para um evento passado quando é posterior ao
 * início dele e não passou muito tempo desde a última observação.
 * @param {{quando: number}|null} passagem
 * @param {{inicio: number, fim: number}} evento instantes (ms) da primeira e da última observação
 */
export function imagemDoEvento(passagem, evento, dias = DIAS_DE_VALIDADE_DA_IMAGEM) {
  return imagemPosteriorA(passagem, evento.inicio) && passagem.quando - evento.fim <= dias * DIA_MS
}

/** Frase da legenda para um estado da camada (o que `aoMudar` recebe). */
export function textoDaLegenda(estado, agora = Date.now()) {
  if (estado.indisponivel) return 'Imagem de satélite indisponível agora.'
  if (!estado.ligada) return ''
  if (estado.procurando) return 'Procurando a data da imagem…'
  if (estado.semImagem || !estado.passagem) return 'Sem imagem do Sentinel-2 neste ponto.'
  const data = `Imagem de ${rotuloDaPassagem(estado.passagem.quando, agora)}.`
  if (estado.longe) return `${data} Aproxime o mapa para ver a imagem.`
  return `${data} Foto da manhã: o fogo pode ter andado desde então.`
}

/**
 * Camada opcional com a imagem de satélite mais recente.
 * @param {object} p
 * @param {import('maplibre-gl').Map} p.mapa
 * @param {() => string|undefined} [p.antesDe] camada sob a qual a imagem entra (os eventos de fogo)
 * @param {() => [number, number]|null|undefined} [p.lugar] ponto [lon, lat] cuja data vai para a
 *   legenda (o evento escolhido); sem ele, vale o centro do mapa
 * @param {(estado: object) => void} [p.aoMudar] recebe o estado a cada mudança:
 *   `{ligada, composicao, indisponivel, procurando, passagem: {quando, orbita}|null, semImagem, longe}`
 */
export function criarImagemDeSatelite({ mapa, antesDe, lugar, aoMudar }) {
  let estado = {
    ligada: false,
    composicao: COMPOSICAO.FOGO,
    indisponivel: false,
    procurando: false,
    passagem: null,
    semImagem: false,
    longe: false,
  }
  let falhas = 0
  let consultado = null
  let pedido = 0

  const mudar = (novo) => {
    estado = { ...estado, ...novo }
    aoMudar?.({ ...estado })
  }

  const tirar = () => {
    if (mapa.getLayer(ID)) mapa.removeLayer(ID)
    if (mapa.getSource(ID)) mapa.removeSource(ID)
  }

  const por = () => {
    tirar()
    falhas = 0
    mapa.addSource(ID, {
      type: 'raster',
      tiles: [urlDosLadrilhos(estado.composicao)],
      tileSize: 256,
      minzoom: ZOOM_MINIMO,
      maxzoom: 14,
      attribution: CREDITO,
    })
    mapa.addLayer({ id: ID, type: 'raster', source: ID, minzoom: ZOOM_MINIMO }, antesDe?.())
  }

  // o serviço não respondeu: a camada some e o estado avisa
  const desistir = () => {
    pedido++
    tirar()
    mudar({ ligada: false, indisponivel: true, procurando: false, passagem: null, semImagem: false })
  }

  const ondeProcurar = () => lugar?.() ?? mapa.getCenter().toArray()
  const longe = () => mapa.getZoom() < ZOOM_MINIMO

  async function procurarData() {
    const onde = ondeProcurar()
    const meu = ++pedido
    consultado = onde
    mudar({ procurando: true, longe: longe() })
    try {
      const passagens = await buscarPassagensSentinel(onde)
      if (meu !== pedido) return
      mudar({ procurando: false, passagem: passagens[0] ?? null, semImagem: passagens.length === 0 })
    } catch {
      if (meu === pedido) desistir()
    }
  }

  mapa.on('error', (evento) => {
    if (!estado.ligada || evento.sourceId !== ID) return
    falhas++
    if (falhas > FALHAS_TOLERADAS) desistir()
  })
  mapa.on('data', (evento) => {
    if (evento.sourceId === ID && evento.tile) falhas = 0
  })
  mapa.on('moveend', () => {
    if (!estado.ligada) return
    const onde = ondeProcurar()
    const andou = !consultado || Math.hypot(onde[0] - consultado[0], onde[1] - consultado[1]) > PASSO_DA_CONSULTA
    if (andou) procurarData()
    else if (estado.longe !== longe()) mudar({ longe: longe() })
  })

  return {
    get estado() {
      return { ...estado }
    },
    /** Põe a imagem no mapa e procura a data da passagem. */
    async ligar() {
      estado = { ...estado, ligada: true, indisponivel: false, passagem: null, semImagem: false }
      try {
        por()
      } catch {
        // o mapa ainda não terminou de carregar o estilo: trata como indisponível
        desistir()
        return
      }
      await procurarData()
    },
    desligar() {
      pedido++
      tirar()
      mudar({ ligada: false, indisponivel: false, procurando: false, passagem: null, semImagem: false })
    },
    /** Troca entre `COMPOSICAO.FOGO` e `COMPOSICAO.COR`. */
    trocar(composicao) {
      estado = { ...estado, composicao }
      if (estado.ligada) por()
      aoMudar?.({ ...estado })
    },
    /** Procura a data de novo: chame quando o evento escolhido mudar. */
    atualizar() {
      return estado.ligada ? procurarData() : Promise.resolve()
    },
  }
}
