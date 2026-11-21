// Roda os cenários da projeção fora da linha principal do navegador, para a
// tela não travar enquanto o motor calcula.

import { aplicarVariacao, envelope, VARIACOES } from './cenarios.js'
import { simular } from './motor/propagacao.js'

self.onmessage = ({ data }) => {
  const { pedido, grade, climas, ignicao, tempoMaximo, ajustes } = data
  const inicio = performance.now()
  const chegadas = VARIACOES.map(
    (variacao) => simular(grade, aplicarVariacao(climas, variacao), ignicao, { tempoMaximo, ajustes }).chegada,
  )
  const provavel = chegadas[0]
  const piorCaso = envelope(chegadas)
  self.postMessage(
    { pedido, provavel, piorCaso, milissegundos: performance.now() - inicio },
    [provavel.buffer, piorCaso.buffer],
  )
}
