// Painel do Fogo do Censipam: eventos de fogo, frentes e alertas, lidos do
// serviço WFS público (GeoServer), que responde em GeoJSON.

const WFS = 'https://panorama.sipam.gov.br/geoserver/painel_do_fogo/ows'
const CHAVE_DO_CACHE = 'propaga:painel-do-fogo'
// a carga dos eventos pesa cerca de 800 kB; sem resposta nesse tempo, vale a cópia guardada
const TEMPO_LIMITE_MS = 15_000

export const CAMADA = Object.freeze({
  EVENTOS: 'mv_evento_filtro', // eventos ativos e em observação
  FRENTES: 'mv_deteccoes_classificadas', // agrupamentos de detecções, por idade
  ALERTAS: 'mv_alertas_goes_novos_eventos', // possíveis novos eventos (GOES)
})

// FAQ do Painel do Fogo, pergunta 19: 1 = ativo (detecção nas últimas 24 h);
// 2 = em espera ou observação; 3 e 4 = extinto (não vêm nesta camada).
export const STATUS = Object.freeze({ ATIVO: 1, OBSERVACAO: 2 })

// Classe da frente, pela idade da detecção: 3 é a mais recente (poucas horas),
// 1 vai até cerca de 24 h, 0 é mais antiga que isso.
export const CLASSE_FRENTE_24H = 1

/** Endereço da consulta de uma camada dentro de uma caixa [oeste, sul, leste, norte]. */
export function urlDaCamada(camada, caixa) {
  const parametros = new URLSearchParams({
    service: 'WFS',
    version: '2.0.0',
    request: 'GetFeature',
    typeNames: `painel_do_fogo:${camada}`,
    outputFormat: 'application/json',
    srsName: 'EPSG:4326',
    bbox: `${caixa.join(',')},EPSG:4326`,
    count: '3000',
  })
  return `${WFS}?${parametros}`
}

/**
 * Remove das propriedades os campos de lista, que o servidor exporta
 * corrompidos (por exemplo "[Ljava.lang.String;@7e70eaa1").
 */
export function limpar(geojson) {
  return {
    type: 'FeatureCollection',
    features: (geojson.features ?? [])
      .filter((f) => f.geometry)
      .map((f) => ({
        type: 'Feature',
        geometry: f.geometry,
        properties: Object.fromEntries(
          Object.entries(f.properties ?? {}).filter(
            ([, valor]) => !(typeof valor === 'string' && valor.startsWith('[L')),
          ),
        ),
      })),
  }
}

/**
 * Frentes que servem de ignição para um evento: as das últimas 24 horas.
 * Se não houver, devolve só a detecção mais recente e avisa.
 * @returns {{frentes: object[], recentes: boolean, horas: number|null}}
 *   `horas` é a idade da detecção mais nova.
 */
export function frentesDoEvento(frentes, idEvento) {
  const doEvento = frentes.features.filter((f) => f.properties.id_evento === idEvento)
  if (doEvento.length === 0) return { frentes: [], recentes: false, horas: null }
  const horas = Math.min(...doEvento.map((f) => f.properties.intervalo))
  const recentes = doEvento.filter((f) => f.properties.classe >= CLASSE_FRENTE_24H)
  if (recentes.length) return { frentes: recentes, recentes: true, horas }
  const maisNova = doEvento.reduce((a, b) => (a.properties.intervalo <= b.properties.intervalo ? a : b))
  return { frentes: [maisNova], recentes: false, horas }
}

async function buscarCamada(camada, caixa) {
  const resposta = await fetch(urlDaCamada(camada, caixa), { signal: AbortSignal.timeout(TEMPO_LIMITE_MS) })
  if (!resposta.ok) throw new Error(`Censipam respondeu ${resposta.status}`)
  return limpar(await resposta.json())
}

/** A reserva publicada com o site (public/dados/painel_reserva.json), ou null se não houver ou não servir. */
async function lerReserva(url) {
  if (!url) return null
  try {
    const resposta = await fetch(url)
    if (!resposta.ok) return null
    const reserva = await resposta.json()
    return reserva?.eventos?.features && reserva.frentes?.features && reserva.alertas?.features && reserva.quando ? reserva : null
  } catch {
    return null
  }
}

/**
 * Busca eventos, frentes e alertas. Guarda a última resposta no navegador;
 * se o servidor falhar, devolve essa cópia com `doCache: true`.
 * Com `reserva` (o endereço de um retrato dos fogos publicado junto com o site,
 * gravado por scripts/censipam/guardar_painel.mjs), quem abre a demo pela
 * primeira vez com o Censipam fora do ar também vê fogos: entre a cópia do
 * navegador e a reserva vale a mais nova, e a reserva vem com `daReserva: true`.
 */
