// Régua do tempo: de agora até o horizonte da projeção. Toca sozinha uma vez
// depois de cada simulação, pode ser arrastada e a barra de espaço toca e pausa.
// Num incêndio passado, de vários dias, cada dia leva o mesmo tempo de tela e um
// botão acelera.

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

/**
 * Quanto dura a reprodução de ponta a ponta quando o ritmo é por dia de fogo:
 * cada dia leva `msPorDia`, com um mínimo para o incêndio curto não passar correndo.
 * @param {number} horizonte minutos
 */
export const duracaoPeloRitmo = (horizonte, { msPorDia, minimoMs }) => Math.max(minimoMs, (horizonte / 1440) * msPorDia)

/** A velocidade seguinte da lista; da última (ou de uma que não está nela), volta à primeira. */
export const proximaVelocidade = (atual, velocidades) => velocidades[(velocidades.indexOf(atual) + 1) % velocidades.length]

export const rotuloDaVelocidade = (velocidade) => `${velocidade}×`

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
 * @param {number|((horizonte: number) => number)} [opcoes.duracaoMs] quanto a reprodução leva de ponta a ponta,
 *   na velocidade de 1×; se for função, recebe o horizonte em minutos
 * @param {number[]} [opcoes.velocidades] com mais de uma, a régua ganha um botão que acelera a reprodução
 * @param {ReturnType<typeof import('./som.js').criarSomDoFogo>} [opcoes.som] o som do fogo; a régua ganha o botão que o liga
 *   e avisa quando o fogo começa e para de andar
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
    velocidades = [1],
    som = null,
  } = opcoes
  const comVelocidade = velocidades.length > 1
  const comSom = Boolean(som?.disponivel)
  raiz.classList.toggle('com-velocidade', comVelocidade)
  raiz.innerHTML = `
    <button type="button" class="tocar" aria-label="Tocar ${nome}"><span aria-hidden="true"></span></button>
    ${comVelocidade ? '<button type="button" class="velocidade numero"></button>' : ''}
    ${
      comSom
        ? `<button type="button" class="som" aria-pressed="false" aria-label="Som do fogo" title="Ligar o som do fogo">
        <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M3 8v4h3l4 3.5v-11L6 8H3z" fill="currentColor" stroke="none"/><path class="ondas" d="M13 7.5a3.5 3.5 0 0 1 0 5M15.2 5.2a6.6 6.6 0 0 1 0 9.6"/><path class="mudo" d="M13.5 8l4 4M17.5 8l-4 4"/>
        </svg></button>`
        : ''
    }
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
  const botaoDaVelocidade = raiz.querySelector('.velocidade')
  const botaoDoSom = raiz.querySelector('.som')

  let velocidade = velocidades[0]
  // a duração de ponta a ponta em 1×; recalculada a cada simulação se depender do horizonte
  let duracao = typeof duracaoMs === 'function' ? duracaoMs(720) : duracaoMs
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
    // o som só sai enquanto o fogo anda nesta régua
    if (!raiz.hidden) som?.definirTocando(tocando())
    botao.classList.toggle('pausar', tocando())
    botao.setAttribute('aria-label', `${tocando() ? 'Pausar' : 'Tocar'} ${nome}`)
  }

  function passo(agora) {
    const dt = agora - ultimo
    ultimo = agora
    const t = Math.min(horizonte, atual + (horizonte * Math.max(0, dt) * velocidade) / duracao)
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

  function atualizarVelocidade() {
    if (!botaoDaVelocidade) return
    const seguinte = proximaVelocidade(velocidade, velocidades)
    botaoDaVelocidade.textContent = rotuloDaVelocidade(velocidade)
    botaoDaVelocidade.title = seguinte > velocidade ? `Acelerar para ${rotuloDaVelocidade(seguinte)}` : `Voltar para ${rotuloDaVelocidade(seguinte)}`
    botaoDaVelocidade.setAttribute('aria-label', `Velocidade: ${rotuloDaVelocidade(velocidade)}. ${botaoDaVelocidade.title}`)
  }
  atualizarVelocidade()

  botao.addEventListener('click', () => {
    movimentoPedido = true
    if (tocando()) pausar()
    else tocar()
  })
  function mostrarSom(ligado) {
    if (!botaoDoSom) return
    botaoDoSom.setAttribute('aria-pressed', String(ligado))
    botaoDoSom.title = ligado ? 'Desligar o som do fogo' : 'Ligar o som do fogo'
  }
  botaoDoSom?.addEventListener('click', () => {
    som.alternar()
    som.definirTocando(!raiz.hidden && tocando())
  })
  som?.assinar(mostrarSom)
  botaoDaVelocidade?.addEventListener('click', () => {
    // muda o ritmo sem parar nem recomeçar: vale a partir do instante em que está
    velocidade = proximaVelocidade(velocidade, velocidades)
    atualizarVelocidade()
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
      if (typeof duracaoMs === 'function') duracao = duracaoMs(horizonte)
      // cada incêndio começa devagar; quem quiser acelera
      velocidade = velocidades[0]
      atualizarVelocidade()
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
      if (!raiz.hidden) som?.definirTocando(false)
      raiz.hidden = true
    },
  }
}
