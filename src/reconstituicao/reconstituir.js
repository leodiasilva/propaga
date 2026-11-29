// A reconstituição de um incêndio passado, de ponta a ponta e sem entrada e
// saída: o que a tela e o script de linha de comando chamam. Reúne o domínio,
// a corrida a cada passagem e as medidas.
//
// Duas leituras da mesma corrida (decisão da coordenação do projeto, 22/11):
//   - fogo típico: os ajustes do produto, com a meia-vida que enfraquece o
//     fogo com as horas (descreve o fogo médio, inclusive os que apagam);
//   - fogo livre: os mesmos ajustes sem a meia-vida. A reconstituição escolhe
//     justamente incêndios que continuaram. Na amostra de 300 eventos o real
//     ficou entre as duas leituras em só 11% (medida_agregada.mjs).

import { corridaContinua, corridaPorPassagem, reescalarNoTempo } from './corrida.js'
import { dominioDoEvento } from './dominio.js'
import { medir } from './medidas.js'
import { observacaoDeCadaCelula } from './observado.js'

/** Cura do capim (%) da estação seca; a mesma da tela de projeção (src/main.js). */
export const CURA_DO_CAPIM = 95

/** Cópia dos ajustes do motor sem a meia-vida (`decaimento`). */
export function semDecaimento(ajustes = {}) {
  const { decaimento, ...resto } = ajustes
  return resto
}

/**
 * @param {object} p
 * @param {object[]} p.observacoes de `agruparObservacoes`
 * @param {object} p.janela de `escolherJanela`
 * @param {Uint8Array} p.classes combustível da janela
 * @param {Float32Array} [p.elevacao]
 * @param {object[]} p.climas de `climasDoPassado`, cobrindo o evento
 * @param {object} [p.ajustes] os de `src/motor/calibracao.json`
 * @param {object[]} [p.cicatriz] geometrias da cicatriz de imagem, quando houver
 * @param {{id: string, rotulo: string}} [p.fonteDaCicatriz]
 * @returns {{dominio: object, observada: Int16Array,
 *   leituras: {tipico: object, livre: object}}} cada leitura tem `rotulo`, `segmentos` e `medidas`;
 *   sem meia-vida nos ajustes, as duas são o mesmo objeto
 */
export function reconstituir({ observacoes, janela, classes, elevacao, climas, ajustes = {}, cicatriz = null, fonteDaCicatriz = null }) {
  const dominio = dominioDoEvento({ observacoes, janela, cicatriz, fonteDaCicatriz })
  const observada = observacaoDeCadaCelula(observacoes, janela, dominio)
  const ler = (rotulo, ajustesDaLeitura) => {
    const segmentos = corridaPorPassagem({ observacoes, janela, classes, elevacao, climas, dominio, ajustes: ajustesDaLeitura })
    return { rotulo, segmentos, medidas: medir({ segmentos, observacoes, observada }) }
  }
  // com meia-vida nos ajustes há duas leituras (fogo típico e fogo livre); sem ela, é uma só, o cenário de referência
  const tipico = ler(ajustes.decaimento ? 'Fogo típico' : 'Referência', ajustes)
  const livre = ajustes.decaimento ? ler('Fogo livre', semDecaimento(ajustes)) : tipico
  return { dominio, observada, leituras: { tipico, livre } }
}

/**
 * A leitura sem os vetores da grade (um por segmento, pesados): o que a tela
 * e o relatório precisam, e o que cabe numa mensagem entre processos.
 */
export function resumirLeitura({ rotulo, medidas, segmentos }) {
  return {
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
        horas: (s.ate - s.de) / 3600000,
        novas: s.novas.length,
        alcancadas: s.novas.filter((i) => s.chegada[i] <= limite).length,
        simuladas,
      }
    }),
  }
}

/**
 * A parte da tela que aparece primeiro: a corrida contínua para a animação.
 * Roda sem a meia-vida (o ritmo vem das passagens; com ela a corrida morre no
 * primeiro dia e não preenche o domínio) e o tempo do motor é trocado pelo das
 * passagens. Mesmos parâmetros de `reconstituir`.
 * @returns {{fonte: string, continua: {chegada: Float64Array, extras: object[], inicio: number, horizonteMin: number}}}
 *   `continua.chegada` em minutos desde `continua.inicio` (ms, a primeira observação)
 */
export function reconstituirContinua(entrada) {
  const { observacoes, janela, classes, elevacao, climas, ajustes = {}, cicatriz = null, fonteDaCicatriz = null } = entrada
  const dominio = dominioDoEvento({ observacoes, janela, cicatriz, fonteDaCicatriz })
  const observada = observacaoDeCadaCelula(observacoes, janela, dominio)
  const bruta = corridaContinua({ observacoes, janela, classes, elevacao, climas, dominio, ajustes: semDecaimento(ajustes) })
  const chegada = reescalarNoTempo({ chegada: bruta.chegada, observacoes, observada, dominio })
  const primeira = observacoes.find((o) => o.geometria)
  return {
    fonte: dominio.fonte.rotulo,
    continua: {
      chegada,
      extras: bruta.extras,
      inicio: primeira.tempo,
      horizonteMin: (observacoes.at(-1).tempo - primeira.tempo) / 60000,
    },
  }
}

/**
 * As medidas: as duas leituras a cada passagem, resumidas. É a parte pesada
 * (uma corrida por passagem, duas vezes), por isso vem depois da animação.
 * @returns {{tipico: object, livre: object, igual: boolean}} `igual`: sem meia-vida nos ajustes, as duas leituras são a
 *   mesma e a tela mostra uma só
 */
export function reconstituirMedidas(entrada) {
  const { leituras } = reconstituir(entrada)
  const tipico = resumirLeitura(leituras.tipico)
  const igual = leituras.livre === leituras.tipico
  return { tipico, livre: igual ? tipico : resumirLeitura(leituras.livre), igual }
}

/** Tudo de uma vez: a corrida contínua e as medidas. */
export function reconstituirCompleto(entrada) {
  return { ...reconstituirContinua(entrada), leituras: reconstituirMedidas(entrada) }
}
