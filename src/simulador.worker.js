// Roda os cenários da projeção fora da linha principal do navegador, para a
// tela não travar enquanto o motor calcula.

import { ajustesDaVariacao, aplicarVariacao, envelope, VARIACOES } from './cenarios.js'
import { simular } from './motor/propagacao.js'
// ajustes medidos na calibração com incêndios reais (scripts/calibracao/calibrar.mjs)
import calibracao from './motor/calibracao.json'

self.onmessage = ({ data }) => {
  const { pedido, grade, climas, ignicao, tempoMaximo, ajustes = calibracao.ajustes } = data
  const inicio = performance.now()
  const chegadas = VARIACOES.map(
    (variacao) =>
      simular(grade, aplicarVariacao(climas, variacao), ignicao, {
        tempoMaximo,
        ajustes: ajustesDaVariacao(ajustes, variacao),
      }).chegada,
  )
  const provavel = chegadas[0]
  const piorCaso = envelope(chegadas)
  self.postMessage(
    { pedido, provavel, piorCaso, milissegundos: performance.now() - inicio },
    [provavel.buffer, piorCaso.buffer],
  )
}
