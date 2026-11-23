// Prepara a reconstituição de um incêndio passado no navegador: busca as
// passagens, o combustível e o relevo da janela, o vento e a chuva da época, e
// entrega tudo ao cálculo (que roda num processo separado, para a tela não travar).

import { carregarJanela } from '../combustivel.js'
import { carregarAltitude } from '../relevo.js'
import { buscarClimaPassado, buscarMataNaData } from './clima_passado.js'
import { FONTES } from './dominio.js'
import { escolherJanela } from './janela.js'
import { agruparObservacoes } from './observacoes.js'
import { desempacotar } from './pacote.js'
import { buscarPassagens, eventoGrande, tempoLimiteDasPassagens } from './passagens.js'
import { CURA_DO_CAPIM } from './reconstituir.js'

const HORA = 3600000

// O cálculo cresce com a área do fogo vezes o número de passagens (uma corrida por
// passagem, duas vezes). Medido em 23/11: o 4273479 (884 ha, 53 passagens; 47 mil)
// leva 7 s e o 4272324 (122.720 ha, 176 passagens; 21,6 milhões) passava de 4 minutos
// sem terminar. Passa de 600 mil, o cálculo leva mais do que a tela deve pedir.
export const LIMITE_DE_CUSTO = 600_000

/** Se o evento é grande demais para reconstituir na tela, o motivo em português; senão, null. */
export function motivoDeEventoPesado(id, areaHa, passagens) {
  if (!(areaHa > 0) || !(passagens > 0) || areaHa * passagens <= LIMITE_DE_CUSTO) return null
  const ha = Math.round(areaHa).toLocaleString('pt-BR')
  return `O evento ${id} é grande demais para reconstituir na tela (${ha} ha em ${passagens} passagens): o cálculo levaria vários minutos. Escolha um evento menor.`
}

/**
 * @param {number|string} id ID do evento no Painel do Fogo
 * @param {object} d
 * @param {object} d.meta metadados da grade de combustível
 * @param {object|null} d.metaRelevo metadados da grade de altitude; sem ela, o terreno é plano
 * @param {string} d.baseCombustivel
 * @param {string} d.baseRelevo
 * @param {number} [d.areaHa] área do evento no catálogo, se se sabe: evento grande ganha aviso e tempo-limite maior
 * @param {number} [d.passagens] número de passagens (observações) no catálogo, se se sabe; com a área, recusa na hora o evento pesado demais
 * @param {object} d.ajustes os de `src/motor/calibracao.json`
 * @param {(entrada: object, etapas: {aoContinua: (parcial: object) => void}) => Promise<object>} d.calcular
 *   roda o cálculo e chama `aoContinua` assim que a corrida contínua (a animação) fica pronta
 * @param {(texto: string) => void} [d.aoProgresso] avisa cada etapa
 * @param {(id: number|string) => Promise<{geometrias: object[], propriedades: object}|null>} [d.buscarCicatriz]
 *   a cicatriz de imagem do evento, se ele é da vitrine; se falhar ou vier vazia, vale a área de influência
 * @param {(id: number|string) => Promise<object|null>} [d.pacote] os dados guardados do evento (passagens,
 *   vento e chuva), se ele é da vitrine; com eles a rede não é usada. Sem eles (ou se falhar), vale a rede
 * @param {(parcial: object) => void} [d.aoContinua] a animação já pode aparecer: recebe o que há até aqui, com
 *   `resultado` só com a fonte e a corrida contínua; as medidas vêm no valor devolvido
 * @returns {Promise<{id: number, observacoes: object[], janela: object, climas: object[],
 *   semRelevo: boolean, resultado: object}>}
 */