export async function buscarPainel(caixa, { reserva = null } = {}) {
  try {
    const [eventos, frentes, alertas] = await Promise.all(
      [CAMADA.EVENTOS, CAMADA.FRENTES, CAMADA.ALERTAS].map((camada) => buscarCamada(camada, caixa)),
    )
    const painel = { eventos, frentes, alertas, quando: new Date().toISOString() }
    try {
      localStorage.setItem(CHAVE_DO_CACHE, JSON.stringify(painel))
    } catch {
      // sem espaço ou sem permissão para guardar: segue sem a cópia
    }
    return { ...painel, doCache: false }
  } catch (erro) {
    let copia = null
    try {
      copia = JSON.parse(localStorage.getItem(CHAVE_DO_CACHE))
    } catch {
      // cópia ilegível: trata como ausente
    }
    const guardada = await lerReserva(reserva)
    if (guardada && (!copia || Date.parse(guardada.quando) > Date.parse(copia.quando))) {
      return { ...guardada, doCache: true, daReserva: true }
    }
    if (copia) return { ...copia, doCache: true }
    throw erro
  }
}

// Grade de datas das imagens do Sentinel-2 do painel: polígonos por órbita,
// cada um com a hora da passagem. O mosaico só guarda a imagem mais recente
// (docs/pesquisa/sentinel2-painel-do-fogo.md).
const GRADE_SENTINEL = 'sentinel2_footprint'
const TEMPO_LIMITE_DA_GRADE_MS = 8_000

/**
 * Endereço da consulta à grade de datas num ponto [lon, lat] ou numa caixa
 * [oeste, sul, leste, norte]. Usa o WFS 1.0.0, em que o filtro espera a
 * longitude primeiro; no 2.0.0 a ordem se inverte.
 */
export function urlDaPassagemSentinel(lugar) {
  const [oeste, sul, leste, norte] = lugar
  const forma =
    lugar.length === 2
      ? `POINT(${oeste} ${sul})`
      : `POLYGON((${oeste} ${sul},${leste} ${sul},${leste} ${norte},${oeste} ${norte},${oeste} ${sul}))`
  const parametros = new URLSearchParams({
    service: 'WFS',
    version: '1.0.0',
    request: 'GetFeature',
    typeName: `painel_do_fogo:${GRADE_SENTINEL}`,
    outputFormat: 'application/json',
    propertyName: 'orbita_relativa,dt_passagem',
    cql_filter: `INTERSECTS(geom,${forma})`,
  })
  return `${WFS}?${parametros}`
}

/** Instante (ms) de uma `dt_passagem` da grade, como "20-11-2026 11:27", que vem em GMT-3. */
export function instanteDaPassagem(texto) {
  const partes = /^(\d{2})-(\d{2})-(\d{4}) (\d{2}):(\d{2})$/.exec(texto ?? '')
  if (!partes) return null
  const [dia, mes, ano, hora, minuto] = partes.slice(1).map(Number)
  return Date.UTC(ano, mes - 1, dia, hora + 3, minuto)
}

/** Passagens de uma resposta da grade, da mais nova para a mais antiga: `{quando, orbita}`. */
export function passagensDaGrade(geojson) {
  return (geojson.features ?? [])
    .map((f) => ({ quando: instanteDaPassagem(f.properties?.dt_passagem), orbita: f.properties?.orbita_relativa }))
    .filter((p) => p.quando !== null)
    .sort((a, b) => b.quando - a.quando)
}

/**
 * Passagens do Sentinel-2 cuja imagem cobre o ponto ou a caixa. Lista vazia
 * quer dizer que o painel não tem imagem ali; falha de rede lança erro.
 */
export async function buscarPassagensSentinel(lugar) {
  const resposta = await fetch(urlDaPassagemSentinel(lugar), { signal: AbortSignal.timeout(TEMPO_LIMITE_DA_GRADE_MS) })
  if (!resposta.ok) throw new Error(`Censipam respondeu ${resposta.status}`)
  return passagensDaGrade(await resposta.json())
}

// Focos brutos que o painel recebe (camada `tb_firms`): cada detecção do VIIRS
// e do MODIS, antes de virar evento. Não passam pelo corte de 1 km² nem pela
// máscara de áreas urbanas, e por isso servem para achar os fogos pequenos
// (src/fogos_pequenos.js, docs/pesquisa/fogos-pequenos-e-urbanos.md).
const CAMADA_DETECCOES = 'tb_firms'
// a versão rápida e a definitiva da mesma detecção vêm com a hora a 1 ou 2
// minutos e a posição a até 100 m; dois pixels vizinhos do VIIRS distam 375 m
const MESMA_PASSAGEM_MS = 3 * 60_000
const MESMO_FOCO_M = 150

/**
 * Endereço da consulta às detecções de uma caixa [oeste, sul, leste, norte]
 * a partir de um instante. WFS 1.0.0: no filtro, a longitude vem primeiro.
 */
