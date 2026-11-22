// Roda a reconstituição de um incêndio passado fora da linha principal do
// navegador, em duas etapas: primeiro a corrida contínua (a animação) e depois
// as medidas (as duas leituras a cada passagem), que são a parte pesada.

import { reconstituirContinua, reconstituirMedidas } from './reconstituir.js'

self.onmessage = ({ data: { pedido, entrada } }) => {
  try {
    const inicio = performance.now()
    const continua = reconstituirContinua(entrada)
    self.postMessage({ pedido, etapa: 'continua', resultado: continua, milissegundos: performance.now() - inicio }, [
      continua.continua.chegada.buffer,
    ])
    const medidas = performance.now()
    self.postMessage({ pedido, etapa: 'medidas', leituras: reconstituirMedidas(entrada), milissegundos: performance.now() - medidas })
  } catch (erro) {
    self.postMessage({ pedido, erro: erro.message })
  }
}
