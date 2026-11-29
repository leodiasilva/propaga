// Resume a avaliação prospectiva a partir da tabela
// docs/reproducao/prospectivo_por_projecao.csv, sem precisar das projeções
// gravadas: cobertura do motor e do anel, como publicado e na análise
// posterior (29/11/2026), por horizonte e por fonte da detecção, com o
// intervalo de 95% por reamostragem dos eventos (4.000 vezes e a mesma semente
// do script do resultado registrado), tanto para o publicado quanto para a
// análise posterior.
//
// Uso: node scripts/reproducao/resumir_prospectivo.mjs

import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const [cab, ...linhasCsv] = readFileSync(join(RAIZ, 'docs', 'reproducao', 'prospectivo_por_projecao.csv'), 'utf8').trim().split(/\r?\n/)
const colunas = cab.split(',')
const linhas = linhasCsv.map((l) => {
  const v = l.split(',')
  const o = Object.fromEntries(colunas.map((c, i) => [c, i === 0 || i === 1 || i === 2 ? v[i] : Number(v[i])]))
  const x = { tipo: o.tipo, id: o.evento, h: o.horas, deteccoes: { inpe: o.deteccoes_inpe, goes: o.deteccoes_goes } }
  for (const cen of ['provavel', 'pior']) {
    x[cen] = { C: o[`${cen}_celulas`], areaOriginal: o[`${cen}_celulas_do_anel_original`] }
    for (const k of ['m', 's', 'o', 't', 'e']) x[cen][k] = { inpe: o[`${cen}_${k}_inpe`], goes: o[`${cen}_${k}_goes`] }
  }
  return x
})
const j = { linhas }
const F = ['inpe', 'goes']
const REAMOSTRAGENS = 4000
const tot = (l, f, fontes = F) => l.reduce((s, x) => s + fontes.reduce((a, k) => a + f(x)[k], 0), 0)
const pct = (x) => (x == null || Number.isNaN(x) ? '   -  ' : (100 * x).toFixed(1).padStart(5) + '%')
function ic(l, est) {
  const g = new Map(); for (const x of l) g.set(x.id, [...(g.get(x.id) ?? []), x])
  const ks = [...g.keys()]; let s = 12345; const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32
  const v = []
  for (let b = 0; b < REAMOSTRAGENS; b++) { const am = []; for (let i = 0; i < ks.length; i++) am.push(...g.get(ks[Math.floor(rnd() * ks.length)])); const e = est(am); if (e != null && !Number.isNaN(e)) v.push(e) }
  v.sort((a, b) => a - b); return [v[Math.floor(.025 * v.length)], v[Math.floor(.975 * v.length)]].map((x) => (100 * x).toFixed(1)).join(' a ')
}
for (const tipo of ['evento', 'alerta']) for (const h of [3, 6, 12]) {
  const l = j.linhas.filter((x) => x.tipo === tipo && x.h === h)
  console.log(`\n== ${tipo}s, ${h} h: ${l.length} projeções; detecções inpe ${tot(l, (x) => x.deteccoes, ['inpe'])}, goes ${tot(l, (x) => x.deteccoes, ['goes'])}`)
  for (const cen of ['provavel', 'pior']) {
    const comArea = l.filter((x) => x[cen].C > 0 && x[cen].raio !== null && Number.isFinite(x[cen].areaOriginal))
    const razoes = comArea.map((x) => x[cen].areaOriginal / x[cen].C).sort((a, b) => a - b)
    const somaC = comArea.reduce((s, x) => s + x[cen].C, 0), somaA = comArea.reduce((s, x) => s + x[cen].areaOriginal, 0)
    console.log(`  ${cen}: área do anel original ÷ área do motor: mediana ${razoes[Math.floor(razoes.length / 2)]?.toFixed(3)}, p90 ${razoes[Math.floor(.9 * razoes.length)]?.toFixed(3)}, total ${(somaA / somaC).toFixed(3)}; projeções com área zero: ${l.filter((x) => x[cen].C === 0).length}`)
    for (const [nome, fontes] of [['todas', F], ['só INPE', ['inpe']], ['só GOES', ['goes']]]) {
      const D = tot(l, (x) => x.deteccoes, fontes); if (!D) continue
      const fr = (am, v) => { const d = tot(am, (x) => x.deteccoes, fontes); return d ? tot(am, (x) => x[cen][v], fontes) / d : null }
      const dif = (a, b) => (am) => { const x = fr(am, a), y = fr(am, b); return x == null ? null : x - y }
      const comD = l.filter((x) => fontes.reduce((a, k) => a + x.deteccoes[k], 0) > 0)
      console.log(`    ${nome.padEnd(8)} n=${String(D).padStart(5)} | publicado: motor ${pct(fr(l, 'm'))} anel ${pct(fr(l, 'o'))} dif ${pct(dif('m', 'o')(l))} (95%: ${ic(comD, dif('m', 'o'))}) | simétrico, mesmo raio: motor ${pct(fr(l, 's'))} anel ${pct(fr(l, 't'))} | simétrico, área exata: anel ${pct(fr(l, 'e'))} dif ${pct(dif('s', 'e')(l))} (95%: ${ic(comD, dif('s', 'e'))})`)
    }
  }
}
