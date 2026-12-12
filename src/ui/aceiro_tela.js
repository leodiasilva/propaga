// Tela do simulador de aceiros: a pessoa risca uma linha no mapa, a projeção
// roda de novo com a linha como faixa sem combustível e a ficha compara a área
// alcançada com e sem ela (src/aceiro.js). A tela descreve; não diz onde abrir
// aceiro.

import './aceiro.css'
import { aplicarAceiro, compararAceiro } from '../aceiro.js'

export const AVISO_DO_ACEIRO =
  'Exercício: supõe um aceiro limpo e largo o bastante, já pronto quando o fogo chega. Não considera fagulha que salta, a largura real nem o tempo de abrir o aceiro. Não foi validado contra incêndio real.'

const inteiro = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 })
const umaCasa = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 })

/** Área em hectares por extenso: inteira a partir de 10, com uma casa abaixo disso. */
export const hectares = (ha) => `${(ha >= 10 ? inteiro : umaCasa).format(ha)} ha`

/** "40 ha a menos", "sem diferença" (menos de 0,05 ha) ou "2 ha a mais". */
export function textoDaDiferenca(diferencaHa) {
  if (Math.abs(diferencaHa) < 0.05) return 'sem diferença'
  return `${hectares(Math.abs(diferencaHa))} ${diferencaHa > 0 ? 'a menos' : 'a mais'}`
}

const rotuloDasHoras = (horas) => (horas > 3 ? `${horas} horas <span class="alcance">alcance possível</span>` : `${horas} horas`)

/**
 * A comparação em texto simples: uma tabela por cenário, com a área sem o
 * aceiro, com ele e a diferença.
 * @param {ReturnType<typeof compararAceiro>} comparacao
 * @param {{marcadas?: number}} [opcoes] células que o aceiro tirou do combustível
 */
export function htmlComparacao(comparacao, { marcadas = 1 } = {}) {
  if (!marcadas)
    return '<p>A linha desenhada ficou fora da área simulada, ou só passou por onde o mapa de vegetação já não mostra o que queimar. A projeção é a mesma de antes.</p>'
  const mudou = comparacao.some((linha) => Math.abs(linha.referencia.diferencaHa) >= 0.05 || Math.abs(linha.adversos.diferencaHa) >= 0.05)
  const tabela = (titulo, chave) => `
    <table class="aceiro-tabela">
      <caption>${titulo}</caption>
      <thead><tr><th scope="col">Área alcançada</th><th scope="col">Sem aceiro</th><th scope="col">Com aceiro</th><th scope="col">Diferença</th></tr></thead>
      <tbody>${comparacao
        .map(
          (linha) =>
            `<tr><th scope="row">${rotuloDasHoras(linha.horas)}</th><td>${hectares(linha[chave].semHa)}</td><td>${hectares(linha[chave].comHa)}</td><td>${textoDaDiferenca(linha[chave].diferencaHa)}</td></tr>`,
        )
        .join('')}</tbody>
    </table>`
  return `${mudou ? '' : '<p>Nesta simulação, a linha desenhada não mudou a área alcançada em 12 horas.</p>'}
    ${tabela('Cenário de referência', 'referencia')}
    ${tabela('Cenários adversos', 'adversos')}`
}

const VAZIO = { type: 'FeatureCollection', features: [] }

/** A linha e os pontos do aceiro como GeoJSON, para o mapa. */
export function geojsonDoAceiro(pontos) {
  const features = pontos.map((coordinates) => ({ type: 'Feature', geometry: { type: 'Point', coordinates }, properties: {} }))
  if (pontos.length >= 2) features.push({ type: 'Feature', geometry: { type: 'LineString', coordinates: pontos }, properties: {} })
  return { type: 'FeatureCollection', features }
}

/**
 * @param {object} opcoes
 * @param {import('maplibre-gl').Map} opcoes.mapa
 * @param {HTMLElement} opcoes.raiz onde a ficha mostra os botões e a comparação
 * @param {() => void} opcoes.aoMudar roda a projeção de novo (aceiro concluído ou limpo)
 * @param {() => void} [opcoes.aoDesenhar] ao entrar no modo de desenho (no celular, baixa a ficha)
 */
