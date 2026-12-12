// Regras do envio do aviso, num lugar só: o site confere antes de pedir e o
// serviço de envio (servico-envio/) confere de novo antes de mandar. Funções
// puras, sem dependência, para rodarem igual no navegador e no Worker.

export const CANAIS = ['email', 'whatsapp']
export const TAMANHO_MAXIMO_DO_TEXTO = 4000

/**
 * Trecho que todo aviso do Propaga leva (começo de AVISO_DE_SEGURANCA, em
 * ui/aviso_texto.js; um teste garante que os dois continuam batendo). O serviço
 * só envia texto que o contenha, para não virar disparador de mensagem qualquer.
 */
export const TRECHO_DE_USO = 'Não use para posicionar equipe nem rota de fuga'

export const LIMITE_DO_ASSUNTO = 78
const RETICENCIAS = '…'

/**
 * Assunto do e-mail, igual no botão "E-mail" do site e no serviço de envio:
 * diz que é uma simulação e onde fica o fogo, numa linha só e curta.
 */
export function assuntoDoAviso(lugar = '') {
  const limpo = String(lugar).replace(/\s+/g, ' ').trim()
  const assunto = limpo ? `Simulação de fogo do Propaga: ${limpo}` : 'Simulação de fogo do Propaga'
  const letras = Array.from(assunto)
  return letras.length <= LIMITE_DO_ASSUNTO ? assunto : letras.slice(0, LIMITE_DO_ASSUNTO - 1).join('').trimEnd() + RETICENCIAS
}

/**
 * O assunto tirado do próprio aviso: o lugar do fogo é a segunda linha do texto
 * (src/ui/aviso_texto.js). Texto que não começa como o aviso leva o assunto sem lugar.
 */
export function assuntoDoTexto(texto) {
  const [cabecalho = '', lugar = ''] = String(texto ?? '').split(/\r?\n/)
  return assuntoDoAviso(cabecalho.startsWith('PROPAGA') ? lugar : '')
}

const EMAIL = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)+$/
const SO_SINAIS_DE_TELEFONE = /^[\d\s()+.-]+$/

/**
 * Telefone do Brasil em dígitos, com o 55 na frente: "55" + DDD + número.
 * Aceita com ou sem o 55 e com a pontuação de costume. Devolve null se não for
 * um telefone brasileiro bem formado.
 */
export function telefoneDoBrasil(valor) {
  if (typeof valor !== 'string' || !SO_SINAIS_DE_TELEFONE.test(valor)) return null
  let digitos = valor.replace(/\D/g, '')
  // 10 ou 11 dígitos: DDD e número, sem o 55 (mesmo quando o DDD é 55)
  if (digitos.length === 10 || digitos.length === 11) digitos = `55${digitos}`
  if (digitos.length !== 12 && digitos.length !== 13) return null
  if (!digitos.startsWith('55')) return null
  if (!/^[1-9][1-9]$/.test(digitos.slice(2, 4))) return null
  const numero = digitos.slice(4)
  const celular = numero.length === 9 && numero[0] === '9'
  const fixo = numero.length === 8 && /[2-5]/.test(numero[0])
  return celular || fixo ? digitos : null
}

/**
 * Confere o destino do canal e devolve a forma que segue para o provedor.
 * @returns {{ok: true, destino: string} | {ok: false, erro: string}}
 */
export function validarDestino(canal, destino) {
  if (!CANAIS.includes(canal)) return { ok: false, erro: 'Canal desconhecido: use e-mail ou WhatsApp.' }
  if (typeof destino !== 'string') return { ok: false, erro: 'Informe para quem enviar.' }
  const limpo = destino.trim()
  if (canal === 'email') {
    if (limpo.length > 254 || !EMAIL.test(limpo)) return { ok: false, erro: 'E-mail inválido. Informe um endereço só, como nome@exemplo.com.' }
    return { ok: true, destino: limpo }
  }
  const telefone = telefoneDoBrasil(limpo)
  if (!telefone) return { ok: false, erro: 'Telefone inválido. Informe um número do Brasil com DDD, como (95) 90000-0000.' }
  return { ok: true, destino: telefone }
}

/**
 * Confere o texto: precisa ser o aviso do Propaga, dentro do tamanho.
 * @returns {{ok: true} | {ok: false, erro: string}}
 */
export function validarTexto(texto) {
  if (typeof texto !== 'string' || texto.trim() === '') return { ok: false, erro: 'O aviso está vazio.' }
  if (texto.length > TAMANHO_MAXIMO_DO_TEXTO) return { ok: false, erro: 'O aviso passou do tamanho máximo.' }
  if (!texto.includes(TRECHO_DE_USO)) return { ok: false, erro: 'Só é possível enviar o aviso gerado pelo Propaga, com a linha de aviso de uso.' }
  return { ok: true }
}
