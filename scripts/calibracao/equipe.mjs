// Distribui os casos de calibração entre processos de trabalho e devolve uma
// função que avalia um conjunto de parâmetros em todos eles, em paralelo.

import { createReadStream } from 'node:fs'
import { availableParallelism } from 'node:os'
import { dirname, join } from 'node:path'
import { createInterface } from 'node:readline'
import { fileURLToPath } from 'node:url'
import { Worker } from 'node:worker_threads'
import { carregarCombustivel } from './lib.mjs'

const AQUI = dirname(fileURLToPath(import.meta.url))
const CASOS = join(AQUI, '..', '..', 'dados', 'trabalho', 'casos.ndjson')

/** Número pseudoaleatório estável entre 0 e 1 a partir de um texto. */
function sorteio(texto) {
  let h = 2166136261
  for (let i = 0; i < texto.length; i++) h = Math.imul(h ^ texto.charCodeAt(i), 16777619)
  return ((h >>> 0) % 100000) / 100000
}

/**
 * Lê os casos do período pedido, sorteia uma fração deles de forma repetível
 * e os entrega aos processos de trabalho.
 * @param {{de?: string, ate?: string, fracao?: number, maxHoras?: number, processos?: number}} opcoes
 *   `de` e `ate` são datas ISO (o caso entra se inicio >= de e inicio < ate).
 */
export async function montarEquipe({ de = '0000', ate = '9999', fracao = 1, maxHoras = Infinity, processos } = {}) {
  const n = processos ?? Math.max(1, availableParallelism() - 2)
  const { meta, grade, altitude, derrubada, queimadas, camadasQueimadas } = carregarCombustivel()
  const compartilhada = new SharedArrayBuffer(grade.length)
  new Uint8Array(compartilhada).set(grade)
  let derrubadaCompartilhada = null
  if (derrubada) {
    derrubadaCompartilhada = new SharedArrayBuffer(derrubada.byteLength)
    new Uint16Array(derrubadaCompartilhada).set(derrubada)
  }
  let queimadasCompartilhada = null
  if (queimadas) {
    queimadasCompartilhada = new SharedArrayBuffer(queimadas.byteLength)
    new Uint8Array(queimadasCompartilhada).set(queimadas)
  }
  let altitudeCompartilhada = null
  if (altitude) {
    altitudeCompartilhada = new SharedArrayBuffer(altitude.byteLength)
    new Float32Array(altitudeCompartilhada).set(altitude)
  }

  const lotes = Array.from({ length: n }, () => [])
  let escolhidos = 0
  const leitor = createInterface({ input: createReadStream(CASOS), crlfDelay: Infinity })
  for await (const linha of leitor) {
    if (!linha) continue
    // lê só o começo da linha para filtrar, sem interpretar as geometrias
    const id = linha.slice(7, linha.indexOf('"', 7))
    const inicio = linha.match(/"inicio":"([^"]+)"/)[1]
    const horas = Number(linha.match(/"horas":([0-9.]+)/)[1])
    if (inicio < de || inicio >= ate || horas > maxHoras || sorteio(id) >= fracao) continue
    lotes[escolhidos++ % n].push(linha)
  }

  const trabalhadores = lotes.map(
    () =>
      new Worker(join(AQUI, 'trabalhador.mjs'), {
        workerData: {
          meta,
          grade: compartilhada,
          altitude: altitudeCompartilhada,
          derrubada: derrubadaCompartilhada,
          queimadas: queimadasCompartilhada,
          camadasQueimadas,
        },
      }),
  )
  const resposta = (trabalhador, tipo) =>
    new Promise((ok, falha) => {
      const ouvir = (m) => {
        if (m.tipo !== tipo) return
        trabalhador.off('message', ouvir)
        ok(m)
      }
      trabalhador.on('message', ouvir)
      trabalhador.once('error', falha)
    })

  const preparados = await Promise.all(
    trabalhadores.map((t, i) => {
      const espera = resposta(t, 'preparado')
      t.postMessage({ tipo: 'casos', linhas: lotes[i] })
      return espera
    }),
  )
  const total = preparados.reduce((s, p) => s + p.casos, 0)
  const descartados = preparados.reduce(
    (s, p) => ({ semJanela: s.semJanela + p.descartados.semJanela, semClima: s.semClima + p.descartados.semClima }),
    { semJanela: 0, semClima: 0 },
  )

  let pedido = 0
  return {
    escolhidos,
    total,
    descartados,
    processos: n,
    /** Avalia um conjunto de parâmetros em todos os casos. */
    async avaliar(parametros) {
      const meu = ++pedido
      const partes = await Promise.all(
        trabalhadores.map((t) => {
          const espera = resposta(t, 'resultado')
          t.postMessage({ tipo: 'avaliar', pedido: meu, parametros })
          return espera
        }),
      )
      return partes.flatMap((p) => p.resultados)
    },
    async encerrar() {
      await Promise.all(trabalhadores.map((t) => t.terminate()))
    },
  }
}

const mediana = (valores) => {
  if (valores.length === 0) return null
  const v = [...valores].sort((a, b) => a - b)
  return v[Math.floor(v.length / 2)]
}

/** Resume os resultados de uma avaliação em números comparáveis. */
export function resumir(resultados, celula = 111) {
  const cresceu = resultados.filter((r) => r.avancoObs >= celula)
  const parado = resultados.filter((r) => r.avancoObs < celula)
  const razoes = cresceu.map((r) => Math.max(r.avancoSim, celula / 2) / r.avancoObs)
  const errosLog = razoes.map((r) => Math.abs(Math.log(r)))
  const dentroDoDobro = razoes.filter((r) => r >= 0.5 && r <= 2).length
  return {
    casos: resultados.length,
    comCrescimento: cresceu.length,
    // 1 = acerta o avanço; 2 = simula o dobro; 0,5 = simula a metade
    razaoMediana: mediana(razoes),
    erroLogMediano: mediana(errosLog),
    dentroDoDobro: cresceu.length ? dentroDoDobro / cresceu.length : null,
    sorensenMediano: mediana(cresceu.map((r) => r.sorensen)),
    erroDirecaoMediano: mediana(cresceu.filter((r) => r.erroDirecao !== null).map((r) => r.erroDirecao)),
    avancoObsMediano: mediana(cresceu.map((r) => r.avancoObs)),
    avancoSimMediano: mediana(cresceu.map((r) => r.avancoSim)),
    naBorda: resultados.filter((r) => r.bateuNaBorda).length,
    // nos casos em que o evento não cresceu, quanto o modelo avançou assim mesmo
    semCrescimento: parado.length,
    avancoFalsoMediano: mediana(parado.map((r) => r.avancoSim)),
  }
}
