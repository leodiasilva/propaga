// Análise POSTERIOR da avaliação prospectiva (29/11/2026), feita depois de ver
// o resultado publicado e a pedido de uma segunda auditoria externa. Não
// substitui o resultado original (conferir_prospectivo.mjs, regra do commit
// 00474bd): repete a mesma medida e acrescenta variantes da referência.
//
// O que a auditoria apontou no anel do script original, e que aqui se mede:
//  - empates de distância deixavam o anel com mais células que a mancha do motor;
//  - a tolerância de 3 células contava a área que o evento já tinha, onde o
//    anel sempre "alcança" e o motor só alcança perto da frente.
//
// Para cada cenário (provavel, pior) e fonte da detecção (inpe, goes), conta:
//   m: motor, como publicado            o: anel, como publicado
//   s: motor, sem contar a área já queimada na tolerância
//   t: anel de mesmo raio, sem contar a área já queimada
//   e: anel de área exata (empates desfeitos pelo índice da célula), idem
// A comparação corrigida é s contra e.
//
// Uso: node scripts/acompanhamento/conferir_prospectivo_posterior.mjs
// Saída: docs/reproducao/prospectivo_por_projecao.csv (uma linha por projeção
// e horizonte) e contagens no terminal. O resumo com os intervalos sai de
// scripts/reproducao/resumir_prospectivo.mjs, que lê só essa tabela.

import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { celulasDasGeometrias, centroDasGeometrias } from '../../src/rasterizar.js'

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const PASTA = join(RAIZ, 'dados', 'acompanhamento')
const calibracao = JSON.parse(readFileSync(join(RAIZ, 'src', 'motor', 'calibracao.json'), 'utf8'))
const HORIZONTES = [3, 6, 12], RAIO_KM = 10, TOL = 3, DOIS20 = 1048576

const todas = readdirSync(PASTA, { withFileTypes: true })
  .filter((d) => d.isDirectory() && existsSync(join(PASTA, d.name, 'rodada.json')))
  .map((d) => ({ pasta: join(PASTA, d.name), ...JSON.parse(readFileSync(join(PASTA, d.name, 'rodada.json'), 'utf8')) }))
  .sort((a, b) => (a.instante < b.instante ? -1 : 1))
const rodadas = todas.filter((r) => r.versaoDosAjustes === calibracao.data)
const deteccoes = new Map()
for (const r of todas) {
  const ler = (nome) => (existsSync(join(r.pasta, `${nome}.geojson`)) ? JSON.parse(readFileSync(join(r.pasta, `${nome}.geojson`), 'utf8')).features : [])
  for (const f of ler('focos_inpe')) {
    const p = f.properties
    const [lon, lat] = f.geometry.coordinates
    deteccoes.set(`inpe|${p.foco_id ?? `${lon},${lat},${p.data_hora_gmt}`}`, { fonte: 'inpe', sat: p.satelite, lon, lat, quando: Date.parse(p.data_hora_gmt) })
  }
  for (const f of ler('goes_atividade')) {
    const { lon, lat } = centroDasGeometrias([f.geometry])
    const quando = Date.parse(f.properties.dt_maxima)
    deteccoes.set(`goes|${lon.toFixed(3)},${lat.toFixed(3)}|${quando}`, { fonte: 'goes', sat: 'GOES (Censipam)', lon, lat, quando })
  }
}
const lista = [...deteccoes.values()]
lista.forEach((d, i) => (d.i = i))
const ultimaRodada = Date.parse(todas.at(-1).instante)
const porSat = {}
for (const d of lista) porSat[d.sat] = (porSat[d.sat] ?? 0) + 1

function lerEsparso(arquivo, n) {
  const dados = readFileSync(arquivo)
  const k = dados.length / 8
  const indices = new Uint32Array(dados.buffer.slice(dados.byteOffset, dados.byteOffset + k * 4))
  const minutos = new Float32Array(dados.buffer.slice(dados.byteOffset + k * 4, dados.byteOffset + k * 8))
  const grade = new Float32Array(n * n).fill(Infinity)
  for (let j = 0; j < k; j++) grade[indices[j]] = minutos[j]
  return grade
}
function distanciaAte(queimado, n) {
  const d = new Float32Array(n * n).fill(Infinity)
  for (let i = 0; i < d.length; i++) if (queimado[i]) d[i] = 0
  const R2 = Math.SQRT2
  for (let l = 0; l < n; l++) for (let c = 0; c < n; c++) {
    const i = l * n + c
    let v = d[i]
    if (c > 0) v = Math.min(v, d[i - 1] + 1)
    if (l > 0) { v = Math.min(v, d[i - n] + 1); if (c > 0) v = Math.min(v, d[i - n - 1] + R2); if (c < n - 1) v = Math.min(v, d[i - n + 1] + R2) }
    d[i] = v
  }
  for (let l = n - 1; l >= 0; l--) for (let c = n - 1; c >= 0; c--) {
    const i = l * n + c
    let v = d[i]
    if (c < n - 1) v = Math.min(v, d[i + 1] + 1)
    if (l < n - 1) { v = Math.min(v, d[i + n] + 1); if (c < n - 1) v = Math.min(v, d[i + n + 1] + R2); if (c > 0) v = Math.min(v, d[i + n - 1] + R2) }
    d[i] = v
  }
  return d
}
const disco = []
for (let dl = -TOL; dl <= TOL; dl++) for (let dc = -TOL; dc <= TOL; dc++) if (dc * dc + dl * dl <= TOL * TOL) disco.push([dc, dl])

