// O resumo de Roraima no topo da ficha inicial: quantos eventos de fogo, a área
// somada, os alertas e quantos eventos ativos estão perto de terra indígena,
// unidade de conservação ou localidade. Só conta o que a página já carregou
// (Painel do Fogo e camadas de território); não roda simulação nenhuma.
// Descreve, não ordena o combate. Funções puras, testadas.

import { escapar } from './ficha.js'
import { distanciaKm, lugarMaisProximo, textoDoLugar } from './lista_fogos.js'

/** Até que distância do centro do evento uma área ou localidade conta como "perto". */
export const RAIO_PERTO_KM = 5

const inteiro = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 })
const umaCasa = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 })
const KM_POR_GRAU = 111.32

/** Os anéis de fora e de dentro de um Polygon ou MultiPolygon, polígono a polígono. */
function poligonosDe(geometria) {
  if (geometria?.type === 'Polygon') return [geometria.coordinates]
  if (geometria?.type === 'MultiPolygon') return geometria.coordinates
  return []
}

function dentroDoAnel(ponto, anel) {
  let dentro = false
  for (let i = 0, j = anel.length - 1; i < anel.length; j = i++) {
    const [xi, yi] = anel[i]
    const [xj, yj] = anel[j]
    if (yi > ponto.lat !== yj > ponto.lat && ponto.lon < ((xj - xi) * (ponto.lat - yi)) / (yj - yi) + xi) dentro = !dentro
  }
  return dentro
}

/** Distância em km de um ponto a um trecho, em conta plana (basta para poucos km). */
function distanciaAoTrechoKm(ponto, a, b) {
  const escala = KM_POR_GRAU * Math.cos((ponto.lat * Math.PI) / 180)
  const ax = (a[0] - ponto.lon) * escala
  const ay = (a[1] - ponto.lat) * KM_POR_GRAU
  const bx = (b[0] - ponto.lon) * escala
  const by = (b[1] - ponto.lat) * KM_POR_GRAU
  const dx = bx - ax
  const dy = by - ay
  const comprimento2 = dx * dx + dy * dy
  const t = comprimento2 === 0 ? 0 : Math.max(0, Math.min(1, -(ax * dx + ay * dy) / comprimento2))
  return Math.hypot(ax + t * dx, ay + t * dy)
}

/**
 * O ponto está dentro da área ou a até `raioKm` da borda dela?
 * @param {{lon: number, lat: number}} ponto
 * @param {{type: string, coordinates: any[]}} geometria Polygon ou MultiPolygon
 */
export function pertoDaArea(ponto, geometria, raioKm = RAIO_PERTO_KM) {
  const folga = raioKm / KM_POR_GRAU / Math.max(0.2, Math.cos((ponto.lat * Math.PI) / 180))
  for (const aneis of poligonosDe(geometria)) {
    const fora = aneis[0]
    if (!fora?.length) continue
    // a caixa do polígono, com a folga do raio: descarta quase todos sem medir trecho a trecho
    let oeste = Infinity
    let leste = -Infinity
    let sul = Infinity
    let norte = -Infinity
    for (const [x, y] of fora) {
      if (x < oeste) oeste = x
      if (x > leste) leste = x
      if (y < sul) sul = y
      if (y > norte) norte = y
    }
    if (ponto.lon < oeste - folga || ponto.lon > leste + folga || ponto.lat < sul - folga || ponto.lat > norte + folga) continue
    if (dentroDoAnel(ponto, fora) && !aneis.slice(1).some((buraco) => dentroDoAnel(ponto, buraco))) return true
    for (const anel of aneis) {
      for (let i = 1; i < anel.length; i++) {
        if (distanciaAoTrechoKm(ponto, anel[i - 1], anel[i]) <= raioKm) return true
      }
    }
  }
  return false
}

const pertoDeAlguma = (ponto, feicoes, raioKm) => feicoes.some((f) => pertoDaArea(ponto, f.geometry, raioKm))

/**
 * Os números do estado, a partir dos mesmos fogos da lista.
 * Uma camada de território que não carregou (lista vazia ou ausente) fica como
 * `null` em `perto`: a tela não diz "nenhum" sobre o que não pôde conferir.
 * @param {object} p
 * @param {{id: number|string, ativo: boolean, areaKm2: number, centro: {lon: number, lat: number}|null}[]} p.fogos
 * @param {number} [p.alertas] alertas de possível novo evento
 * @param {object[]} [p.terrasIndigenas] feições GeoJSON
 * @param {object[]} [p.unidadesConservacao]
 * @param {object[]} [p.localidades] pontos, com `properties.nome`
 * @param {number} [p.raioKm]
 */
export function resumoEstadual({ fogos, alertas = 0, terrasIndigenas = [], unidadesConservacao = [], localidades = [], raioKm = RAIO_PERTO_KM }) {
  const validos = (fogos ?? []).filter((f) => Number.isFinite(f.areaKm2))
  const ativos = validos.filter((f) => f.ativo)
  const comCentro = ativos.filter((f) => f.centro)
  const contar = (feicoes, teste) => (feicoes?.length ? comCentro.filter((f) => teste(f.centro, feicoes)).length : null)
  const comLugar = comCentro
    .map((f) => ({ fogo: f, lugar: lugarMaisProximo(f.centro, localidades) }))
    .filter((x) => x.lugar)
  const maior = ativos.reduce((m, f) => (!m || f.areaKm2 > m.areaKm2 ? f : m), null)
  const maisPerto = comLugar.reduce((m, x) => (!m || x.lugar.km < m.lugar.km ? x : m), null)
  return {
    eventos: validos.length,
    ativos: ativos.length,
    emObservacao: validos.length - ativos.length,
    areaKm2: validos.reduce((soma, f) => soma + f.areaKm2, 0),
    alertas,
    raioKm,
    perto: {
      terraIndigena: contar(terrasIndigenas, (c, feicoes) => pertoDeAlguma(c, feicoes, raioKm)),
      unidadeConservacao: contar(unidadesConservacao, (c, feicoes) => pertoDeAlguma(c, feicoes, raioKm)),
      localidade: contar(localidades, (c, feicoes) =>
        feicoes.some((l) => distanciaKm(c, { lon: l.geometry.coordinates[0], lat: l.geometry.coordinates[1] }) <= raioKm),
      ),
    },
    conferir: {
      maiorArea: maior ? { id: maior.id, areaKm2: maior.areaKm2, lugar: lugarMaisProximo(maior.centro, localidades) } : null,
      maisPertoDeLocalidade: maisPerto ? { id: maisPerto.fogo.id, areaKm2: maisPerto.fogo.areaKm2, lugar: maisPerto.lugar } : null,
    },
  }
}

