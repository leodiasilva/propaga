// Pacote de dados de um evento da vitrine: as passagens do Painel do Fogo, o
// vento e a chuva da época, guardados no próprio site. O evento já terminou, e
// esses dados não mudam; com o pacote, a reconstituição abre mesmo com o
// Censipam e o Open-Meteo fora do ar. Formato e motivo: ADR 0007.
//
// O pacote guarda o mínimo que reproduz o cálculo: as observações (passagens já
// agrupadas), a umidade da mata e as quatro séries horárias, sem as datas
// (a hora cheia seguinte a `inicio`, de hora em hora).

import { climasDoPassado } from './clima_passado.js'

export const VERSAO_DO_PACOTE = 1
const HORA = 3600000

const textoDaHora = (tempo) => new Date(tempo).toISOString().slice(0, 16)

/**
 * Monta o pacote a partir do que a rede devolveu.
 * @param {object} p
 * @param {number} p.id
 * @param {string} p.gerado dia (AAAA-MM-DD) em que os dados foram guardados
 * @param {object[]} p.observacoes passagens agrupadas
 * @param {{dias: number, umidade: number}} p.mata
 * @param {object[]} p.climas lista de `climasDoPassado`
 */
export function empacotar({ id, gerado, observacoes, mata, climas }) {
  if (climas.length === 0) throw new Error('Pacote sem clima')
  climas.forEach((c, i) => {
    if (c.tempo !== climas[0].tempo + i * HORA) throw new Error('O clima tem hora faltando; o pacote guarda só horas seguidas')
  })
  return {
    versao: VERSAO_DO_PACOTE,
    id: Number(id),
    gerado,
    mata: { dias: mata.dias, umidade: mata.umidade },
    clima: {
      inicio: climas[0].tempo,
      vento: climas.map((c) => c.ventoKmh),
      direcao: climas.map((c) => c.ventoDe),
      umidade: climas.map((c) => c.umidadeRelativa),
      temperatura: climas.map((c) => c.temperatura),
    },
    observacoes: observacoes.map((o) => ({ tempo: o.tempo, areaHa: o.areaHa, focos: o.focos, geometria: o.geometria })),
  }
}

/**
 * Devolve o que a rede devolveria: observações, umidade da mata e a lista de climas.
 * @param {object} pacote
 * @param {object} baseDoClima campos que a resposta do clima não traz (cura do capim)
 */
export function desempacotar(pacote, baseDoClima = {}) {
  if (pacote?.versao !== VERSAO_DO_PACOTE) throw new Error('Pacote de dados em formato desconhecido')
  const { clima, mata, observacoes } = pacote
  if (!observacoes?.length || !clima?.vento?.length) throw new Error('Pacote de dados incompleto')
  const horas = clima.vento.length
  const resposta = {
    hourly: {
      time: Array.from({ length: horas }, (_, i) => textoDaHora(clima.inicio + i * HORA)),
      wind_speed_10m: clima.vento,
      wind_direction_10m: clima.direcao,
      relative_humidity_2m: clima.umidade,
      temperature_2m: clima.temperatura,
    },
  }
  return {
    observacoes,
    mata,
    climas: climasDoPassado(resposta, { ...baseDoClima, umidadeSerrapilheira: mata.umidade }),
  }
}

/** "23/11": o dia em que os dados foram guardados, para a ficha. */
export function diaDoPacote(gerado) {
  return `${gerado.slice(8, 10)}/${gerado.slice(5, 7)}`
}
