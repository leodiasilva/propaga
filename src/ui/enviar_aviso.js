// Mandar o aviso por WhatsApp ou por e-mail, sem servidor: o site só monta um
// endereço (`https://wa.me/?text=…` ou `mailto:?subject=…&body=…`) e o abre. Quem
// escolhe o destinatário e aperta "enviar" é a pessoa, no aplicativo dela; o site
// não recebe nem guarda contato de ninguém. Funções puras, testadas.

import { assuntoDoAviso, LIMITE_DO_ASSUNTO } from '../envio_regras.js'

// o assunto do e-mail é regra comum com o serviço de envio (src/envio_regras.js)
export { assuntoDoAviso, LIMITE_DO_ASSUNTO }

export const CANAIS = Object.freeze(['whatsapp', 'email'])

// Tamanho máximo, já codificado, do texto que vai no endereço. No e-mail o
// endereço inteiro fica abaixo de 2 mil caracteres, que é o que programas de
// e-mail antigos no computador ainda aceitam. O wa.me aceita bem mais; o teto
// dele fica abaixo dos 8 mil que servidores costumam aceitar num endereço.
export const LIMITE_CODIFICADO = 1800
export const LIMITE_DO_WHATSAPP = 6000
const RETICENCIAS = '…'

const tamanho = (texto) => encodeURIComponent(texto).length

/** O maior começo de `letras` que, com `sufixo`, cabe em `limite` depois de codificado. */
function maiorComeco(letras, sufixo, limite) {
  let menor = 0
  let maior = letras.length
  while (menor < maior) {
    const meio = Math.ceil((menor + maior) / 2)
    if (tamanho(letras.slice(0, meio).join('') + sufixo) <= limite) menor = meio
    else maior = meio - 1
  }
  return letras.slice(0, menor).join('').trimEnd()
}

/**
 * O texto, encurtado para caber em `limite` caracteres depois de codificado.
 * O corte é feito no texto, antes de codificar e por letra inteira (nunca no
 * meio de um `%C3%A7` nem de um emoji), e é marcado com reticências. O último
 * parágrafo (o aviso de uso e de incerteza) é mantido: corta-se o meio. Quando
 * o começo tem várias linhas, o corte recua até o fim de uma linha inteira,
 * para não deixar frase pela metade na mensagem de quem recebe.
 */
export function encurtarParaEndereco(texto, limite = LIMITE_CODIFICADO) {
  if (tamanho(texto) <= limite) return texto
  const quebra = texto.lastIndexOf('\n\n')
  if (quebra > 0) {
    const fim = `${RETICENCIAS}\n\n${texto.slice(quebra + 2)}`
    if (tamanho(fim) < limite) {
      const antes = texto.slice(0, quebra)
      let comeco = maiorComeco(Array.from(antes), `\n${fim}`, limite)
      const ultimaLinha = comeco.lastIndexOf('\n')
      const noMeioDaLinha = comeco.length < antes.length && antes[comeco.length] !== '\n'
      if (ultimaLinha > 0 && noMeioDaLinha) comeco = comeco.slice(0, ultimaLinha).trimEnd()
      return comeco ? `${comeco}\n${fim}` : fim
    }
  }
  return maiorComeco(Array.from(texto), RETICENCIAS, limite) + RETICENCIAS
}

/** Endereço que abre o WhatsApp com o texto pronto, sem destinatário. */
export function urlDoWhatsApp(texto, limite = LIMITE_DO_WHATSAPP) {
  return `https://wa.me/?text=${encodeURIComponent(encurtarParaEndereco(texto, limite))}`
}

/** Endereço que abre o programa de e-mail com assunto e corpo, sem destinatário. */
export function urlDoEmail(texto, assunto = assuntoDoAviso(), limite = LIMITE_CODIFICADO) {
  // no `mailto:` a quebra de linha é CR LF (RFC 6068); cada uma custa 6 caracteres codificada
  const corpo = encurtarParaEndereco(texto.replace(/\r\n?/g, '\n'), limite - 3 * (texto.match(/\n/g)?.length ?? 0))
  return `mailto:?subject=${encodeURIComponent(assunto)}&body=${encodeURIComponent(corpo.replace(/\n/g, '\r\n'))}`
}

/** O endereço de um canal; null se o canal não existe. */
export function urlDoCanal(canal, texto, { assunto } = {}) {
  if (canal === 'whatsapp') return urlDoWhatsApp(texto)
  if (canal === 'email') return urlDoEmail(texto, assunto)
  return null
}

/** Abre o endereço numa aba nova, sem dar à página aberta acesso a esta. */
function abrirEmNovaAba(url) {
  const link = document.createElement('a')
  link.href = url
  link.target = '_blank'
  link.rel = 'noopener noreferrer'
  link.click()
}

/**
 * O único ponto por onde o aviso sai do site. Hoje abre o aplicativo da pessoa
 * com o texto pronto. Se um dia houver um serviço de envio, é só esta função
 * que muda; o resto do site continua chamando `enviar(canal, texto)`.
 * @param {'whatsapp'|'email'} canal
 * @param {string} texto o aviso, como em src/ui/aviso_texto.js
 * @param {{assunto?: string, abrir?: (url: string) => void}} [opcoes]
 * @returns {boolean} se abriu
 */
export function enviar(canal, texto, { assunto, abrir = abrirEmNovaAba } = {}) {
  const url = texto ? urlDoCanal(canal, texto, { assunto }) : null
  if (!url) return false
  abrir(url)
  return true
}

/**
 * Liga os botões "WhatsApp" e "E-mail" da ficha. Ficam habilitados exatamente
 * quando o botão de referência ("Copiar aviso") está: só com projeção aberta.
 * @param {object} p
 * @param {HTMLButtonElement} p.referencia
 * @param {Record<string, HTMLButtonElement>} p.botoes por canal
 * @param {() => {texto: string, lugar: string}|null} p.aviso o aviso da projeção na tela
 */
export function ligarEnvio({ referencia, botoes, aviso, antes = null }) {
  const espelhar = () => Object.values(botoes).forEach((botao) => (botao.disabled = referencia.disabled))
  new MutationObserver(espelhar).observe(referencia, { attributes: true, attributeFilter: ['disabled'] })
  espelhar()
  for (const [canal, botao] of Object.entries(botoes)) {
    botao.addEventListener('click', () => {
      const atual = aviso()
      if (!atual) return
      // com o serviço de envio ligado, o botão abre o envio direto (WhatsApp pela Evolution API, e-mail pelo Resend)
      if (antes && antes(canal)) return
      enviar(canal, atual.texto, { assunto: assuntoDoAviso(atual.lugar) })
    })
  }
}