const plural = (n, um, varios) => `${inteiro.format(n)} ${n === 1 ? um : varios}`
const nomeDoFogo = (item) => {
  const lugar = textoDoLugar(item.lugar)
  return lugar ? lugar.charAt(0).toLowerCase() + lugar.slice(1) : `evento ${item.id}`
}

/**
 * O resumo em HTML. Com os fogos vindos de uma cópia ou do retrato publicado
 * com o site (`doCache`), o título troca "agora" pela data e hora dos registros
 * e a nota diz o que aconteceu (os dados ao vivo estão indisponíveis), de quando
 * são os registros e de que fonte: a mesma hora e o mesmo aviso do resto da tela.
 * @param {ReturnType<typeof resumoEstadual>} r
 * @param {{quando?: string, doCache?: boolean, daReserva?: boolean}} [origem] `quando` já formatado, como no aviso do topo
 */
export function htmlResumoEstadual(r, { quando = '', doCache = false, daReserva = false } = {}) {
  if (!r || (r.eventos === 0 && r.alertas === 0)) return ''
  const registros = quando || 'data desconhecida'
  const titulo = doCache ? `Roraima em ${registros}` : 'Roraima agora'
  // sem os dados ao vivo: o que aconteceu, a data dos registros na tela e de onde eles vêm
  const fonte = doCache
    ? `Os dados ao vivo estão indisponíveis. O mapa mostra os registros de ${registros}, da fonte Painel do Fogo (Censipam), ${daReserva ? 'publicados junto com o site' : 'guardados neste navegador'}.`
    : `Painel do Fogo, Censipam${quando ? `, às ${quando}` : ''}.`
  const numeros = [
    `<b>${plural(r.ativos, 'evento de fogo ativo', 'eventos de fogo ativos')}</b>`,
    r.emObservacao > 0 ? `${inteiro.format(r.emObservacao)} em observação` : '',
    r.eventos > 0 ? `<b>${umaCasa.format(r.areaKm2)} km²</b> na soma ${r.eventos === 1 ? 'do evento' : `dos ${inteiro.format(r.eventos)} eventos`}` : '',
    plural(r.alertas, 'alerta de possível novo evento', 'alertas de possível novo evento'),
  ].filter(Boolean)

  // a mesma linha, enxuta, para a largura de celular (o CSS mostra uma ou outra)
  const curto = [
    `<b>${plural(r.ativos, 'ativo', 'ativos')}</b>`,
    r.emObservacao > 0 ? `${inteiro.format(r.emObservacao)} em observação` : '',
    r.eventos > 0 ? `<b>${umaCasa.format(r.areaKm2)} km²</b> somados` : '',
    plural(r.alertas, 'alerta', 'alertas'),
  ].filter(Boolean)

  const linhas = [`<p class="resumo-numeros">${numeros.join(' · ')}</p>`, `<p class="resumo-curto">${curto.join(' · ')}</p>`]
  if (r.ativos > 0) {
    const perto = [
      [r.perto.terraIndigena, 'terra indígena'],
      [r.perto.unidadeConservacao, 'unidade de conservação'],
      [r.perto.localidade, 'localidade'],
    ].filter(([n]) => n !== null)
    if (perto.length > 0) {
      linhas.push(
        `<p class="resumo-detalhe">Ativos com o centro dentro ou a até ${inteiro.format(r.raioKm)} km: ${perto
          .map(([n, nome]) => `${inteiro.format(n)} de ${nome}`)
          .join(' · ')}.</p>`,
      )
    }
    const { maiorArea, maisPertoDeLocalidade } = r.conferir
    const criterios = []
    if (maiorArea) criterios.push(`maior área, ${escapar(nomeDoFogo(maiorArea))} (${umaCasa.format(maiorArea.areaKm2)} km²)`)
    if (maisPertoDeLocalidade && maisPertoDeLocalidade.id !== maiorArea?.id) {
      criterios.push(`mais perto de localidade, ${escapar(nomeDoFogo(maisPertoDeLocalidade))}`)
    } else if (maisPertoDeLocalidade) {
      criterios[0] += ', que também é o mais perto de localidade'
    }
    if (criterios.length > 0) linhas.push(`<p class="resumo-detalhe">Para conferir primeiro: ${criterios.join('; ')}.</p>`)
  }
  // os números ficam à vista; o resto abre no toque, para a ficha não virar um bloco de texto
  const detalhes = linhas.slice(2)
  const mais = detalhes.length > 0 ? `<details class="info"><summary>Mais detalhes</summary>${detalhes.join('')}</details>` : ''
  return `<h3 class="resumo-titulo">${escapar(titulo)} <span class="nota">${escapar(fonte)}</span></h3>${linhas.slice(0, 2).join('')}${mais}`
}