export async function prepararReconstituicao(id, d) {
  const aviso = d.aoProgresso ?? (() => {})
  const buscar = d.buscar ?? ((i) => buscarPassagens(i, fetch, { tempoLimiteMs: tempoLimiteDasPassagens(d.areaHa) }))
  const carregarClasses = d.carregarClasses ?? carregarJanela
  const carregarRelevo = d.carregarAltitude ?? carregarAltitude
  const clima = d.clima ?? buscarClimaPassado
  const mataNaData = d.mata ?? buscarMataNaData

  // pelo catálogo, antes de baixar qualquer coisa: o evento pesado é recusado na hora
  const pesado = motivoDeEventoPesado(id, d.areaHa, d.passagens)
  if (pesado) throw new Error(pesado)

  // Evento da vitrine: os dados guardados no site valem mais que a rede. O evento
  // já terminou, o resultado é o mesmo (conferido em montar_pacotes.mjs) e a demo
  // não depende do Censipam nem do Open-Meteo. Pacote ausente ou ilegível: rede.
  let guardado = null
  try {
    const pacote = (await d.pacote?.(id)) ?? null
    if (pacote) {
      aviso('Carregando os dados guardados do evento…')
      guardado = { ...desempacotar(pacote, { curaCapim: CURA_DO_CAPIM }), gerado: pacote.gerado }
    }
  } catch {
    guardado = null
  }

  if (!guardado) {
    aviso(
      eventoGrande(d.areaHa)
        ? `Buscando as passagens no Painel do Fogo. Este evento é grande (${Math.round(d.areaHa).toLocaleString('pt-BR')} ha): pode levar até 1 minuto.`
        : 'Buscando as passagens de satélite no Painel do Fogo…',
    )
  }
  const observacoes = guardado ? agruparObservacoes(guardado.observacoes) : agruparObservacoes(await buscar(id))
  const pesadoDeFato = motivoDeEventoPesado(id, observacoes.at(-1).areaHa, observacoes.length)
  if (pesadoDeFato) throw new Error(pesadoDeFato)
  if (observacoes.length < 3) {
    throw new Error(`O evento ${id} tem menos de 3 observações (${observacoes.length}); não dá para reconstituir.`)
  }
  const { janela, motivo } = escolherJanela(observacoes, d.meta)
  if (!janela) throw new Error(`Evento ${id}: ${motivo}.`)

  aviso('Carregando o combustível e o relevo…')
  const [classes, elevacao] = await Promise.all([
    carregarClasses(d.meta, d.baseCombustivel, janela.col0, janela.lin0, janela.n),
    d.metaRelevo ? carregarRelevo(d.metaRelevo, d.baseRelevo, janela.col0, janela.lin0, janela.n) : null,
  ])

  const inicio = observacoes[0].tempo
  const fim = observacoes.at(-1).tempo
  const { lat, lon } = janela.centro
  let mata
  let climas
  if (guardado) {
    ;({ mata, climas } = guardado)
  } else {
    aviso('Buscando o vento e a chuva da época…')
    mata = await mataNaData({ lat, lon, data: inicio })
    // o motor corre até o dobro do intervalo depois de cada observação
    climas = await clima({ lat, lon, inicio, fim: fim + 24 * HORA }, { curaCapim: CURA_DO_CAPIM, umidadeSerrapilheira: mata.umidade })
  }

  let cicatriz = null
  try {
    cicatriz = (await d.buscarCicatriz?.(id)) ?? null
  } catch {
    cicatriz = null // sem o pacote, a reconstituição segue com a área de influência
  }

  aviso('Calculando como o fogo andou…')
  const base = { id: Number(id), observacoes, janela, climas, mata, guardadoEm: guardado?.gerado ?? null, semRelevo: !elevacao, cicatriz: cicatriz?.propriedades ?? null, cicatrizGeometrias: cicatriz?.geometrias ?? null }
  const resultado = await d.calcular(
    {
      observacoes,
      janela,
      classes,
      elevacao: elevacao ?? undefined,
      climas,
      ajustes: d.ajustes,
      ...(cicatriz ? { cicatriz: cicatriz.geometrias, fonteDaCicatriz: FONTES.SENTINEL2 } : {}),
    },
    { aoContinua: (parcial) => d.aoContinua?.({ ...base, resultado: parcial }) },
  )
  return { ...base, resultado }
}