export function urlDasDeteccoes(caixa, desde) {
  const parametros = new URLSearchParams({
    service: 'WFS',
    version: '1.0.0',
    request: 'GetFeature',
    typeName: `painel_do_fogo:${CAMADA_DETECCOES}`,
    outputFormat: 'application/json',
    propertyName: 'dt_aquisicao,dt_insercao,satelite,confidence,frp,version,geom',
    cql_filter: `BBOX(geom,${caixa.join(',')}) AND dt_aquisicao>='${desde.toISOString().slice(0, 19)}Z'`,
  })
  return `${WFS}?${parametros}`
}

/**
 * Confiança da detecção em três níveis. O VIIRS informa letra ou palavra
 * (low, nominal, high); o MODIS, porcentagem (abaixo de 30 é baixa, de 80 em
 * diante é alta, como no FIRMS).
 * @returns {'baixa'|'normal'|'alta'|null}
 */
export function confiancaDaDeteccao(valor) {
  const texto = String(valor ?? '').trim().toLowerCase()
  if (texto === '') return null
  if (/^\d+$/.test(texto)) return Number(texto) < 30 ? 'baixa' : Number(texto) >= 80 ? 'alta' : 'normal'
  if (texto.startsWith('l')) return 'baixa'
  if (texto.startsWith('n')) return 'normal'
  if (texto.startsWith('h')) return 'alta'
  return null
}

// metros do pixel no nadir: VIIRS (NOAA-20, NOAA-21 e Suomi-NPP) 375 m; MODIS (Aqua e Terra) 1 km
const resolucaoDoSatelite = (nome) => (/^(AQUA|TERRA)/i.test(nome) ? 1000 : /NPP|^NOAA-2\d/i.test(nome) ? 375 : null)

/**
 * Focos da resposta do `tb_firms`, no mesmo formato de `src/focos.js`
 * (`lon`, `lat`, `hora`, `satelite`, `resolucao`, `frp`), mais `confianca` e
 * `rapida` (verdadeiro enquanto só existe a versão de baixa latência). A
 * versão rápida sai quando a definitiva da mesma detecção já chegou.
 */
export function limparDeteccoes(geojson) {
  const focos = (geojson.features ?? [])
    .filter((f) => f.geometry?.type === 'Point')
    .map(({ geometry, properties: p }) => ({
      lon: geometry.coordinates[0],
      lat: geometry.coordinates[1],
      hora: p.dt_aquisicao,
      satelite: p.satelite,
      resolucao: resolucaoDoSatelite(p.satelite ?? ''),
      frp: Number.isFinite(p.frp) ? p.frp : null,
      confianca: confiancaDaDeteccao(p.confidence),
      rapida: /URT/i.test(p.version ?? ''),
    }))
    // as definitivas primeiro: a rápida só entra se não repetir nenhuma delas
    .sort((a, b) => a.rapida - b.rapida || a.hora.localeCompare(b.hora))

  const LADO = 0.002 // quadras de cerca de 220 m
  const quadras = new Map()
  const unicos = []
  for (const foco of focos) {
    const instante = Date.parse(foco.hora)
    const cx = Math.floor(foco.lon / LADO)
    const cy = Math.floor(foco.lat / LADO)
    let repetido = false
    for (let dx = -1; dx <= 1 && !repetido; dx++) {
      for (let dy = -1; dy <= 1 && !repetido; dy++) {
        for (const outro of quadras.get(`${cx + dx}:${cy + dy}`) ?? []) {
          const metros = Math.hypot((outro.foco.lon - foco.lon) * 111_320, (outro.foco.lat - foco.lat) * 110_574)
          if (outro.foco.satelite === foco.satelite && Math.abs(outro.instante - instante) <= MESMA_PASSAGEM_MS && metros <= MESMO_FOCO_M) {
            repetido = true
            break
          }
        }
      }
    }
    if (repetido) continue
    const chave = `${cx}:${cy}`
    if (!quadras.has(chave)) quadras.set(chave, [])
    quadras.get(chave).push({ foco, instante })
    unicos.push(foco)
  }
  return unicos
}

/**
 * Detecções das últimas `horas` dentro da caixa, já limpas. Em Roraima, 48 h
 * pesam cerca de 300 kB na estação seca; falha de rede ou do serviço lança erro.
 */
export async function buscarDeteccoes(caixa, { horas = 48, agora = new Date() } = {}) {
  const desde = new Date(agora.getTime() - horas * 3_600_000)
  const resposta = await fetch(urlDasDeteccoes(caixa, desde), { signal: AbortSignal.timeout(TEMPO_LIMITE_MS) })
  if (!resposta.ok) throw new Error(`Censipam respondeu ${resposta.status}`)
  return limparDeteccoes(await resposta.json())
}
