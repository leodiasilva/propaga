// Faz a lista da vitrine (public/dados/reconstituicao/vitrine.json) dizer o mesmo
// que a ficha do evento: o número de passagens, as datas de início e de fim e a
// área vêm das observações do pacote (passagens já agrupadas, que são as que o
// cálculo usa), e não da triagem do Sentinel-2, que contava passagens brutas e
// olhava só uma janela do evento. As datas das cenas (antes, depois) não mudam.
//
// Uso:  node scripts/reconstituicao/alinhar_vitrine.mjs        (também roda ao fim de montar_pacotes.mjs)

import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const PASTA = join(RAIZ, 'public', 'dados', 'reconstituicao')
const HORA = 3600000

/** Dia (AAAA-MM-DD) em Boa Vista, UTC-4, de um instante em ms. */
export const diaEmBoaVista = (ms) => new Date(ms - 4 * HORA).toISOString().slice(0, 10)

/** Os campos da lista que vêm das observações de um pacote. */
export function camposDoPacote(pacote) {
  const observacoes = pacote.observacoes
  return {
    inicio: diaEmBoaVista(observacoes[0].tempo),
    fim: diaEmBoaVista(observacoes.at(-1).tempo),
    ha: Math.round(observacoes.at(-1).areaHa),
    passagens: observacoes.length,
  }
}

export function alinharVitrine() {
  const arquivo = join(PASTA, 'vitrine.json')
  const vitrine = JSON.parse(readFileSync(arquivo, 'utf8'))
  for (const evento of vitrine.eventos) {
    const pacote = JSON.parse(readFileSync(join(PASTA, 'pacotes', `${evento.id}.json`), 'utf8'))
    Object.assign(evento, camposDoPacote(pacote))
  }
  writeFileSync(arquivo, JSON.stringify(vitrine)) // minificado, como todo .json de public/dados (src/peso.test.js confere)
  return vitrine
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  for (const e of alinharVitrine().eventos) console.log(`${e.id}: ${e.passagens} passagens, ${e.inicio} a ${e.fim}, ${e.ha} ha`)
}
