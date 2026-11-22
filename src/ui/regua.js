// Régua do tempo: de agora até o horizonte da projeção. Toca sozinha uma vez
// depois de cada simulação, pode ser arrastada e a barra de espaço toca e pausa.

import { horaDoRelogio } from './ficha.js'

const DURACAO_DA_REPRODUCAO_MS = 8000
const MARCAS = [0, 3, 6, 12] // horas

// Quem pede menos movimento no sistema não vê nada tocar sozinho; se apertar
// o play, a animação aparece, porque foi pedida.
let movimentoPedido = false
export const prefereMenosMovimento = () =>
  !movimentoPedido && typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * @param {HTMLElement} raiz
 * @param {(t: number, opcoes: {tocando: boolean}) => void} aoMudar t em minutos
 */
export function criarRegua(raiz, aoMudar) {
  raiz.innerHTML = `
    <button type="button" class="tocar" aria-label="Tocar a projeção"><span aria-hidden="true"></span></button>
    <div class="trilho">
      <label class="visualmente-oculto" for="instante">Instante da projeção</label>
      <input id="instante" type="range" min="0" max="720" step="5" value="0" />
      <div class="marcas" aria-hidden="true"></div>
    </div>
    <output class="agora" for="instante" aria-live="off"></output>`
  const botao = raiz.querySelector('.tocar')
  const entrada = raiz.querySelector('#instante')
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
    const m = Math.floor(t)
    const depois = m > 0 ? ` <span class="depois">daqui a ${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}</span>` : ' <span class="depois">agora</span>'
    saida.innerHTML = `<span class="relogio">${horaDoRelogio(inicio, t)}</span>${depois}`
    raiz.style.setProperty('--progresso', `${(100 * t) / horizonte}%`)
  }

  function atualizarBotao() {
    botao.classList.toggle('pausar', tocando())
    botao.setAttribute('aria-label', tocando() ? 'Pausar a projeção' : 'Tocar a projeção')
  }

  function passo(agora) {
    const dt = agora - ultimo
    ultimo = agora
    const t = Math.min(horizonte, atual + (horizonte * Math.max(0, dt)) / DURACAO_DA_REPRODUCAO_MS)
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
      marcas.innerHTML = MARCAS.filter((h) => h * 60 <= horizonte)
        .map(
          (h) =>
            `<span style="left: ${(100 * h * 60) / horizonte}%"><b>${h === 0 ? 'agora' : `${h} h`}</b><i>${horaDoRelogio(inicio, h * 60)}</i></span>`,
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
