// Entrada e saída da reconstituição no Node: grade de combustível, passagens e
// clima. As contas ficam em src/reconstituicao/, as mesmas da tela.

import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buscarClimaPassado, buscarMataNaData } from '../../src/reconstituicao/clima_passado.js'
import { escolherJanela } from '../../src/reconstituicao/janela.js'
import { agruparObservacoes } from '../../src/reconstituicao/observacoes.js'
import { buscarPassagens } from '../../src/reconstituicao/passagens.js'
import { CURA_DO_CAPIM, reconstituir } from '../../src/reconstituicao/reconstituir.js'

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const HORA = 3600000

/** Ajustes calibrados que a demo usa. */
export function lerAjustes() {
  return JSON.parse(readFileSync(join(RAIZ, 'src', 'motor', 'calibracao.json'), 'utf8')).ajustes
}

/**
 * Classes e altitudes de uma janela, recortadas da grade global.
 * @param {{meta: {colunas: number}, grade: Uint8Array, altitude: Float32Array|null}} combustivel
 * @param {{col0: number, lin0: number, n: number}} janela
 */
export function recortarJanela({ meta, grade, altitude }, { col0, lin0, n }) {
  const classes = new Uint8Array(n * n)
  const elevacao = altitude ? new Float32Array(n * n) : null
  for (let lin = 0; lin < n; lin++) {
    const origem = (lin0 + lin) * meta.colunas + col0
    classes.set(grade.subarray(origem, origem + n), lin * n)
    if (elevacao) elevacao.set(altitude.subarray(origem, origem + n), lin * n)
  }
  return { classes, elevacao }
}

/**
 * Reconstitui um evento real e mede o acerto.
 * @param {number|string} id ID do evento no Painel do Fogo
 * @param {object} [dependencias] trocáveis nos testes: `buscar`, `clima`, `mata`, `combustivel`, `ajustes`
 */
export async function rodarEvento(id, dependencias = {}) {
  const passagens = await (dependencias.buscar ?? buscarPassagens)(id)
  const observacoes = agruparObservacoes(passagens)
  if (observacoes.length < 3) {
    throw new Error(`Evento ${id} tem menos de 3 observações (${observacoes.length}); não dá para reconstituir`)
  }

  const combustivel = dependencias.combustivel ?? (await import('../calibracao/lib.mjs')).carregarCombustivel()
  const { janela, motivo } = escolherJanela(observacoes, combustivel.meta)
  if (!janela) throw new Error(`Evento ${id}: ${motivo}`)
  const semRelevo = !combustivel.altitude
  const { classes, elevacao } = recortarJanela(combustivel, janela)

  const inicio = observacoes[0].tempo
  const fim = observacoes.at(-1).tempo
  const { lat, lon } = janela.centro
  const mata = await (dependencias.mata ?? buscarMataNaData)({ lat, lon, data: inicio })
  const base = { curaCapim: CURA_DO_CAPIM, umidadeSerrapilheira: mata.umidade }
  // o motor corre até o dobro do intervalo depois de cada observação
  const climas = await (dependencias.clima ?? buscarClimaPassado)({ lat, lon, inicio, fim: fim + 24 * HORA }, base)

  const r = reconstituir({ observacoes, janela, classes, elevacao: elevacao ?? undefined, climas, ajustes: dependencias.ajustes ?? lerAjustes() })
  const resumir = ({ rotulo, medidas, segmentos }) => ({
    rotulo,
    medidas,
    segmentos: segmentos.map((s) => {
      const limite = (s.ate - s.de) / 60000
      let simuladas = 0
      for (let i = 0; i < s.chegada.length; i++) if (s.chegada[i] > 0 && s.chegada[i] <= limite) simuladas++
      return {
        k: s.k,
        de: s.de,
        ate: s.ate,
        horas: (s.ate - s.de) / HORA,
        novas: s.novas.length,
        alcancadas: s.novas.filter((i) => s.chegada[i] <= limite).length,
        simuladas,
      }
    }),
  })
  return {
    id: Number(id),
    fonte: r.dominio.fonte.rotulo,
    observacoes: observacoes.length,
    inicio,
    fim,
    janela: { n: janela.n, centro: janela.centro },
    mata: { diasSemChuva: mata.dias, umidade: mata.umidade },
    avisos: semRelevo ? ['Sem relevo nesta área: terreno tratado como plano'] : [],
    leituras: { tipico: resumir(r.leituras.tipico), livre: resumir(r.leituras.livre) },
  }
}
