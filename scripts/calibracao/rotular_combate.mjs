// Teste de valor dos pontos de combate: o motor erra diferente onde houve combate?
//
// Uso:
//   node scripts/calibracao/rotular_combate.mjs [--combate dados/brutos/combate/combate.csv]
//        [--resultados dados/trabalho/avaliacao_base.json] [--de 2024-10-01] [--ate 2026-05-01]
//        [--horas 3] [--raio 3] [--raio-livre 10] [--tolerancia 1]
//        [--duracao 12] [--fuso 0] [--deslocar 0] [--saida arquivo.json]
//   --duracao: horas de combate quando `fim` vem vazio; --fuso: horas somadas à hora do arquivo para virar UTC;
//   --deslocar: dias somados às datas de combate (placebo: sem combate real, o efeito tem de sumir)
//
// Entrada de combate (CSV, UTC, com cabeçalho): lat,lon,inicio,fim
//   `fim` pode ficar vazio (vira inicio + --duracao horas). Sem nome, número ou relato (ADR 0005).
//
// Rótulos de cada caso (par de passagens do Censipam, `horas` de intervalo):
//   combatido : algum combate a até --raio km do centro do evento, ativo durante o par
//   livre     : nenhum combate a até --raio-livre km nas 24 h em volta do par
//   ambiguo   : o resto; fica fora das comparações
// "livre" quer dizer "sem registro", não "sem combate": nem todo combate é registrado.
//
// Critérios de decisão (escritos antes de rodar; contexto na ADR 0005):
//   1. pelo menos 80 casos combatidos com avanço observado, no capim (lavrado, pasto, campo úmido)
//   2. a diferença de erro (combatido menos não combatido: quanto o motor superestima a mais onde houve
//      combate) é de pelo menos 0,40 no log, com IC95% acima de 0. Vale a comparação DENTRO DO MESMO EVENTO
//      (pares combatidos contra os outros pares do mesmo evento), porque o combate se concentra em eventos
//      grandes e longos, que já erram diferente; a comparação geral (livre contra combatido) fica como apoio.
//
// A saída vai para a tela e para dados/trabalho/combate_teste.json (fora do git).

import { createReadStream, existsSync, readFileSync, writeFileSync } from 'node:fs'
import { createInterface } from 'node:readline'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { CLASSE } from '../../src/motor/parametros.js'

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const args = Object.fromEntries(
  process.argv.slice(2).reduce((pares, valor, i, lista) => {
    if (valor.startsWith('--')) pares.push([valor.slice(2), lista[i + 1]])
    return pares
  }, []),
)
const caminho = (valor, padrao) => (valor ? valor : join(RAIZ, padrao))
const ARQ_COMBATE = caminho(args.combate, 'dados/brutos/combate/combate.csv')
const ARQ_RESULTADOS = caminho(args.resultados, 'dados/trabalho/avaliacao_base.json')
const ARQ_CASOS = caminho(args.casos, 'dados/trabalho/casos.ndjson')
const DE = args.de ?? '2024-10-01'
const ATE = args.ate ?? '2026-05-01'
const HORAS_MAX = Number(args.horas ?? 3)
const RAIO_KM = Number(args.raio ?? 3)
const RAIO_LIVRE_KM = Number(args['raio-livre'] ?? 10)
const TOLERANCIA_H = Number(args.tolerancia ?? 1)
const DURACAO_H = Number(args.duracao ?? 12)
const FUSO_H = Number(args.fuso ?? 0)
const DESLOCAR_D = Number(args.deslocar ?? 0)
const MIN_CASOS = 80
const MIN_DIFERENCA = 0.4
const H = 3600e3

if (!existsSync(ARQ_COMBATE)) {
  console.error(`Falta o arquivo de combate: ${ARQ_COMBATE}\nFormato: lat,lon,inicio,fim (UTC, ISO 8601).`)
  process.exit(1)
}

// --- leitura ---------------------------------------------------------------
const combates = readFileSync(ARQ_COMBATE, 'utf8')
  .split(/\r?\n/)
  .slice(1)
  .filter(Boolean)
  .map((linha) => {
    const [lat, lon, ini, fim] = linha.split(',')
    const deslocamento = FUSO_H * H + DESLOCAR_D * 24 * H
    const inicio = Date.parse(ini) + deslocamento
    return { lat: Number(lat), lon: Number(lon), inicio, fim: (fim ? Date.parse(fim) + deslocamento : inicio + DURACAO_H * H) }
  })
  .filter((c) => Number.isFinite(c.lat) && Number.isFinite(c.lon) && Number.isFinite(c.inicio) && Number.isFinite(c.fim))