export function criarAceiro({ mapa, raiz, aoMudar, aoDesenhar = () => {} }) {
  let estado = 'parado' // 'parado' | 'desenhando' | 'aplicado'
  let pontos = []
  let origemDaLinha = null
  let resultado = '' // html da comparação da última simulação com o aceiro

  // barra sobre o mapa, para concluir sem precisar da ficha (no celular ela fica baixa)
  const barra = document.createElement('div')
  barra.className = 'aceiro-barra'
  barra.hidden = true
  barra.setAttribute('role', 'group')
  barra.setAttribute('aria-label', 'Desenho do aceiro')
  mapa.getContainer().parentElement.append(barra)

  function desenharNoMapa() {
    const dados = estado === 'parado' ? VAZIO : geojsonDoAceiro(pontos)
    const fonte = mapa.getSource('aceiro')
    if (fonte) return fonte.setData(dados)
    if (estado === 'parado') return
    mapa.addSource('aceiro', { type: 'geojson', data: dados })
    // contorno claro por baixo, para a linha aparecer sobre a mancha e sobre a mata
    mapa.addLayer({ id: 'aceiro-contorno', type: 'line', source: 'aceiro', filter: ['==', ['geometry-type'], 'LineString'], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#f8faf9', 'line-width': 7 } })
    mapa.addLayer({ id: 'aceiro-linha', type: 'line', source: 'aceiro', filter: ['==', ['geometry-type'], 'LineString'], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#1f2a2e', 'line-width': 3, 'line-dasharray': [2, 1.5] } })
    mapa.addLayer({ id: 'aceiro-pontos', type: 'circle', source: 'aceiro', filter: ['==', ['geometry-type'], 'Point'], paint: { 'circle-radius': 5, 'circle-color': '#f8faf9', 'circle-stroke-color': '#1f2a2e', 'circle-stroke-width': 2 } })
  }

  const contagem = () => (pontos.length === 0 ? 'Nenhum ponto ainda.' : pontos.length === 1 ? '1 ponto: marque mais um.' : `${pontos.length} pontos.`)
  const botoesDoDesenho = (desfazer = 'Desfazer ponto') => `
    <button class="botao" type="button" data-aceiro="concluir" ${pontos.length < 2 ? 'disabled' : ''}>Concluir</button>
    <button class="botao botao-leve" type="button" data-aceiro="desfazer" ${pontos.length ? '' : 'disabled'}>${desfazer}</button>
    <button class="botao botao-leve" type="button" data-aceiro="limpar">Limpar aceiro</button>`

  function desenhar() {
    desenharNoMapa()
    mapa.getCanvas().style.cursor = estado === 'desenhando' ? 'crosshair' : ''
    barra.hidden = estado !== 'desenhando'
    barra.innerHTML = estado === 'desenhando' ? `<span><b>Aceiro:</b> toque no mapa para marcar a linha. ${contagem()}</span><span class="aceiro-botoes">${botoesDoDesenho('Desfazer')}</span>` : ''
    if (estado === 'parado') {
      raiz.innerHTML = `
        <h3 class="aceiro-titulo">E se houvesse um aceiro?</h3>
        <p class="nota">Risque uma linha no mapa e compare a área alcançada com e sem ela.</p>
        <button class="botao botao-leve" type="button" data-aceiro="desenhar">Desenhar aceiro</button>`
      return
    }
    const corpo =
      estado === 'desenhando'
        ? `<p role="status">Toque ou clique no mapa para marcar os pontos da linha. ${contagem()}</p><div class="aceiro-botoes">${botoesDoDesenho()}</div>`
        : `<div aria-live="polite">${resultado || '<p>Calculando a projeção com o aceiro…</p>'}</div>
           <div class="aceiro-botoes"><button class="botao botao-leve" type="button" data-aceiro="limpar">Limpar aceiro</button></div>`
    raiz.innerHTML = `<h3 class="aceiro-titulo">Com e sem o aceiro desenhado</h3>${corpo}<p class="aceiro-aviso">${AVISO_DO_ACEIRO}</p>`
  }

  function acionar(evento) {
    const acao = evento.target.closest('[data-aceiro]')?.dataset.aceiro
    if (!acao) return
    if (acao === 'desenhar') {
      estado = 'desenhando'
      pontos = []
      resultado = ''
      desenhar()
      aoDesenhar()
    } else if (acao === 'desfazer') {
      pontos = pontos.slice(0, -1)
      desenhar()
    } else if (acao === 'concluir' && pontos.length >= 2) {
      estado = 'aplicado'
      resultado = ''
      desenhar()
      aoMudar()
    } else if (acao === 'limpar') {
      const estavaAplicado = estado === 'aplicado'
      estado = 'parado'
      pontos = []
      resultado = ''
      desenhar()
      if (estavaAplicado) aoMudar() // a projeção volta ao normal
    }
  }
  raiz.addEventListener('click', acionar)
  barra.addEventListener('click', acionar)
  desenhar()

  return {
    /** No modo de desenho o clique no mapa marca um ponto da linha, em vez de simular. */
    get desenhando() {
      return estado === 'desenhando'
    },

    /** Acrescenta um ponto à linha (clique ou toque no mapa). */
    ponto({ lng, lat }) {
      if (estado !== 'desenhando') return
      pontos = [...pontos, [lng, lat]]
      desenhar()
    },

    /** Chamado a cada simulação: o aceiro vale para a origem em que foi desenhado e some quando ela muda. */
    paraOrigem(origem) {
      if (origem !== origemDaLinha && estado !== 'parado') this.esquecer()
      origemDaLinha = origem
    },

    /** A grade com o aceiro concluído; sem aceiro, devolve a mesma grade, intocada. */
    aplicar(grade, janela, ignicao) {
      if (estado !== 'aplicado') return grade
      const { grade: nova, marcadas } = aplicarAceiro(grade, pontos, janela, { manter: ignicao })
      nova.celulasDoAceiro = marcadas
      return nova
    },

    /** Mostra na ficha a comparação entre as horas de chegada sem e com o aceiro. */
    comparar(sem, com, grade) {
      if (estado !== 'aplicado') return
      resultado = htmlComparacao(compararAceiro(sem, com, grade.celula), { marcadas: grade.celulasDoAceiro })
      desenhar()
    },

    /** Tira o aceiro da tela sem rodar nada (a origem mudou ou a ficha fechou). */
    esquecer() {
      estado = 'parado'
      pontos = []
      resultado = ''
      desenhar()
    },
  }
}
