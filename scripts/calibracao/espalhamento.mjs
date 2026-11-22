// Mede quanto o pior caso da tela cobre do fogo real.
//
// Roda os cenários de src/cenarios.js nos casos de calibração, com os ajustes
// em uso (src/motor/calibracao.json), e conta em quantos casos o avanço do
// pior caso alcança o avanço observado. Testa também as variações com as
// amplitudes multiplicadas por uma escala, para achar a menor escala que
// cobre a meta no treino.
//
// Uso:
//   node scripts/calibracao/espalhamento.mjs [--escalas 1,1.5,2,2.5,3] [--meta 0.8]
//        [--velocidades 1.5,2,2.5]
//
// --velocidades testa, além dos cenários do tempo, um cenário de fogo mais
// rápido que o típico calibrado, com cada multiplicador citado.
//
// Saída: dados/trabalho/espalhamento.json

import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { VARIACOES } from '../../src/cenarios.js'
import { CLASSE } from '../../src/motor/parametros.js'
import { montarEquipe } from './equipe.mjs'

const AQUI = dirname(fileURLToPath(import.meta.url))
const TRABALHO = join(AQUI, '..', '..', 'dados', 'trabalho')
const calibracao = JSON.parse(readFileSync(join(AQUI, '..', '..', 'src', 'motor', 'calibracao.json'), 'utf8'))

const args = Object.fromEntries(
  process.argv.slice(2).reduce((pares, valor, i, lista) => {
    if (valor.startsWith('--')) pares.push([valor.slice(2), lista[i + 1]])
    return pares
  }, []),
)
const ESCALAS = (args.escalas ?? '1,1.5,2,2.5,3').split(',').map(Number)
const META = Number(args.meta ?? 0.8)
const VELOCIDADES = (args.velocidades ?? '').split(',').filter(Boolean).map(Number)
const { desde, maxHoras } = calibracao.validacao
const CELULA = 111

/** As variações com o desvio em relação ao provável multiplicado por `s`. */
export function escalar(variacoes, s) {
  return variacoes.map((v) => ({
    ...v,
    vento: Math.max(0.2, 1 + s * (v.vento - 1)),
    giro: s * v.giro,
    umidade: Math.max(0.3, 1 + s * (v.umidade - 1)),
  }))
}

const quantil = (valores, q) => {
  const v = [...valores].sort((a, b) => a - b)
  return v.length ? v[Math.min(v.length - 1, Math.floor(q * v.length))] : null
}
const nomesDasClasses = Object.fromEntries(Object.entries(CLASSE).map(([nome, codigo]) => [codigo, nome]))

/** Cobertura: fração dos casos com crescimento em que o simulado alcança o observado. */
function cobertura(resultados) {
  const cresceu = resultados.filter((r) => r.avancoObs >= CELULA)
  const cobre = (lista) => (lista.length ? lista.filter((r) => r.avancoSim >= r.avancoObs).length / lista.length : null)
  const porClasse = {}
  for (const c of new Set(cresceu.map((r) => r.classe))) {
    const lista = cresceu.filter((r) => r.classe === c)
    porClasse[nomesDasClasses[c]] = { casos: lista.length, cobertura: cobre(lista) }
  }
  return {
    casos: cresceu.length,
    cobertura: cobre(cresceu),
    // quanto o pior caso exagera, na mediana: o custo de cobrir mais
    razaoMediana: quantil(cresceu.map((r) => Math.max(r.avancoSim, CELULA / 2) / r.avancoObs), 0.5),
    porClasse,
  }
}

const relogio = Date.now()
const segundos = () => ((Date.now() - relogio) / 1000).toFixed(0)
const parametros = (variacoes) => ({
  ajustes: calibracao.ajustes,
  umidadeSerrapilheira: calibracao.umidadeSerrapilheira,
  ...(variacoes ? { variacoes } : {}),
})

const saida = { data: new Date().toISOString(), desde, maxHoras, meta: META, periodos: {} }
for (const [nome, filtro] of [
  ['treino', { ate: desde }],
  ['teste', { de: desde }],
]) {
  const equipe = await montarEquipe({ ...filtro, maxHoras })
  console.log(`${nome}: ${equipe.total} casos (${segundos()} s)`)
  const provavel = await equipe.avaliar(parametros())
  const cresceu = provavel.filter((r) => r.avancoObs >= CELULA)
  // quanto seria preciso multiplicar o avanço provável para alcançar o observado
  const falta = cresceu.map((r) => r.avancoObs / Math.max(r.avancoSim, CELULA / 2))
  const periodo = {
    provavel: cobertura(provavel),
    fatorNecessario: Object.fromEntries([0.5, 0.75, 0.8, 0.9].map((q) => [`p${q * 100}`, quantil(falta, q)])),
    escalas: {},
  }
  for (const s of ESCALAS) {
    periodo.escalas[s] = cobertura(await equipe.avaliar(parametros(escalar(VARIACOES, s))))
    console.log(`${nome}, escala ${s}: cobertura ${periodo.escalas[s].cobertura.toFixed(3)} (${segundos()} s)`)
  }
  // os cenários do tempo mais um "fogo mais rápido que o típico", com o clima provável
  periodo.velocidades = {}
  for (const k of VELOCIDADES) {
    const extra = { nome: 'fogo mais rápido', vento: 1, giro: 0, umidade: 1, velocidade: k }
    periodo.velocidades[k] = cobertura(await equipe.avaliar(parametros([...VARIACOES.filter((v) => !v.velocidade), extra])))
    console.log(`${nome}, velocidade ×${k}: cobertura ${periodo.velocidades[k].cobertura.toFixed(3)} (${segundos()} s)`)
  }
  await equipe.encerrar()
  saida.periodos[nome] = periodo
}
saida.escalaEscolhida = ESCALAS.find((s) => saida.periodos.treino.escalas[s].cobertura >= META) ?? null
saida.velocidadeEscolhida = VELOCIDADES.find((k) => saida.periodos.treino.velocidades[k].cobertura >= META) ?? null
writeFileSync(join(TRABALHO, 'espalhamento.json'), JSON.stringify(saida, null, 1))
console.log(JSON.stringify(saida, null, 1))
console.log(`pronto em ${segundos()} s`)
