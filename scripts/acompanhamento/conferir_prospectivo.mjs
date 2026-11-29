// Avaliação prospectiva das projeções gravadas por registrar.mjs, pela regra
// fixada antes de medir (docs/pesquisa/acompanhamento-ao-vivo.md, 29/11/2026).
//
// A medida é a do conferir.mjs (22/11), sem mudança: a detecção nova está
// "dentro" se a projeção alcança, até o horizonte, alguma célula a até 3
// células dela. Este script acrescenta:
//  - só as rodadas feitas com os ajustes adotados (versaoDosAjustes);
//  - a área projetada, que é o custo da cobertura;
//  - a referência sem modelo: um anel de mesma área em volta do que o evento
//    já tinha, crescendo igual para todos os lados;
//  - o intervalo de 95% por reamostragem dos eventos.
//
// Uso: node scripts/acompanhamento/conferir_prospectivo.mjs
// Saída: dados/acompanhamento/conferencia_prospectiva.json e tabela no terminal.

import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { celulasDasGeometrias, centroDasGeometrias } from '../../src/rasterizar.js'

const AQUI = dirname(fileURLToPath(import.meta.url))
const PASTA = join(AQUI, '..', '..', 'dados', 'acompanhamento')
const calibracao = JSON.parse(readFileSync(join(AQUI, '..', '..', 'src', 'motor', 'calibracao.json'), 'utf8'))
const HORIZONTES = [3, 6, 12]
const RAIO_KM = 10
const TOLERANCIA = 3 // células
const REAMOSTRAGENS = 4000

const todas = readdirSync(PASTA, { withFileTypes: true })
  .filter((d) => d.isDirectory() && existsSync(join(PASTA, d.name, 'rodada.json')))
  .map((d) => ({ pasta: join(PASTA, d.name), ...JSON.parse(readFileSync(join(PASTA, d.name, 'rodada.json'), 'utf8')) }))
  .sort((a, b) => (a.instante < b.instante ? -1 : 1))
const rodadas = todas.filter((r) => r.versaoDosAjustes === calibracao.data)

// as detecções vêm de todas as rodadas (também das anteriores), sem repetir
const deteccoes = new Map()
for (const r of todas) {
  const ler = (nome) => (existsSync(join(r.pasta, `${nome}.geojson`)) ? JSON.parse(readFileSync(join(r.pasta, `${nome}.geojson`), 'utf8')).features : [])
  for (const f of ler('focos_inpe')) {
    const p = f.properties
    const [lon, lat] = f.geometry.coordinates
    deteccoes.set(`inpe|${p.foco_id ?? `${lon},${lat},${p.data_hora_gmt}`}`, { lon, lat, quando: Date.parse(p.data_hora_gmt) })
  }
  for (const f of ler('goes_atividade')) {
    const { lon, lat } = centroDasGeometrias([f.geometry])
    const quando = Date.parse(f.properties.dt_maxima)
    deteccoes.set(`goes|${lon.toFixed(3)},${lat.toFixed(3)}|${quando}`, { lon, lat, quando })
  }
}
const lista = [...deteccoes.values()]
const ultimaRodada = Date.parse(todas.at(-1).instante)

function lerEsparso(arquivo, n) {
  const dados = readFileSync(arquivo)
  const k = dados.length / 8
  const indices = new Uint32Array(dados.buffer.slice(dados.byteOffset, dados.byteOffset + k * 4))
  const minutos = new Float32Array(dados.buffer.slice(dados.byteOffset + k * 4, dados.byteOffset + k * 8))
  const grade = new Float32Array(n * n).fill(Infinity)
  for (let j = 0; j < k; j++) grade[indices[j]] = minutos[j]
  return grade
}

