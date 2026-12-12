// A busca de lugar na ficha inicial (specs/11-busca-de-lugar.md): liga o
// formulário ao lado de "Usar minha localização" e desenha a lista de até 5
// lugares. A conta está em src/busca_lugar.js; aqui fica só a tela.
// A busca só roda no envio do formulário, nunca a cada tecla, e o texto
// digitado não é guardado nem registrado.

import { CREDITO_DO_OSM, MENSAGENS, PAGINA_DO_CREDITO, caiEmRoraima, criarBuscaDeLugar } from '../busca_lugar.js'
import { escapar } from './ficha.js'

export const TEXTO_PROCURANDO = 'Procurando…'

/** A frase acima da lista: quantos lugares vieram e de onde. */
export function textoDosResultados({ fonte, lugares }) {
  const quantos = lugares.length === 1 ? '1 lugar encontrado' : `${lugares.length} lugares encontrados`
  const onde = fonte === 'osm' ? 'no serviço de busca do OpenStreetMap' : 'na lista de lugares do site'
  return `${quantos} ${onde}. Escolha um para simular um fogo começando ali.`
}

/** A lista em HTML: um botão por lugar, com o nome e o município ou a descrição. */
export function htmlDosResultados(lugares) {
  return (lugares ?? [])
    .map(
      (lugar, indice) => `<li><button type="button" class="evento-da-lista" data-indice="${indice}">
      <b>${escapar(lugar.nome)}</b>${lugar.descricao ? `\n      <span>${escapar(lugar.descricao)}</span>` : ''}</button></li>`,
    )
    .join('')
}

/** O crédito que acompanha os resultados vindos do Nominatim; a lista do site não leva. */
export function htmlDoCredito(fonte) {
  if (fonte !== 'osm') return ''
  return `Resultados do Nominatim. Dados <a href="${PAGINA_DO_CREDITO}" target="_blank" rel="noopener noreferrer">${CREDITO_DO_OSM}</a>.`
}

/**
 * Liga o formulário da busca. Não faz nada se o bloco não estiver na página.
 * @param {object} p
 * @param {HTMLFormElement} p.formulario
 * @param {HTMLInputElement} p.campo
 * @param {HTMLElement} p.estado onde vão "Procurando…", a contagem e as mensagens de erro
 * @param {HTMLElement} p.lista a lista de resultados
 * @param {HTMLElement} [p.credito] o crédito do OpenStreetMap, só com resultado vindo de lá
 * @param {HTMLButtonElement} [p.botaoDoOsm] "Procurar também no OpenStreetMap": aparece com os lugares da
 *   lista do site, para quem procura outro lugar com o mesmo nome (a capital, uma rua)
 * @param {() => object[]} p.localidades as localidades que a página já carregou
 * @param {() => (((lon: number, lat: number) => boolean)|null)} p.dentro o teste pelo contorno do estado
 * @param {() => void} [p.aoBuscar] chamado no começo de cada busca
 * @param {(lugar: {nome: string, descricao: string, ponto: {lon: number, lat: number}}) => (boolean|void)} p.aoEscolher
 *   recebe o lugar escolhido; devolve `false` se não pôde abrir a simulação (a lista fica na tela)
 * @param {ReturnType<typeof criarBuscaDeLugar>} [p.procurar] trocado nos testes
 */
export function ligarBuscaDeLugar({
  formulario,
  campo,
  estado,
  lista,
  credito,
  botaoDoOsm,
  localidades,
  dentro,
  aoBuscar,
  aoEscolher,
  procurar = criarBuscaDeLugar(),
}) {
  if (!formulario || !campo || !estado || !lista) return null
  const botao = formulario.querySelector('button[type="submit"]')
  let lugares = []
  // o texto da busca que está na tela, só na memória da página: é ele que vai ao OpenStreetMap se a pessoa pedir
  let textoDaLista = ''
  let ocupado = false
  let vez = 0

  const dizer = (texto, erro = false) => {
    estado.textContent = texto
    estado.hidden = !texto
    estado.classList.toggle('alerta', erro)
    estado.classList.toggle('nota', !erro)
  }
  const desenhar = (resultado) => {
    lugares = resultado?.lugares ?? []
    lista.innerHTML = htmlDosResultados(lugares)
    lista.hidden = lugares.length === 0
    if (botaoDoOsm) botaoDoOsm.hidden = resultado?.fonte !== 'site'
    if (!credito) return
    credito.innerHTML = htmlDoCredito(resultado?.fonte)
    credito.hidden = credito.innerHTML === ''
  }
  const ocupar = (sim) => {
    ocupado = sim
    if (botao) botao.disabled = sim
    if (botaoDoOsm) botaoDoOsm.disabled = sim
    if (sim) formulario.setAttribute('aria-busy', 'true')
    else formulario.removeAttribute('aria-busy')
  }
  const limpar = () => {
    vez++ // uma busca em andamento não desenha mais nada
    textoDaLista = ''
    desenhar(null)
    dizer('')
  }

  /** Uma busca: a do formulário (lista do site e, se ela não achar, Nominatim) ou a pedida ao OpenStreetMap. */
  async function rodar(soNoNominatim) {
    if (ocupado) return
    const texto = soNoNominatim ? textoDaLista : campo.value
    const minhaVez = ++vez
    aoBuscar?.()
    // pedindo ao OpenStreetMap, os lugares da lista do site ficam na tela até a resposta chegar
    if (!soNoNominatim) {
      textoDaLista = ''
      desenhar(null)
    }
    dizer(TEXTO_PROCURANDO)
    ocupar(true)
    let resultado
    try {
      resultado = await procurar({ texto, localidades: localidades?.() ?? [], dentro: dentro?.() ?? null, soNoNominatim })
    } catch {
      resultado = { ok: false, mensagem: MENSAGENS['fora-do-ar'] }
    } finally {
      ocupar(false)
    }
    if (minhaVez !== vez) return
    if (!resultado.ok) return dizer(resultado.mensagem, true)
    textoDaLista = texto
    desenhar(resultado)
    dizer(textoDosResultados(resultado))
    // no celular, o teclado sai da frente da lista
    if (globalThis.matchMedia?.('(pointer: coarse)').matches) campo.blur()
  }

  formulario.addEventListener('submit', (evento) => {
    evento.preventDefault() // o texto não vai para o endereço da página
    rodar(false)
  })
  botaoDoOsm?.addEventListener('click', () => {
    if (textoDaLista) rodar(true)
  })

  lista.addEventListener('click', (evento) => {
    const escolhido = evento.target.closest('button[data-indice]')
    const lugar = escolhido && lugares[Number(escolhido.dataset.indice)]
    if (!lugar) return
    // o contorno do estado pode ter chegado depois da busca: confere de novo, como no clique no mapa
    if (!caiEmRoraima(lugar.ponto, dentro?.() ?? null)) return dizer(MENSAGENS.fora, true)
    if (aoEscolher?.(lugar) === false) return
    limpar()
  })

  return { limpar }
}
