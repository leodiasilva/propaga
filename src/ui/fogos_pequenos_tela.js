// A camada "Fogos pequenos e urbanos": o que os satélites viram e não virou
// evento no Painel do Fogo (src/fogos_pequenos.js). Aqui ficam o desenho no
// mapa, o texto honesto e o filtro; as contas estão no módulo de dados.

import { CAIXA_RORAIMA } from '../regiao.js'
import { buscarDeteccoes } from '../censipam.js'
import { fogosPequenos, fogosParaGeoJSON, resumoDosFogos } from '../fogos_pequenos.js'
import { escapar } from './ficha.js'

const ID = 'fogos-pequenos'
const COR_RURAL = '#e0662a'
const COR_URBANO = '#1f2a2e'

const AVISO_DO_FILTRO =
  'Estes fogos não passaram pelo filtro do Painel do Fogo (3 focos ou mais, 1 km² e fora de área urbana): há mais falso positivo, ' +
  'sobretudo dentro da cidade (telhado quente, indústria, queima controlada). Um foco sozinho vem marcado. O motor não foi calibrado com fogo urbano.'

/**
 * Texto da ficha quando a projeção parte de um fogo pequeno ou urbano.
 * @param {object} fogo de `fogosPequenos`
 * @param {(iso: string) => string} formatarHora hora local de Boa Vista
 */
export function htmlOrigemFogoPequeno(fogo, formatarHora) {
  const quantas = fogo.umaSo ? '1 detecção: pode ser falso positivo' : `${fogo.deteccoes} detecções`
  const quando = fogo.primeira === fogo.ultima ? formatarHora(fogo.primeira) : `de ${formatarHora(fogo.primeira)} a ${formatarHora(fogo.ultima)}`
  const urbano = fogo.urbano ? ' Dentro de área urbana: mais falso positivo ali.' : ''
  const vizinho =
    fogo.eventoVizinho !== null
      ? ` Fica a menos de 1 km do evento ${escapar(fogo.eventoVizinho)}: provável borda dele.`
      : ''
  return `<h2 class="origem-titulo">Fogo pequeno ou urbano</h2>
    <p class="nota">${escapar(quantas)}, ${escapar(quando)}.${urbano}${vizinho}</p>
    <p class="nota">${AVISO_DO_FILTRO}</p>`
}

/** Filtro da camada: sem as detecções sozinhas, só os agrupamentos de 2 ou mais. */
export const filtroDosFogos = (comSozinhos) => (comSozinhos ? null : ['>=', ['get', 'deteccoes'], 2])

/** Linha da camada no painel de camadas: a contagem e o aviso do filtro. */
export function textoDaCamada(resumo) {
  if (resumo.total === 0) return 'Nenhum fogo pequeno ou urbano nas últimas 48 h.'
  return (
    `${resumo.total} fogos pequenos ou urbanos nas últimas 48 h: ${resumo.comUmaDeteccao} com uma detecção só, ` +
    `${resumo.urbanos} em área urbana. ${AVISO_DO_FILTRO}`
  )
}

/**
 * @param {{mapa: import('maplibre-gl').Map, aoMudarFiltro?: () => void}} p
 */
export function criarCamadaDeFogos({ mapa }) {
  let fogos = []
  let porId = new Map()

  return {
    /** Busca as detecções, tira as que são de evento e desenha o resto. Devolve a contagem. */
    async carregar({ eventos, celulasUrbanas, visivel = true, comSozinhos = true, dentro = null }) {
      // `dentro(lon, lat)`: só as detecções de dentro do estado; sem ele, valem todas as da caixa
      const todos = await buscarDeteccoes(CAIXA_RORAIMA)
      const focos = dentro ? todos.filter((foco) => dentro(foco.lon, foco.lat)) : todos
      fogos = fogosPequenos(focos, eventos, { celulasUrbanas })
      porId = new Map(fogos.map((f) => [f.id, f]))
      const dados = fogosParaGeoJSON(fogos)
      if (mapa.getSource(ID)) mapa.getSource(ID).setData(dados)
      else {
        mapa.addSource(ID, { type: 'geojson', data: dados })
        mapa.addLayer({
          id: ID,
          type: 'circle',
          source: ID,
          layout: { visibility: visivel ? 'visible' : 'none' },
          paint: {
            // anel vazado: o símbolo do evento é cheio
            'circle-radius': ['interpolate', ['linear'], ['zoom'], 5, 4, 10, ['case', ['get', 'umaSo'], 6, 8]],
            'circle-color': 'rgba(255,255,255,0.75)',
            'circle-stroke-color': ['case', ['get', 'urbano'], COR_URBANO, COR_RURAL],
            'circle-stroke-width': ['case', ['get', 'umaSo'], 1.4, 2.4],
            'circle-stroke-opacity': ['case', ['get', 'juntoDeEvento'], 0.55, 1],
          },
        })
      }
      this.filtrar(comSozinhos)
      return resumoDosFogos(fogos)
    },
    filtrar(comSozinhos) {
      if (mapa.getLayer(ID)) mapa.setFilter(ID, filtroDosFogos(comSozinhos))
    },
    visivel(visivel) {
      if (mapa.getLayer(ID)) mapa.setLayoutProperty(ID, 'visibility', visivel ? 'visible' : 'none')
    },
    /** O fogo de um identificador (o que o clique no mapa devolve). */
    porId: (id) => porId.get(id) ?? null,
    camada: ID,
  }
}