/** Menor valor da grade num raio de TOLERANCIA células. */
function menorPerto(grade, n, col, lin) {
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

/**
 * Distância (em células) de cada célula até a área que o evento já tinha.
 * Transformada de distância em duas passadas (pesos 1 e raiz de 2), que basta
 * para ordenar as células de dentro para fora.
 */
function distanciaAte(jaQueimado, n) {
  const d = new Float32Array(n * n).fill(Infinity)
  for (const i of jaQueimado) d[i] = 0
  const R2 = Math.SQRT2
  for (let l = 0; l < n; l++) {
    for (let c = 0; c < n; c++) {
      const i = l * n + c
      let v = d[i]
      if (c > 0) v = Math.min(v, d[i - 1] + 1)
      if (l > 0) {
        v = Math.min(v, d[i - n] + 1)
        if (c > 0) v = Math.min(v, d[i - n - 1] + R2)
        if (c < n - 1) v = Math.min(v, d[i - n + 1] + R2)
      }
      d[i] = v
    }
  }
  for (let l = n - 1; l >= 0; l--) {
    for (let c = n - 1; c >= 0; c--) {
      const i = l * n + c
      let v = d[i]
      if (c < n - 1) v = Math.min(v, d[i + 1] + 1)
      if (l < n - 1) {
        v = Math.min(v, d[i + n] + 1)
        if (c < n - 1) v = Math.min(v, d[i + n + 1] + R2)
        if (c > 0) v = Math.min(v, d[i + n - 1] + R2)
      }
      d[i] = v
    }
  }
  return d
}

/** Distâncias das células de fora da área já queimada, em ordem crescente. */
function distanciasDeFora(distancias) {
  const fora = []
  for (let i = 0; i < distancias.length; i++) if (distancias[i] > 0 && Number.isFinite(distancias[i])) fora.push(distancias[i])
  return Float32Array.from(fora).sort()
}

/** Raio (em células) do anel com `celulas` células novas em volta da área já queimada. */
const raioDoAnel = (fora, celulas) => (celulas <= 0 ? 0 : celulas >= fora.length ? Infinity : fora[celulas - 1])

// uma linha por projeção e horizonte: detecções novas e quantas cada cenário e cada anel cobriram
const linhas = []
for (const r of rodadas) {
  const t0 = Date.parse(r.instante)
  for (const p of r.projecoes ?? []) {
    const { n } = p.janela
    const nome = `evento_${p.id}`
    if (!existsSync(join(r.pasta, `${nome}.provavel.bin`))) continue
    const provavel = lerEsparso(join(r.pasta, `${nome}.provavel.bin`), n)
    const pior = lerEsparso(join(r.pasta, `${nome}.pior.bin`), n)
    const jaQueimado = new Set(celulasDasGeometrias([p.geometria], p.janela).map(({ col, lin }) => lin * n + col))
    let distancias = null
    let fora = null
    for (const h of HORIZONTES) {
      if (t0 + h * 3600000 > ultimaRodada) continue
      const novas = (grade) => {
        let k = 0
        for (let i = 0; i < grade.length; i++) if (grade[i] <= h * 60 && !jaQueimado.has(i)) k++
        return k
      }
      const celulasProvavel = novas(provavel)
      const celulasPior = novas(pior)
      distancias ??= distanciaAte(jaQueimado, n)
      fora ??= distanciasDeFora(distancias)
      const raioProvavel = raioDoAnel(fora, celulasProvavel)
      const raioPior = raioDoAnel(fora, celulasPior)
      const linha = {
        tipo: p.tipo ?? 'evento', id: String(p.id), rodada: r.instante, h,
        haProvavel: (celulasProvavel * p.janela.celula ** 2) / 10000,
        haPior: (celulasPior * p.janela.celula ** 2) / 10000,
        deteccoes: 0, provavel: 0, pior: 0, anelProvavel: 0, anelPior: 0,
      }
      for (const d of lista) {
        if (!(d.quando > t0 && d.quando <= t0 + h * 3600000)) continue
        const km = Math.hypot((d.lon - p.ponto.lon) * 111.32 * Math.cos((p.ponto.lat * Math.PI) / 180), (d.lat - p.ponto.lat) * 110.57)
        if (km > RAIO_KM) continue
        const col = Math.floor((d.lon - p.janela.oeste) / p.janela.celulaGraus)
        const lin = Math.floor((p.janela.norte - d.lat) / p.janela.celulaGraus)
        if (col < 0 || lin < 0 || col >= n || lin >= n || jaQueimado.has(lin * n + col)) continue
        linha.deteccoes++
        if (menorPerto(provavel, n, col, lin) <= h * 60) linha.provavel++
        if (menorPerto(pior, n, col, lin) <= h * 60) linha.pior++
        // o anel alcança a detecção se alguma célula a até 3 células dela está dentro do raio
        const perto = menorPerto(distancias, n, col, lin)
        if (perto <= raioProvavel) linha.anelProvavel++
        if (perto <= raioPior) linha.anelPior++
      }
      linhas.push(linha)
    }
  }
}

const mediana = (v) => (v.length ? [...v].sort((a, b) => a - b)[Math.floor(v.length / 2)] : null)
const soma = (l, campo) => l.reduce((s, x) => s + x[campo], 0)
const fracao = (l, campo) => (soma(l, 'deteccoes') ? soma(l, campo) / soma(l, 'deteccoes') : null)

/** Intervalo de 95% de uma estatística, reamostrando os eventos. */
function intervalo(l, estatistica) {
  const grupos = new Map()
  for (const x of l) grupos.set(x.id, [...(grupos.get(x.id) ?? []), x])
  const chaves = [...grupos.keys()]
  let semente = 12345
  const sorteio = () => (semente = (semente * 1664525 + 1013904223) >>> 0) / 2 ** 32
  const valores = []
  for (let b = 0; b < REAMOSTRAGENS; b++) {
    const amostra = []
    for (let i = 0; i < chaves.length; i++) amostra.push(...grupos.get(chaves[Math.floor(sorteio() * chaves.length)]))
    const v = estatistica(amostra)
    if (v != null) valores.push(v)
  }
  valores.sort((a, b) => a - b)
  return [valores[Math.floor(0.025 * valores.length)], valores[Math.floor(0.975 * valores.length)]]
}

const pct = (x) => (x == null ? '-' : `${(100 * x).toFixed(1)}%`)
const pp = (x) => (x == null ? '-' : `${(100 * x).toFixed(1)} pontos`)
const saida = { quando: new Date().toISOString(), versaoDosAjustes: calibracao.data, rodadas: rodadas.length, de: rodadas[0]?.instante, ate: rodadas.at(-1)?.instante, deteccoesGuardadas: lista.length, porTipo: {} }
console.log(`${rodadas.length} rodadas com os ajustes adotados (${saida.de} a ${saida.ate}); ${lista.length} detecções guardadas`)
for (const tipo of ['evento', 'alerta']) {
  saida.porTipo[tipo] = {}
  for (const h of HORIZONTES) {
    const l = linhas.filter((x) => x.tipo === tipo && x.h === h)
    const comDeteccao = l.filter((x) => x.deteccoes > 0)
    const diferenca = (cenario, anel) => (am) => (soma(am, 'deteccoes') ? fracao(am, cenario) - fracao(am, anel) : null)
    const r = {
      projecoes: l.length,
      eventos: new Set(l.map((x) => x.id)).size,
      eventosComDeteccao: new Set(comDeteccao.map((x) => x.id)).size,
      deteccoes: soma(l, 'deteccoes'),
      haProvavelMediana: mediana(l.map((x) => x.haProvavel)),
      haPiorMediana: mediana(l.map((x) => x.haPior)),
      provavel: fracao(l, 'provavel'),
      anelProvavel: fracao(l, 'anelProvavel'),
      diferencaProvavel: diferenca('provavel', 'anelProvavel')(l),
      diferencaProvavelIntervalo95: comDeteccao.length ? intervalo(comDeteccao, diferenca('provavel', 'anelProvavel')) : null,
      pior: fracao(l, 'pior'),
      anelPior: fracao(l, 'anelPior'),
      diferencaPior: diferenca('pior', 'anelPior')(l),
      diferencaPiorIntervalo95: comDeteccao.length ? intervalo(comDeteccao, diferenca('pior', 'anelPior')) : null,
    }
    saida.porTipo[tipo][h] = r
    console.log(`\n${tipo}s, ${h} h: ${r.projecoes} projeções de ${r.eventos} eventos; ${r.deteccoes} detecções novas em ${r.eventosComDeteccao} eventos`)
    console.log(`  área projetada (mediana): provável ${r.haProvavelMediana?.toFixed(0)} ha, pior caso ${r.haPiorMediana?.toFixed(0)} ha`)
    const faixa = (i) => (i ? `${pp(i[0])} a ${pp(i[1])}` : '-')
    console.log(`  provável:  motor ${pct(r.provavel)} | anel de mesma área ${pct(r.anelProvavel)} | diferença ${pp(r.diferencaProvavel)} (95%: ${faixa(r.diferencaProvavelIntervalo95)})`)
    console.log(`  pior caso: motor ${pct(r.pior)} | anel de mesma área ${pct(r.anelPior)} | diferença ${pp(r.diferencaPior)} (95%: ${faixa(r.diferencaPiorIntervalo95)})`)
  }
}
writeFileSync(join(PASTA, 'conferencia_prospectiva.json'), JSON.stringify({ ...saida, linhas }, null, 1))
