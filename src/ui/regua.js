// Régua do tempo: de agora até o horizonte da projeção. Toca sozinha uma vez
// depois de cada simulação, pode ser arrastada e a barra de espaço toca e pausa.

import { horaDoRelogio } from './ficha.js'

const DURACAO_DA_REPRODUCAO_MS = 8000
const MARCAS = [0, 3, 6, 12] // horas

/** Marcas da projeção: de agora até 12 h, em minutos. */
const marcasDaProjecao = (horizonte) => MARCAS.map((h) => h * 60).filter((m) => m <= horizonte)

/** "agora" ou "daqui a 3 h 20", depois do instante `t` (minutos) da projeção. */
const rotuloDaProjecao = (t) => {
  const m = Math.floor(t)
  return m > 0 ? `daqui a ${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}` : 'agora'
}

// Quem pede menos movimento no sistema não vê nada tocar sozinho; se apertar
// o play, a animação aparece, porque foi pedida.
let movimentoPedido = false
export const prefereMenosMovimento = () =>
  !movimentoPedido && typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * @param {HTMLElement} raiz
 * @param {(t: number, opcoes: {tocando: boolean}) => void} aoMudar t em minutos
 * @param {object} [opcoes] a projeção usa os padrões; a reconstituição de incêndios passados,
 *   que dura dias, dá os seus
 * @param {string} [opcoes.id] identificador do controle (único na página)
 * @param {string} [opcoes.nome] o que a régua mostra, para os rótulos ("a projeção")
 * @param {(horizonte: number) => number[]} [opcoes.marcas] minutos das marcas
 * @param {(t: number) => string} [opcoes.rotulo] texto depois da hora do relógio, para o instante t (minutos)
 * @param {(minutos: number, inicio: number) => string} [opcoes.rotuloDaMarca] texto de uma marca; `inicio` em ms
 * @param {(minutos: number, inicio: number) => string} [opcoes.horaDaMarca] hora do relógio sob a marca; vazio para só o rótulo
 * @param {number} [opcoes.duracaoMs] quanto a reprodução leva de ponta a ponta
 * @param {number} [opcoes.passo] passo do controle, em minutos
 */
export function criarRegua(raiz, aoMudar, opcoes = {}) {
  const {
    id = 'instante',
    nome = 'a projeção',
    marcas: marcasDe = marcasDaProjecao,
    rotulo = rotuloDaProjecao,
    rotuloDaMarca = (m) => (m === 0 ? 'agora' : `${m / 60} h`),
    horaDaMarca = (m, inicioMs) => horaDoRelogio(inicioMs, m),
    duracaoMs = DURACAO_DA_REPRODUCAO_MS,
    passo: passoDoControle = 5,
  } = opcoes
  raiz.innerHTML = `
    <button type="button" class="tocar" aria-label="Tocar ${nome}"><span aria-hidden="true"></span></button>
    <div class="trilho">
      <label class="visualmente-oculto" for="${id}">Instante d${nome.startsWith('a ') ? 'a' : 'o'} ${nome.replace(/^(a|o) /, '')}</label>
      <input id="${id}" type="range" min="0" max="720" step="${passoDoControle}" value="0" />
      <div class="marcas" aria-hidden="true"></div>
    </div>
    <output class="agora" for="${id}" aria-live="off"></output>`
  const botao = raiz.querySelector('.tocar')
  const entrada = raiz.querySelector('input')
  const marcas = raiz.querySelector('.marcas')
  const saida = raiz.querySelector('.agora')

  let horizonte = 720
  let inicio = Date.now()
  let quadro = null
  let ultimo = 0
  // o instante fica aqui: o controle deslizante arredonda a passos de 5 min
  let atual = 0

  const tocando = () => quadro !== null

  function mostrar(t) {
    atual = t
    entrada.value = String(t)
    const depois = ` <span class="depois">${rotulo(t)}</span>`
    saida.innerHTML = `<span class="relogio">${horaDoRelogio(inicio, t)}</span>${depois}`
    raiz.style.setProperty('--progresso', `${(100 * t) / horizonte}%`)
  }

  function atualizarBotao() {
    botao.classList.toggle('pausar', tocando())
    botao.setAttribute('aria-label', `${tocando() ? 'Pausar' : 'Tocar'} ${nome}`)
  }

  function passo(agora) {
    const dt = agora - ultimo
    ultimo = agora
    const t = Math.min(horizonte, atual + (horizonte * Math.max(0, dt)) / duracaoMs)
    mostrar(t)
    if (t >= horizonte) {
      quadro = null
      atualizarBotao()
      aoMudar(horizonte, { tocando: false })
      return
    }
    aoMudar(t, { tocando: true })
    quadro = requestAnimationFrame(passo)
  }

  function tocar() {
    if (tocando()) return
    if (atual >= horizonte) mostrar(0)
    ultimo = performance.now()
    quadro = requestAnimationFrame(passo)
    atualizarBotao()
  }

  function pausar() {
    if (quadro !== null) cancelAnimationFrame(quadro)
    quadro = null
    atualizarBotao()
    aoMudar(atual, { tocando: false })
  }

  botao.addEventListener('click', () => {
    movimentoPedido = true
    if (tocando()) pausar()
    else tocar()
  })
  entrada.addEventListener('input', () => {
    if (quadro !== null) cancelAnimationFrame(quadro)
    quadro = null
    atualizarBotao()
    const t = Number(entrada.value)
    mostrar(t)
    aoMudar(t, { tocando: false })
  })
  document.addEventListener('keydown', (evento) => {
    if (evento.code !== 'Space' || raiz.hidden) return
    const alvo = evento.target
    if (alvo instanceof HTMLElement && alvo.closest('input:not([type=range]), select, textarea, button, summary, [contenteditable]')) return
    evento.preventDefault()
    movimentoPedido = true
    if (tocando()) pausar()
    else tocar()
  })

  return {
    /** Prepara para uma simulação nova; toca sozinha, salvo movimento reduzido. */
    preparar(novoHorizonte, novoInicio) {
      if (quadro !== null) cancelAnimationFrame(quadro)
      quadro = null
      horizonte = novoHorizonte
      inicio = novoInicio
      entrada.max = String(horizonte)
      marcas.innerHTML = marcasDe(horizonte)
        .map(
          (m) =>
            `<span style="left: ${(100 * m) / horizonte}%"><b>${rotuloDaMarca(m, inicio)}</b><i>${horaDaMarca(m, inicio)}</i></span>`,
        )
        .join('')
      raiz.hidden = false
      if (prefereMenosMovimento()) {
        mostrar(horizonte)
        atualizarBotao()
        aoMudar(horizonte, { tocando: false })
      } else {
        mostrar(0)
        tocar()
      }
    },
    esconder() {
      if (quadro !== null) cancelAnimationFrame(quadro)
      quadro = null
      raiz.hidden = true
    },
  }
}
