// A lista dos fogos na ficha inicial: achar um incêndio sem caçar no mapa.
// Cada fogo vem com a localidade mais próxima, porque o número do evento não
// diz nada a quem abre a tela pela primeira vez. Funções puras, testadas.

import { escapar } from './ficha.js'

const KM_POR_GRAU = 111.32
const inteiro = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 })
const umaCasa = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 })

/** Distância em km entre dois pontos { lon, lat } próximos (conta plana, que basta para dezenas de km em Roraima). */
export function distanciaKm(a, b) {
  const dLat = (a.lat - b.lat) * KM_POR_GRAU
  const dLon = (a.lon - b.lon) * KM_POR_GRAU * Math.cos((((a.lat + b.lat) / 2) * Math.PI) / 180)
  return Math.hypot(dLat, dLon)
}

/**
 * A localidade mais próxima de um ponto.
 * @param {{lon: number, lat: number}|null} ponto
 * @param {{geometry: {coordinates: number[]}, properties: {nome: string, municipio?: string}}[]} localidades
 * @returns {{nome: string, municipio: string, km: number}|null}
 */
export function lugarMaisProximo(ponto, localidades) {
  if (!ponto || !localidades?.length) return null
  let melhor = null
  for (const { geometry, properties } of localidades) {
    const [lon, lat] = geometry.coordinates
    const km = distanciaKm(ponto, { lon, lat })
    if (!melhor || km < melhor.km) melhor = { nome: properties.nome, municipio: properties.municipio ?? '', km }
  }
  return melhor
}

/** "A 11 km de Vila Central (Cantá)"; o município é o da localidade, não necessariamente o do fogo. */
export function textoDoLugar(lugar) {
  if (!lugar) return ''
  const onde = `${lugar.nome}${lugar.municipio ? ` (${lugar.municipio})` : ''}`
  return lugar.km < 1 ? `Junto de ${onde}` : `A ${inteiro.format(lugar.km)} km de ${onde}`
}

/** "há 5 h", "há 2 dias": há quanto tempo foi a última detecção. */
export function textoDoTempo(instante, agora) {
  const horas = (agora - instante) / 3600_000
  if (!Number.isFinite(horas)) return ''
  if (horas < 1) return 'há menos de 1 h'
  if (horas < 48) return `há ${inteiro.format(horas)} h`
  return `há ${inteiro.format(horas / 24)} dias`
}

/**
 * De onde a projeção de um evento parte e quando ele foi visto pela última vez.
 * A última detecção é a do evento (`ultimaDeteccao`, em ms), a mesma da lista:
 * a camada de frentes do Censipam perde as frentes com mais de 24 h, e a que
 * sobra pode ter dias. Sem frente das últimas 24 h, o fogo pode já ter apagado
 * e a projeção parte de uma frente antiga: a ficha avisa.
 * @param {object} p
 * @param {number|null} p.horasDaFrente idade da frente mais nova do evento, em horas; null sem frente
 * @param {boolean} p.recentes há frente das últimas 24 h
 * @param {number} p.ultimaDeteccao instante da última detecção do evento, em ms
 * @param {number} p.agora
 * @param {number} [p.idadeDaCopiaH] horas desde que a cópia guardada do painel foi tirada
 * @returns {{nota: string, alerta: string}}
 */
export function textoDaFrente({ horasDaFrente, recentes, ultimaDeteccao, agora, idadeDaCopiaH = 0 }) {
  const frenteH = horasDaFrente === null || horasDaFrente === undefined ? null : horasDaFrente + idadeDaCopiaH
  const daFrente = frenteH === null ? '' : textoDoTempo(agora - frenteH * 3600_000, agora)
  const visto = textoDoTempo(ultimaDeteccao, agora) || daFrente
  const ultima = visto ? `última detecção ${visto}` : 'sem detecção datada'
  if (frenteH === null) {
    return { nota: `${ultima} · sem frente registrada`, alerta: 'Sem frente de fogo registrada: a projeção parte do perímetro inteiro do evento.' }
  }
  if (recentes && frenteH <= 24) return { nota: ultima, alerta: '' }
  return {
    nota: `${ultima} · sem frente nas últimas 24 h`,
    alerta: `Sem frente de fogo nas últimas 24 horas: este fogo pode já estar apagado. A projeção parte da última frente registrada, de ${daFrente}.`,
  }
}

/**
 * Os fogos na ordem da lista: os ativos primeiro e, entre eles, os maiores.
 * @param {{id: number|string, ativo: boolean, areaKm2: number, dias: number, ultima: number,
 *   centro: {lon: number, lat: number}|null}[]} fogos
 * @param {object[]} localidades
 */
export function fogosParaLista(fogos, localidades) {
  return fogos
    .map((f) => ({ ...f, lugar: lugarMaisProximo(f.centro, localidades) }))
    .sort((a, b) => Number(b.ativo) - Number(a.ativo) || b.areaKm2 - a.areaKm2)
}

const duracao = (dias) => (dias >= 2 ? `há ${inteiro.format(dias)} dias` : dias >= 1 ? 'há 1 dia' : 'há menos de 1 dia')

/**
 * Os primeiros `maximo` fogos, cada um num botão, e um botão para ver os demais.
 * @param {ReturnType<typeof fogosParaLista>} lista
 * @param {{agora: number, maximo?: number}} opcoes
 */
export function htmlListaDeFogos(lista, { agora, maximo = lista.length }) {
  if (lista.length === 0) return '<li class="vazio">Nenhum evento de fogo em Roraima agora. Clique num ponto do mapa para simular um.</li>'
  const itens = lista.slice(0, maximo).map((f) => {
    const titulo = textoDoLugar(f.lugar) || `Evento ${f.id}`
    const visto = textoDoTempo(f.ultima, agora)
    const partes = [`${umaCasa.format(f.areaKm2)} km²`, f.ativo ? `ativo ${duracao(f.dias)}` : 'em observação', visto ? `visto ${visto}` : '']
    return `<li><button type="button" class="evento-da-lista" data-id="${escapar(f.id)}">
      <b>${escapar(titulo)}</b>
      <span>${escapar(partes.filter(Boolean).join(' · '))}</span></button></li>`
  })
  const resto = lista.length - maximo
  if (resto > 0) {
    itens.push(`<li><button type="button" class="mais-fogos">Ver mais ${resto} ${resto === 1 ? 'fogo' : 'fogos'}</button></li>`)
  }
  return itens.join('')
}
