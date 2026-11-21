// Processo de trabalho da calibração. Recebe um lote de casos, prepara cada
// um uma vez só (recorte do combustível, perímetros em células, clima) e
// depois responde a pedidos de avaliação com conjuntos de parâmetros.

import { parentPort, workerData } from 'node:worker_threads'
import { avaliar, classeDaFrente, climaDoCaso, prepararCaso } from './lib.mjs'

const combustivel = {
  meta: workerData.meta,
  grade: new Uint8Array(workerData.grade),
  altitude: workerData.altitude ? new Float32Array(workerData.altitude) : null,
  derrubada: workerData.derrubada ? new Uint16Array(workerData.derrubada) : null,
}
const casos = []

parentPort.on('message', (mensagem) => {
  if (mensagem.tipo === 'casos') {
    const descartados = { semJanela: 0, semClima: 0 }
    for (const linha of mensagem.linhas) {
      const caso = JSON.parse(linha)
      const clima = climaDoCaso(caso)
      if (!clima) {
        descartados.semClima++
        continue
      }
      const preparo = prepararCaso(caso, combustivel)
      if (!preparo) {
        descartados.semJanela++
        continue
      }
      // guarda só o necessário; as geometrias já viraram células
      casos.push({
        caso: { id: caso.id, inicio: caso.inicio, horas: caso.horas, crescimentoHa: caso.crescimentoHa },
        preparo,
        clima,
        classe: classeDaFrente(preparo),
        classesOriginais: preparo.classes,
      })
    }
    parentPort.postMessage({ tipo: 'preparado', casos: casos.length, descartados })
  } else if (mensagem.tipo === 'avaliar') {
    const resultados = casos.map(({ caso, preparo, clima, classe }) => ({
      id: caso.id,
      inicio: caso.inicio,
      horas: caso.horas,
      classe,
      ...avaliar(preparo, clima, caso, mensagem.parametros),
    }))
    parentPort.postMessage({ tipo: 'resultado', pedido: mensagem.pedido, resultados })
  }
})