const linhas = []
const pares = new Set() // associações detecção-projeção-horizonte
const usadas = new Set()
let nProj = 0
for (const r of rodadas) {
  const t0 = Date.parse(r.instante)
  for (const p of r.projecoes ?? []) {
    const { n } = p.janela
    const nome = `evento_${p.id}`
    if (!existsSync(join(r.pasta, `${nome}.provavel.bin`))) continue
    const grades = { provavel: lerEsparso(join(r.pasta, `${nome}.provavel.bin`), n), pior: lerEsparso(join(r.pasta, `${nome}.pior.bin`), n) }
    const queimado = new Uint8Array(n * n)
    for (const { col, lin } of celulasDasGeometrias([p.geometria], p.janela)) queimado[lin * n + col] = 1
    let d = null, chaves = null, posto = null
    nProj++
    for (const h of HORIZONTES) {
      if (t0 + h * 3600000 > ultimaRodada) continue
      if (!d) {
        d = distanciaAte(queimado, n)
        let m = 0
        for (let i = 0; i < d.length; i++) if (d[i] > 0 && Number.isFinite(d[i])) m++
        chaves = new Float64Array(m)
        let k = 0
        for (let i = 0; i < d.length; i++) if (d[i] > 0 && Number.isFinite(d[i])) chaves[k++] = Math.round(d[i] * 1024) * DOIS20 + i
        chaves.sort()
        posto = new Int32Array(n * n).fill(2147483647)
        for (let q = 0; q < m; q++) posto[chaves[q] - Math.floor(chaves[q] / DOIS20) * DOIS20] = q
      }
      const linha = { tipo: p.tipo ?? 'evento', id: String(p.id), rodada: r.instante, h, deteccoes: { inpe: 0, goes: 0 } }
      for (const cen of ['provavel', 'pior']) {
        const g = grades[cen]
        let C = 0
        for (let i = 0; i < g.length; i++) if (g[i] <= h * 60 && !queimado[i]) C++
        const raio = C <= 0 ? 0 : C >= chaves.length ? Infinity : d[chaves[C - 1] - Math.floor(chaves[C - 1] / DOIS20) * DOIS20]
        // área que o anel original de fato ocupa (empates incluídos)
        let areaOriginal = 0
        if (C > 0 && raio !== Infinity) { let lo = 0, hi = chaves.length; const lim = (Math.round(raio * 1024) + 1) * DOIS20; while (lo < hi) { const mid = (lo + hi) >> 1; if (chaves[mid] < lim) lo = mid + 1; else hi = mid } areaOriginal = lo } else if (raio === Infinity) areaOriginal = chaves.length
        linha[cen] = { C, raio, areaOriginal, m: { inpe: 0, goes: 0 }, s: { inpe: 0, goes: 0 }, o: { inpe: 0, goes: 0 }, t: { inpe: 0, goes: 0 }, e: { inpe: 0, goes: 0 } }
      }
      for (const det of lista) {
        if (!(det.quando > t0 && det.quando <= t0 + h * 3600000)) continue
        const km = Math.hypot((det.lon - p.ponto.lon) * 111.32 * Math.cos((p.ponto.lat * Math.PI) / 180), (det.lat - p.ponto.lat) * 110.57)
        if (km > RAIO_KM) continue
        const col = Math.floor((det.lon - p.janela.oeste) / p.janela.celulaGraus)
        const lin = Math.floor((p.janela.norte - det.lat) / p.janela.celulaGraus)
        if (col < 0 || lin < 0 || col >= n || lin >= n || queimado[lin * n + col]) continue
        linha.deteccoes[det.fonte]++
        pares.add(`${det.i}|${p.id}|${r.instante}|${h}`)
        usadas.add(det.i)
        for (const cen of ['provavel', 'pior']) {
          const g = grades[cen], x = linha[cen]
          let m = false, s = false, o = false, t = false, e = false
          for (const [dc, dl] of disco) {
            const c = col + dc, l = lin + dl
            if (c < 0 || l < 0 || c >= n || l >= n) continue
            const i = l * n + c
            if (g[i] <= h * 60) { m = true; if (!queimado[i]) s = true }
            if (d[i] <= x.raio) { o = true; if (!queimado[i] && x.C > 0) t = true }
            if (posto[i] < x.C) e = true
          }
          if (m) x.m[det.fonte]++
          if (s) x.s[det.fonte]++
          if (o) x.o[det.fonte]++
          if (t) x.t[det.fonte]++
          if (e) x.e[det.fonte]++
        }
      }
      linhas.push(linha)
    }
  }
}
const V = ['m', 's', 'o', 't', 'e']
const F = ['inpe', 'goes']
const cabecalho = ['tipo', 'evento', 'rodada_utc', 'horas', 'deteccoes_inpe', 'deteccoes_goes']
for (const cen of ['provavel', 'pior']) {
  cabecalho.push(`${cen}_celulas`, `${cen}_celulas_do_anel_original`)
  for (const v of V) for (const f of F) cabecalho.push(`${cen}_${v}_${f}`)
}
const texto = linhas.map((x) => {
  const c = [x.tipo, x.id, x.rodada, x.h, x.deteccoes.inpe, x.deteccoes.goes]
  for (const cen of ['provavel', 'pior']) {
    c.push(x[cen].C, x[cen].areaOriginal)
    for (const v of V) for (const f of F) c.push(x[cen][v][f])
  }
  return c.join(',')
})
writeFileSync(join(RAIZ, 'docs', 'reproducao', 'prospectivo_por_projecao.csv'), [cabecalho.join(','), ...texto, ''].join(String.fromCharCode(10)))
console.log(`${rodadas.length} rodadas, ${nProj} projeções, ${linhas.length} linhas (projeção e horizonte)`)
console.log(`detecções guardadas: ${lista.length}; distintas que entraram na medida: ${usadas.size}; associações detecção-projeção-horizonte: ${pares.size}`)
console.log('detecções guardadas por satélite:', JSON.stringify(porSat))
