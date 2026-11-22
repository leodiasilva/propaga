// Roda a reconstituição de um incêndio passado fora da linha principal do
// navegador (as duas leituras a cada passagem e a corrida contínua).

import { reconstituirCompleto } from './reconstituir.js'

self.onmessage = ({ data: { pedido, entrada } }) => {
  try {
    const inicio = performance.now()
    const resultado = reconstituirCompleto(entrada)
    self.postMessage({ pedido, resultado, milissegundos: performance.now() - inicio }, [resultado.continua.chegada.buffer])
  } catch (erro) {
    self.postMessage({ pedido, erro: erro.message })
  }
}