const resultados = new Map(JSON.parse(readFileSync(ARQ_RESULTADOS, 'utf8')).resultados.map((r) => [r.id, r]))

const casos = []
for await (const linha of createInterface({ input: createReadStream(ARQ_CASOS) })) {
  if (!linha) continue
  const c = JSON.parse(linha)
  const dia = c.inicio.slice(0, 10)
  if (dia < DE || dia >= ATE || c.horas > HORAS_MAX) continue
  const r = resultados.get(c.id)
  if (!r) continue
  // o resultado traz `inicio` em texto: as datas numéricas vêm depois para prevalecer
  casos.push({ ...r, id: c.id, evento: c.idEvento, centro: c.centro, inicio: Date.parse(c.inicio), fim: Date.parse(c.fim) })
}

// --- rótulos ---------------------------------------------------------------
const km = (a, b) => {
  const dx = (a.lon - b.lon) * Math.cos(((a.lat + b.lat) / 2) * (Math.PI / 180)) * 111.32
  const dy = (a.lat - b.lat) * 110.57
  return Math.hypot(dx, dy)
}

function rotular(caso) {
  let combatido = false
  let proximo = false
  for (const c of combates) {
    const d = km(caso.centro, c)
    if (d > RAIO_LIVRE_KM) continue
    const ativo = c.inicio <= caso.fim + TOLERANCIA_H * H && c.fim >= caso.inicio - TOLERANCIA_H * H
    if (ativo && d <= RAIO_KM) combatido = true
    // qualquer combate perto e a menos de 24 h do par torna o caso ambíguo, se não for o combatido
    if (c.inicio <= caso.fim + 24 * H && c.fim >= caso.inicio - 24 * H) proximo = true
  }
  if (combatido) return 'combatido'
  return proximo ? 'ambiguo' : 'livre'
}
for (const c of casos) c.rotulo = rotular(c)

