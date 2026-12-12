// Envio direto do aviso pela tela (specs/10-envio-do-aviso.md): a pessoa informa
// um telefone ou e-mail e o serviço de envio manda o aviso. Só aparece quando há
// serviço configurado (src/config_envio.js); sem ele, ficam os botões que abrem
// o WhatsApp e o e-mail da própria pessoa. O destino não é guardado no navegador.

import { enviarPeloServico, envioDiretoConfigurado, validarDestino, TEXTO_DE_PRIVACIDADE } from './envio_servico.js'

/** O que muda na tela conforme o canal escolhido. */
export const CAMPOS_DO_CANAL = Object.freeze({
  whatsapp: Object.freeze({ rotulo: 'WhatsApp de quem vai receber', tipo: 'tel', modo: 'tel', exemplo: '(95) 9XXXX-XXXX' }),
  email: Object.freeze({ rotulo: 'E-mail de quem vai receber', tipo: 'email', modo: 'email', exemplo: 'nome@exemplo.com' }),
})

/** A frase que a tela mostra depois de cada tentativa. */
export function mensagemDoEnvio(resultado, canal) {
  if (resultado?.ok) return canal === 'email' ? 'Aviso enviado por e-mail.' : 'Aviso enviado por WhatsApp.'
  return resultado?.mensagem || 'Não foi possível enviar agora. Copie o aviso e envie pelo seu aplicativo.'
}

/**
 * Monta o bloco de envio direto depois do elemento dado. Não faz nada sem
 * serviço configurado.
 * @param {object} p
 * @param {HTMLElement} p.depoisDe o bloco entra logo depois dele
 * @param {HTMLButtonElement} p.referencia o "Copiar aviso": o envio só vale com projeção aberta
 * @param {() => {texto: string, lugar: string}|null} p.aviso o aviso da projeção na tela
 * @param {typeof enviarPeloServico} [p.enviar] trocado nos testes
 */
export function ligarEnvioDireto({ depoisDe, referencia, aviso, enviar = enviarPeloServico, configurado = envioDiretoConfigurado() }) {
  if (!configurado || !depoisDe) return null

  const bloco = document.createElement('details')
  bloco.className = 'envio-direto'
  bloco.innerHTML = `
    <summary>Enviar o aviso direto pelo Propaga</summary>
    <form novalidate>
      <label>Por onde
        <select name="canal">
          <option value="whatsapp">WhatsApp</option>
          <option value="email">E-mail</option>
        </select>
      </label>
      <label><span data-rotulo></span>
        <input name="destino" autocomplete="off" required />
      </label>
      <button class="botao" type="submit">Enviar aviso</button>
    </form>
    <p class="nota" data-estado role="status" aria-live="polite"></p>
    <p class="nota">Envie só para quem precisa receber este aviso. ${TEXTO_DE_PRIVACIDADE}</p>`
  depoisDe.after(bloco)

  const formulario = bloco.querySelector('form')
  const canal = formulario.elements.canal
  const destino = formulario.elements.destino
  const botao = formulario.querySelector('button')
  const rotulo = bloco.querySelector('[data-rotulo]')
  const estado = bloco.querySelector('[data-estado]')

  const ajustarCanal = () => {
    const campos = CAMPOS_DO_CANAL[canal.value]
    rotulo.textContent = campos.rotulo
    destino.type = campos.tipo
    destino.inputMode = campos.modo
    destino.placeholder = campos.exemplo
    destino.value = ''
    estado.textContent = ''
  }
  canal.addEventListener('change', ajustarCanal)
  ajustarCanal()

  const espelhar = () => (botao.disabled = referencia.disabled)
  new MutationObserver(espelhar).observe(referencia, { attributes: true, attributeFilter: ['disabled'] })
  espelhar()

  formulario.addEventListener('submit', async (evento) => {
    evento.preventDefault()
    const atual = aviso()
    if (!atual) return
    const conferido = validarDestino(canal.value, destino.value)
    if (!conferido.ok) {
      estado.textContent = conferido.erro
      return
    }
    botao.disabled = true
    estado.textContent = 'Enviando…'
    const resultado = await enviar({ canal: canal.value, destino: destino.value, texto: atual.texto })
    estado.textContent = mensagemDoEnvio(resultado, canal.value)
    if (resultado.ok) destino.value = ''
    espelhar()
  })

  return bloco
}
