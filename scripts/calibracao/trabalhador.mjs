// Processo de trabalho da calibração. Recebe um lote de casos, prepara cada
// um uma vez só (recorte do combustível, perímetros em células, clima) e
// depois responde a pedidos de avaliação com conjuntos de parâmetros.

import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parentPort, workerData } from 'node:worker_threads'
import { avaliar, carregarLinhas, classeDaFrente, climaDoCaso, prepararCaso } from './lib.mjs'

const combustivel = {
  meta: workerData.meta,
  grade: new Uint8Array(workerData.grade),
  altitude: workerData.altitude ? new Float32Array(workerData.altitude) : null,
  derrubada: workerData.derrubada ? new Uint16Array(workerData.derrubada) : null,
  queimadas: workerData.queimadas ? new Uint8Array(workerData.queimadas) : null,
  camadasQueimadas: workerData.camadasQueimadas ?? 0,
  // estradas e rios: cada processo lê os seus (poucos MB)
  linhas: carregarLinhas(),
}
const casos = []

// dias sem chuva do INPE no local e no dia de cada caso (scripts/calibracao/dias_sem_chuva.py)
const TABELA = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'dados', 'trabalho', 'dias_sem_chuva_casos.json')
const DIAS_SEM_CHUVA = existsSync(TABELA) ? JSON.parse(readFileSync(TABELA, 'utf8')) : null
// cura do capim pelo NDVI do MODIS no local de cada caso (scripts/calibracao/cura_ndvi.mjs)
const TABELA_CURA = join(dirname(TABELA), 'cura_casos.json')
const CURA = existsSync(TABELA_CURA) ? JSON.parse(readFileSync(TABELA_CURA, 'utf8')) : null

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
        caso: {
          id: caso.id,
          inicio: caso.inicio,
          horas: caso.horas,
          crescimentoHa: caso.crescimentoHa,
          diasSemChuva: DIAS_SEM_CHUVA?.[caso.id] ?? null,
          cura: CURA?.[caso.id] ?? null,
        },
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
      queima: preparo.queimaAoRedor,
      cura: caso.cura,
      ...avaliar(preparo, clima, caso, mensagem.parametros),
    }))
    parentPort.postMessage({ tipo: 'resultado', pedido: mensagem.pedido, resultados })
  }
})
