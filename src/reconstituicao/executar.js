// Prepara a reconstituição de um incêndio passado no navegador: busca as
// passagens, o combustível e o relevo da janela, o vento e a chuva da época, e
// entrega tudo ao cálculo (que roda num processo separado, para a tela não travar).

import { carregarJanela } from '../combustivel.js'
import { carregarAltitude } from '../relevo.js'
import { buscarClimaPassado, buscarMataNaData } from './clima_passado.js'
import { FONTES } from './dominio.js'
import { escolherJanela } from './janela.js'
import { agruparObservacoes } from './observacoes.js'
import { buscarPassagens } from './passagens.js'
import { CURA_DO_CAPIM } from './reconstituir.js'

const HORA = 3600000

/**
 * @param {number|string} id ID do evento no Painel do Fogo
 * @param {object} d
 * @param {object} d.meta metadados da grade de combustível
 * @param {object|null} d.metaRelevo metadados da grade de altitude; sem ela, o terreno é plano
 * @param {string} d.baseCombustivel
 * @param {string} d.baseRelevo
 * @param {object} d.ajustes os de `src/motor/calibracao.json`
 * @param {(entrada: object, etapas: {aoContinua: (parcial: object) => void}) => Promise<object>} d.calcular
 *   roda o cálculo e chama `aoContinua` assim que a corrida contínua (a animação) fica pronta
 * @param {(texto: string) => void} [d.aoProgresso] avisa cada etapa
 * @param {(id: number|string) => Promise<{geometrias: object[], propriedades: object}|null>} [d.buscarCicatriz]
 *   a cicatriz de imagem do evento, se ele é da vitrine; se falhar ou vier vazia, vale a área de influência
 * @param {(parcial: object) => void} [d.aoContinua] a animação já pode aparecer: recebe o que há até aqui, com
 *   `resultado` só com a fonte e a corrida contínua; as medidas vêm no valor devolvido
 * @returns {Promise<{id: number, observacoes: object[], janela: object, climas: object[],
 *   semRelevo: boolean, resultado: object}>}
 */
export async function prepararReconstituicao(id, d) {
  const aviso = d.aoProgresso ?? (() => {})
  const buscar = d.buscar ?? buscarPassagens
  const carregarClasses = d.carregarClasses ?? carregarJanela
  const carregarRelevo = d.carregarAltitude ?? carregarAltitude
  const clima = d.clima ?? buscarClimaPassado
  const mataNaData = d.mata ?? buscarMataNaData

  aviso('Buscando as passagens de satélite no Painel do Fogo…')
  const observacoes = agruparObservacoes(await buscar(id))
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

  aviso('Buscando o vento e a chuva da época…')
  const inicio = observacoes[0].tempo
  const fim = observacoes.at(-1).tempo
  const { lat, lon } = janela.centro
  const mata = await mataNaData({ lat, lon, data: inicio })
  // o motor corre até o dobro do intervalo depois de cada observação
  const climas = await clima({ lat, lon, inicio, fim: fim + 24 * HORA }, { curaCapim: CURA_DO_CAPIM, umidadeSerrapilheira: mata.umidade })

  let cicatriz = null
  try {
    cicatriz = (await d.buscarCicatriz?.(id)) ?? null
  } catch {
    cicatriz = null // sem o pacote, a reconstituição segue com a área de influência
  }

  aviso('Calculando como o fogo andou…')
  const base = { id: Number(id), observacoes, janela, climas, mata, semRelevo: !elevacao, cicatriz: cicatriz?.propriedades ?? null, cicatrizGeometrias: cicatriz?.geometrias ?? null }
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
