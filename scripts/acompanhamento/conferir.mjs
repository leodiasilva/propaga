// Confere as projeções gravadas por registrar.mjs contra as detecções de fogo
// que vieram depois: em quantos casos o fogo novo visto pelos satélites caiu
// dentro da faixa projetada para aquele horizonte.
//
// Para cada projeção (evento e instante), e para cada horizonte (3, 6 e 12 h):
//  - detecções novas: focos do INPE (todos os satélites) e atividade do GOES
//    detectados depois do instante da projeção e até o horizonte, a até 10 km
//    da frente e fora da área que o evento já tinha;
//  - acerto: a célula da detecção (com tolerância de 3 células, cerca de
//    330 m, pela resolução dos satélites) foi alcançada pela projeção até o
//    horizonte, no cenário provável e no pior caso.
//
// Uso: node scripts/acompanhamento/conferir.mjs
// Saída: dados/acompanhamento/conferencia.json e tabela no terminal.

import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { celulasDasGeometrias, centroDasGeometrias } from '../../src/rasterizar.js'

const AQUI = dirname(fileURLToPath(import.meta.url))
const PASTA = join(AQUI, '..', '..', 'dados', 'acompanhamento')
const HORIZONTES = [3, 6, 12]
const RAIO_KM = 10
const TOLERANCIA = 3 // células

const rodadas = readdirSync(PASTA, { withFileTypes: true })
  .filter((d) => d.isDirectory() && existsSync(join(PASTA, d.name, 'rodada.json')))
  .map((d) => ({ pasta: join(PASTA, d.name), ...JSON.parse(readFileSync(join(PASTA, d.name, 'rodada.json'), 'utf8')) }))
  .sort((a, b) => (a.instante < b.instante ? -1 : 1))

// todas as detecções de todas as rodadas, sem repetir
const deteccoes = new Map()
for (const r of rodadas) {
  const ler = (nome) => (existsSync(join(r.pasta, `${nome}.geojson`)) ? JSON.parse(readFileSync(join(r.pasta, `${nome}.geojson`), 'utf8')).features : [])
  for (const f of ler('focos_inpe')) {
    const p = f.properties
    const [lon, lat] = f.geometry.coordinates
    deteccoes.set(`inpe|${p.foco_id ?? `${lon},${lat},${p.data_hora_gmt}`}`, { fonte: `INPE ${p.satelite}`, lon, lat, quando: Date.parse(p.data_hora_gmt) })
  }
  for (const f of ler('goes_atividade')) {
    const { lon, lat } = centroDasGeometrias([f.geometry])
    const quando = Date.parse(f.properties.dt_maxima)
    deteccoes.set(`goes|${lon.toFixed(3)},${lat.toFixed(3)}|${quando}`, { fonte: 'GOES', lon, lat, quando })
  }
}
const lista = [...deteccoes.values()]

function lerEsparso(arquivo, n) {
  const dados = readFileSync(arquivo)
  const k = dados.length / 8
  const indices = new Uint32Array(dados.buffer.slice(dados.byteOffset, dados.byteOffset + k * 4))
  const minutos = new Float32Array(dados.buffer.slice(dados.byteOffset + k * 4, dados.byteOffset + k * 8))
  const grade = new Float32Array(n * n).fill(Infinity)
  for (let j = 0; j < k; j++) grade[indices[j]] = minutos[j]
  return grade
}

/** Menor hora de chegada num raio de TOLERANCIA células. */
function chegadaPerto(grade, n, col, lin) {
  let menor = Infinity
  for (let dl = -TOLERANCIA; dl <= TOLERANCIA; dl++) {
    for (let dc = -TOLERANCIA; dc <= TOLERANCIA; dc++) {
      const c = col + dc
      const l = lin + dl
      if (c < 0 || l < 0 || c >= n || l >= n || dc * dc + dl * dl > TOLERANCIA * TOLERANCIA) continue
      if (grade[l * n + c] < menor) menor = grade[l * n + c]
    }
  }
  return menor
}

// resultados separados para eventos e para alertas de possível novo evento
const novo = () => Object.fromEntries(HORIZONTES.map((h) => [h, { deteccoes: 0, provavel: 0, pior: 0, projecoes: 0 }]))
const porTipo = { evento: novo(), alerta: novo() }
const exemplos = []
let projecoesConferidas = 0
for (const r of rodadas) {
  const t0 = Date.parse(r.instante)
  for (const p of r.projecoes ?? []) {
    const { n } = p.janela
    const nome = `evento_${p.id}`
    if (!existsSync(join(r.pasta, `${nome}.provavel.bin`))) continue
    // só confere quando o horizonte já passou e houve rodada depois dele
    const ultimaRodada = Date.parse(rodadas.at(-1).instante)
    const provavel = lerEsparso(join(r.pasta, `${nome}.provavel.bin`), n)
    const pior = lerEsparso(join(r.pasta, `${nome}.pior.bin`), n)
    const jaQueimado = new Set(celulasDasGeometrias([p.geometria], p.janela).map(({ col, lin }) => lin * n + col))
    projecoesConferidas++
    const totais = porTipo[p.tipo ?? 'evento']
    for (const h of HORIZONTES) {
      if (t0 + h * 3600000 > ultimaRodada) continue
      totais[h].projecoes++
      for (const d of lista) {
        if (!(d.quando > t0 && d.quando <= t0 + h * 3600000)) continue
        const km = Math.hypot((d.lon - p.ponto.lon) * 111.32 * Math.cos((p.ponto.lat * Math.PI) / 180), (d.lat - p.ponto.lat) * 110.57)
        if (km > RAIO_KM) continue
        const col = Math.floor((d.lon - p.janela.oeste) / p.janela.celulaGraus)
        const lin = Math.floor((p.janela.norte - d.lat) / p.janela.celulaGraus)
        if (col < 0 || lin < 0 || col >= n || lin >= n || jaQueimado.has(lin * n + col)) continue
        totais[h].deteccoes++
        const noProvavel = chegadaPerto(provavel, n, col, lin) <= h * 60
        const noPior = chegadaPerto(pior, n, col, lin) <= h * 60
        if (noProvavel) totais[h].provavel++
        if (noPior) totais[h].pior++
        if (noProvavel && km >= 1) exemplos.push({ tipo: p.tipo ?? 'evento', origem: p.id, projecao: r.instante, deteccao: new Date(d.quando).toISOString(), fonte: d.fonte, km: +km.toFixed(2), horizonte: h })
      }
    }
  }
}

console.log(`${rodadas.length} rodadas, ${projecoesConferidas} projeções, ${lista.length} detecções guardadas`)
for (const [tipo, totais] of Object.entries(porTipo)) {
  for (const h of HORIZONTES) {
    const t = totais[h]
    const pct = (x) => (t.deteccoes ? `${Math.round((100 * x) / t.deteccoes)}%` : '-')
    console.log(
      `${tipo}s, em ${h} h: ${t.projecoes} projeções com o horizonte vencido; ${t.deteccoes} detecções novas perto; dentro do provável ${pct(t.provavel)}, dentro do pior caso ${pct(t.pior)}`,
    )
  }
}
writeFileSync(join(PASTA, 'conferencia.json'), JSON.stringify({ quando: new Date().toISOString(), rodadas: rodadas.length, porTipo, exemplos: exemplos.slice(0, 200) }, null, 1))