// --- estatística -----------------------------------------------------------
const CAPIM = new Set([CLASSE.LAVRADO, CLASSE.PASTO, CLASSE.CAMPO_UMIDO])
const erro = (r) => Math.max(-3, Math.min(3, Math.log(r.avancoSim / r.avancoObs)))
const media = (v) => v.reduce((s, x) => s + x, 0) / v.length
const mediana = (v) => {
  const o = [...v].sort((a, b) => a - b)
  return o[Math.floor(o.length / 2)]
}
function gerador(semente) {
  let s = semente >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
function diferencaComIntervalo(combatido, livre) {
  const d = media(combatido) - media(livre)
  const sorteio = gerador(20261122)
  const amostra = (v) => Array.from({ length: v.length }, () => v[Math.floor(sorteio() * v.length)])
  const sim = Array.from({ length: 2000 }, () => media(amostra(combatido)) - media(amostra(livre))).sort((a, b) => a - b)
  return { diferenca: d, ic95: [sim[50], sim[1949]] }
}

/** Diferença média dentro de cada evento que teve pares combatidos e não combatidos; IC por reamostragem de eventos. */
function dentroDoEvento(conjunto) {
  const porEvento = new Map()
  for (const c of conjunto) {
    if (!(c.avancoObs > 0 && c.avancoSim > 0)) continue
    const e = porEvento.get(c.evento) ?? { C: [], N: [] }
    e[c.rotulo === 'combatido' ? 'C' : 'N'].push(erro(c))
    porEvento.set(c.evento, e)
  }
  const pares = [...porEvento.values()].filter((e) => e.C.length && e.N.length).map((e) => media(e.C) - media(e.N))
  if (pares.length < 20) return { eventosPareados: pares.length }
  const sorteio = gerador(20261123)
  const sim = Array.from({ length: 2000 }, () =>
    media(Array.from({ length: pares.length }, () => pares[Math.floor(sorteio() * pares.length)])),
  ).sort((a, b) => a - b)
  return { eventosPareados: pares.length, diferencaNoEvento: media(pares), ic95NoEvento: [sim[50], sim[1949]] }
}

function analisar(nome, conjunto) {
  const livres = conjunto.filter((c) => c.rotulo === 'livre')
  const combatidos = conjunto.filter((c) => c.rotulo === 'combatido')
  const comAvanco = (v) => v.filter((c) => c.avancoObs > 0 && c.avancoSim > 0)
  const L = comAvanco(livres).map(erro)
  const C = comAvanco(combatidos).map(erro)
  const saida = {
    grupo: nome,
    casos: conjunto.length,
    combatidos: combatidos.length,
    livres: livres.length,
    ambiguos: conjunto.filter((c) => c.rotulo === 'ambiguo').length,
    combatidosComAvanco: C.length,
    livresComAvanco: L.length,
    // o fogo combatido para: fração dos pares em que o evento não cresceu nada
    semAvancoCombatido: combatidos.length ? 1 - C.length / combatidos.length : null,
    semAvancoLivre: livres.length ? 1 - L.length / livres.length : null,
  }
  if (C.length >= 3 && L.length >= 3) {
    saida.erroLivre = { media: media(L), mediana: mediana(L) }
    saida.erroCombatido = { media: media(C), mediana: mediana(C) }
    Object.assign(saida, diferencaComIntervalo(C, L))
  }
  Object.assign(saida, dentroDoEvento(conjunto))
  return saida
}

const grupos = [
  analisar('capim (lavrado, pasto, campo úmido)', casos.filter((c) => CAPIM.has(c.classe))),
  analisar('lavrado', casos.filter((c) => c.classe === CLASSE.LAVRADO)),
  analisar('floresta', casos.filter((c) => c.classe === CLASSE.FLORESTA)),
  analisar('todos', casos),
]

const principal = grupos[0]
const criterios = {
  casos: { exigido: MIN_CASOS, obtido: principal.combatidosComAvanco, ok: principal.combatidosComAvanco >= MIN_CASOS },
  diferenca: {
    exigido: MIN_DIFERENCA,
    obtido: principal.diferencaNoEvento ?? null,
    ic95: principal.ic95NoEvento ?? null,
    eventosPareados: principal.eventosPareados,
    ok: principal.diferencaNoEvento !== undefined && principal.diferencaNoEvento >= MIN_DIFERENCA && principal.ic95NoEvento[0] > 0,
  },
}
// Três resultados: com poucos eventos pareados a comparação interna não tem poder, e a geral é confundida
// pelo tamanho do evento; nesse caso o teste diz "inconclusivo" em vez de afirmar o que não sabe.
const geralPassa = principal.diferenca !== undefined && principal.diferenca >= MIN_DIFERENCA && principal.ic95[0] > 0
let veredito
if (!criterios.casos.ok) veredito = 'NAO_VALE_PARA_ESTA_COMPETICAO (casos combatidos de menos)'
else if (principal.eventosPareados >= 20) veredito = criterios.diferenca.ok ? 'VALE' : 'NAO_VALE_PARA_ESTA_COMPETICAO'
else veredito = geralPassa ? 'INCONCLUSIVO (a diferença geral passa, mas faltam eventos pareados para tirar o viés)' : 'NAO_VALE_PARA_ESTA_COMPETICAO'

const relatorio = {
  parametros: { DE, ATE, HORAS_MAX, RAIO_KM, RAIO_LIVRE_KM, TOLERANCIA_H, DURACAO_H, FUSO_H, DESLOCAR_D, pontosDeCombate: combates.length, casosNaJanela: casos.length },
  grupos,
  criterios,
  veredito,
}
writeFileSync(args.saida ?? join(RAIZ, 'dados', 'trabalho', 'combate_teste.json'), JSON.stringify(relatorio, null, 1))

const f = (x, d = 2) => (x === null || x === undefined ? '-' : Number(x).toFixed(d))
console.log(`${combates.length} pontos de combate; ${casos.length} casos de até ${HORAS_MAX} h entre ${DE} e ${ATE}\n`)
for (const g of grupos) {
  console.log(
    `${g.grupo}: ${g.combatidos} combatidos (${g.combatidosComAvanco} com avanço), ${g.livres} livres, ${g.ambiguos} ambíguos\n` +
      `  sem avanço: combatido ${f(g.semAvancoCombatido)} · livre ${f(g.semAvancoLivre)}\n` +
      `  erro médio (log simulado/observado): combatido ${f(g.erroCombatido?.media)} · livre ${f(g.erroLivre?.media)} · ` +
      `diferença geral ${f(g.diferenca)} [${f(g.ic95?.[0])}; ${f(g.ic95?.[1])}]
` +
      `  dentro do mesmo evento (${g.eventosPareados} eventos pareados): diferença ${f(g.diferencaNoEvento)} [${f(g.ic95NoEvento?.[0])}; ${f(g.ic95NoEvento?.[1])}]`,
  )
}
console.log(`\nCritérios: casos ${criterios.casos.obtido}/${criterios.casos.exigido} ${criterios.casos.ok ? 'ok' : 'NÃO'} · diferença no evento ${f(criterios.diferenca.obtido)} (mínimo ${MIN_DIFERENCA}; IC ${criterios.diferenca.ok ? 'ok' : 'NÃO'}; ${criterios.diferenca.eventosPareados} eventos pareados)`)
console.log(`Veredito: ${veredito}`)
