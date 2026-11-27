// Som de fogo queimando durante a reprodução, gerado no próprio navegador (Web
// Audio): um ronco de ruído filtrado e estalos curtos, sem arquivo de áudio.
// Começa desligado, porque nenhum navegador deixa tocar som sem um clique e
// porque quem abre a demo numa sala não espera barulho; liga-se no botão da régua.

const VOLUME_DO_RONCO = 0.22
// de quanto em quanto tempo vem um estalo, em ms (sorteado dentro do intervalo)
const ESTALO_MS = [40, 300]

/**
 * @param {typeof AudioContext|null} [Contexto] para teste; no navegador, o do próprio navegador
 * @returns {{disponivel: boolean, ligado: boolean, alternar: () => boolean,
 *   definirTocando: (tocando: boolean) => void, assinar: (aoMudar: (ligado: boolean) => void) => void}}
 */
export function criarSomDoFogo(Contexto = globalThis.AudioContext ?? globalThis.webkitAudioContext ?? null) {
  let ctx = null
  let ronco = null
  let ligado = false
  let tocando = false
  let temporizador = null
  const assinantes = []

  /** O ronco: dois segundos de ruído marrom em laço, por um filtro que corta o agudo. */
  function iniciar() {
    ctx = new Contexto()
    const amostras = Math.floor(ctx.sampleRate * 2)
    const buffer = ctx.createBuffer(1, amostras, ctx.sampleRate)
    const dados = buffer.getChannelData(0)
    let ultimo = 0
    for (let i = 0; i < amostras; i++) {
      ultimo = (ultimo + 0.02 * (Math.random() * 2 - 1)) / 1.02
      dados[i] = ultimo * 3.5
    }
    const fonte = ctx.createBufferSource()
    fonte.buffer = buffer
    fonte.loop = true
    const filtro = ctx.createBiquadFilter()
    filtro.type = 'lowpass'
    filtro.frequency.value = 900
    ronco = ctx.createGain()
    ronco.gain.value = 0
    fonte.connect(filtro)
    filtro.connect(ronco)
    ronco.connect(ctx.destination)
    fonte.start()
  }

  /** Um estalo: poucos centésimos de segundo de ruído branco, com ataque seco, numa faixa sorteada. */
  function estalo() {
    const duracao = 0.02 + Math.random() * 0.05
    const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * duracao), ctx.sampleRate)
    const dados = buffer.getChannelData(0)
    for (let i = 0; i < dados.length; i++) dados[i] = (Math.random() * 2 - 1) * (1 - i / dados.length) ** 2
    const fonte = ctx.createBufferSource()
    fonte.buffer = buffer
    const filtro = ctx.createBiquadFilter()
    filtro.type = 'bandpass'
    filtro.frequency.value = 1200 + Math.random() * 3500
    filtro.Q.value = 1.5
    const ganho = ctx.createGain()
    ganho.gain.value = 0.15 + Math.random() * 0.35
    fonte.connect(filtro)
    filtro.connect(ganho)
    ganho.connect(ctx.destination)
    fonte.start()
  }

  function proximoEstalo() {
    if (!(ligado && tocando)) return
    estalo()
    temporizador = setTimeout(proximoEstalo, ESTALO_MS[0] + Math.random() * (ESTALO_MS[1] - ESTALO_MS[0]))
  }

  /** O som só sai quando está ligado E o fogo está andando na tela. */
  function aplicar() {
    clearTimeout(temporizador)
    if (!ctx) return
    const soando = ligado && tocando
    ronco.gain.setTargetAtTime(soando ? VOLUME_DO_RONCO : 0, ctx.currentTime, 0.25)
    if (soando) {
      ctx.resume?.()
      proximoEstalo()
    }
  }

  return {
    disponivel: Boolean(Contexto),
    get ligado() {
      return ligado
    },
    /** Liga ou desliga (chamado pelo clique no botão); devolve o estado novo. */
    alternar() {
      if (!Contexto) return false
      ligado = !ligado
      if (ligado && !ctx) iniciar()
      aplicar()
      for (const aoMudar of assinantes) aoMudar(ligado)
      return ligado
    },
    /** A régua avisa quando o fogo começa e quando para de andar. */
    definirTocando(novo) {
      tocando = Boolean(novo)
      aplicar()
    },
    /** Para os botões das duas réguas mostrarem o mesmo estado. */
    assinar(aoMudar) {
      assinantes.push(aoMudar)
    },
  }
}
