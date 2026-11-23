// Experimento da mata que apaga à noite (docs/pesquisa/experimento-mata-a-noite.md).
// A regra de adoção foi fixada e aprovada antes de medir; este script só a aplica.
//
// Candidato: os ajustes do B com a velocidade da mata reajustada no treino
// (dados/trabalho/calibracao_mata_noite.json) e a serrapilheira hora a hora
// (umidade de equilíbrio de Simard com atraso de 10 h, nunca abaixo da dos dias
// sem chuva), só no cenário provável. O pior caso segue o fogo livre.
//
// Duas fases, nesta ordem:
//   node scripts/calibracao/mata_a_noite.mjs --fase treino
//     condições de treino (itens c da regra); grava o veredito em
//     dados/trabalho/mata_a_noite_treino.json. Não toca no teste.
//   node scripts/calibracao/mata_a_noite.mjs --fase teste
//     a consulta única ao teste (itens d, d2 e e); só roda se a fase de treino
//     passou. Grava dados/trabalho/mata_a_noite_teste.json.

import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { VARIACOES } from '../../src/cenarios.js'
import { CLASSE, FLORESTA } from '../../src/motor/parametros.js'
import { montarEquipe } from './equipe.mjs'
import { atividadeDoCaso } from './goes_atividade.mjs'
import { climaDoCaso, lerCasos, serrapilheiraPorHora } from './lib.mjs'

const AQUI = dirname(fileURLToPath(import.meta.url))
const TRABALHO = join(AQUI, '..', '..', 'dados', 'trabalho')
const ler = (f) => JSON.parse(readFileSync(f, 'utf8'))
const FASE = process.argv[process.argv.indexOf('--fase') + 1]
if (!['treino', 'teste'].includes(FASE)) throw new Error('use --fase treino ou --fase teste')

const atual = ler(join(AQUI, '..', '..', 'src', 'motor', 'calibracao.json'))
const DESDE = atual.validacao.desde
const CELULA = 111
const PISO = ler(join(TRABALHO, 'piso_de_medida.json')).teste2.mata1a2h.cresceram.mediana
const MATA_BASE = 15 // a mesma da escolha final

const velocidade = (m) => ({
  [CLASSE.LAVRADO]: m.lavrado,
  [CLASSE.PASTO]: m.pasto,
  [CLASSE.FLORESTA]: m.floresta,
  [CLASSE.CAMPO_UMIDO]: m.campoUmido,
  [CLASSE.DERRUBADA]: m.derrubada,
})
const mB = ler(join(TRABALHO, 'calibracao_B_fixos.json')).relatorio.multiplicadores
const mC = ler(join(TRABALHO, 'calibracao_mata_noite.json')).relatorio.multiplicadores
const B = { ajustes: { velocidade: velocidade(mB), vento: 1, elipse: 1 }, umidadeSerrapilheira: MATA_BASE }
const CANDIDATO = {
  ajustes: { velocidade: velocidade(mC), vento: 1, elipse: 1 },
  umidadeSerrapilheira: MATA_BASE,
  mataANoite: { constanteHoras: 10 },
}

const noPeriodo = (de, ate) => (r) => r.inicio >= de && r.inicio < ate
const EL_NINO_2324 = noPeriodo('2023-12', '2024-05')
const TEMPORADA_2026 = noPeriodo('2026-08', '2026-12')
const TESTE = (r) => r.inicio >= DESDE

const casos = new Map(lerCasos().map((c) => [c.id, c]))
const goes = ler(join(TRABALHO, 'goes_casos.json'))
const ativos = new Set(
  Object.entries(goes)
    .filter(([id, g]) => casos.has(id) && atividadeDoCaso(casos.get(id), g).fracaoAtiva >= 0.5)
    .map(([id]) => id),
)

const mediana = (v) => (v.length ? [...v].sort((a, b) => a - b)[Math.floor(v.length / 2)] : null)
const razao = (r) => Math.max(r.avancoSim, CELULA / 2) / r.avancoObs
function medir(lista) {
  const v = lista.filter((r) => r.avancoObs >= CELULA)
  const razoes = v.map(razao)
  const perigosos = v.filter((r) => razao(r) < 0.5)
  return {
    pares: v.length,
    dentroDoDobro: v.length ? razoes.filter((x) => x >= 0.5 && x <= 2).length / v.length : null,
    razaoMediana: mediana(razoes),
    perigoso: v.length ? perigosos.length / v.length : null,
    perigosos: perigosos.length,
    idsPerigosos: perigosos.map((r) => r.id),
  }
}
const cobertura = (lista) => {
  const v = lista.filter((r) => r.avancoObs >= CELULA)
  return v.length ? v.filter((r) => r.avancoSim >= r.avancoObs).length / v.length : null
}
const curtos = (lista, f, comPiso) => lista.filter((r) => r.horas <= 3 && (!comPiso || r.avancoObs >= PISO) && f(r))
const longosAtivos = (lista, f) => lista.filter((r) => r.horas >= 6 && ativos.has(r.id) && f(r))
const longos = (lista, f, comPiso) => lista.filter((r) => r.horas >= 6 && (!comPiso || r.avancoObs >= PISO) && f(r))

/** Horas de mata parada (umidade da hora no limiar ou acima) nas noites (19 h às 6 h) dos casos longos. */
function noitesParadas(f) {
  const porNoite = []
  let noitesComParada = 0
  for (const caso of casos.values()) {
    if (caso.horas < 6 || !f(caso)) continue
    const clima = climaDoCaso(caso)
    if (!clima) continue
    const u = serrapilheiraPorHora(clima, MATA_BASE, 10)
    const noite = clima.map((c, h) => [c.horaLocal >= 19 || c.horaLocal < 6, u[h] >= FLORESTA.LIMIAR_UMIDADE])
    const horasDeNoite = noite.filter(([n]) => n).length
    if (horasDeNoite < 6) continue // só casos com pelo menos meia noite dentro
    const paradas = noite.filter(([n, p]) => n && p).length
    // horas paradas numa noite inteira de 11 h, na proporção do que o caso cobre
    porNoite.push((paradas / horasDeNoite) * 11)
    if (paradas > 0) noitesComParada++
  }
  return {
    casos: porNoite.length,
    horasParadasPorNoiteMediana: mediana(porNoite),
    fracaoDosCasosComAlgumaHoraParada: porNoite.length ? noitesComParada / porNoite.length : null,
  }
}

const pct = (x) => (x == null ? '-' : `${(100 * x).toFixed(1)}%`)
const t = (m) => `${pct(m.dentroDoDobro)} | razão ${m.razaoMediana?.toFixed(2) ?? '-'} | perigoso ${pct(m.perigoso)} (${m.perigosos} de ${m.pares})`
console.log(`velocidade da mata: B ${mB.floresta.toFixed(3)}, candidato ${mC.floresta.toFixed(3)}; piso ${Math.round(PISO)} m`)

if (FASE === 'treino') {
  const equipe = await montarEquipe({ ate: DESDE, maxHoras: 12 })
  console.log(`treino: ${equipe.total} casos antes de ${DESDE}`)
  const rB = await equipe.avaliar(B)
  const rC = await equipe.avaliar(CANDIDATO)
  // o pior caso do candidato é o do B por construção; conferido aqui no El Niño 2023-24
  const pB = await equipe.avaliar({ ...B, variacoes: VARIACOES })
  const pC = await equipe.avaliar({ ...CANDIDATO, variacoes: VARIACOES })
  await equipe.encerrar()
  const r = {
    B: { longosAtivos: medir(longosAtivos(rB, EL_NINO_2324)), curtosAcimaDoPiso: medir(curtos(rB, EL_NINO_2324, true)) },
    candidato: { longosAtivos: medir(longosAtivos(rC, EL_NINO_2324)), curtosAcimaDoPiso: medir(curtos(rC, EL_NINO_2324, true)) },
    piorCaso2324: { B: cobertura(curtos(pB, EL_NINO_2324)), candidato: cobertura(curtos(pC, EL_NINO_2324)) },
    noites2324: noitesParadas(EL_NINO_2324),
  }
  const novos = r.candidato.longosAtivos.idsPerigosos.filter((id) => !r.B.longosAtivos.idsPerigosos.includes(id))
  r.novosPerigosos = novos
  r.condicoes = {
    'c: longos ativos 23-24, no máximo 3 perigosos': r.candidato.longosAtivos.perigosos <= 3,
    'c: curtos acima do piso 23-24, perigoso no máximo o do B + 2 pontos': r.candidato.curtosAcimaDoPiso.perigoso <= r.B.curtosAcimaDoPiso.perigoso + 0.02,
    'pior caso 23-24 igual': r.piorCaso2324.B === r.piorCaso2324.candidato,
  }
  r.passou = Object.values(r.condicoes).every(Boolean)
  console.log('\nEl Niño 2023-24 (treino)')
  console.log(`  longos ativos      B: ${t(r.B.longosAtivos)}`)
  console.log(`                     candidato: ${t(r.candidato.longosAtivos)}`)
  console.log(`  curtos acima piso  B: ${t(r.B.curtosAcimaDoPiso)}`)
  console.log(`                     candidato: ${t(r.candidato.curtosAcimaDoPiso)}`)
  console.log(`  pior caso cobre    B ${pct(r.piorCaso2324.B)}, candidato ${pct(r.piorCaso2324.candidato)}`)
  console.log(`  pares perigosos novos: ${novos.length ? novos.join(', ') : 'nenhum'}`)
  console.log(`  noites: ${JSON.stringify(r.noites2324)}`)
  for (const [k, v] of Object.entries(r.condicoes)) console.log(`  ${v ? 'passa' : 'NÃO PASSA'}: ${k}`)
  console.log(r.passou ? '\nTreino passou: a consulta ao teste está liberada.' : '\nTreino não passou: o experimento encerra sem consultar o teste.')
  writeFileSync(join(TRABALHO, 'mata_a_noite_treino.json'), JSON.stringify(r, null, 1))
} else {
  const arquivoTreino = join(TRABALHO, 'mata_a_noite_treino.json')
  if (!existsSync(arquivoTreino) || !ler(arquivoTreino).passou) throw new Error('a fase de treino não passou: o teste não é consultado')
  const arquivoTeste = join(TRABALHO, 'mata_a_noite_teste.json')
  if (existsSync(arquivoTeste)) throw new Error('o teste já foi consultado uma vez (dados/trabalho/mata_a_noite_teste.json)')
  const equipe = await montarEquipe({ de: DESDE, maxHoras: 12 })
  console.log(`teste: ${equipe.total} casos a partir de ${DESDE} (consulta única)`)
  const rB = await equipe.avaliar(B)
  const rC = await equipe.avaliar(CANDIDATO)
  const pB = await equipe.avaliar({ ...B, variacoes: VARIACOES })
  const pC = await equipe.avaliar({ ...CANDIDATO, variacoes: VARIACOES })
  await equipe.encerrar()
  const tudo = () => true
  const bloco = (rs) => ({
    curtosTodos: medir(curtos(rs, TESTE)),
    curtosAcimaDoPiso: medir(curtos(rs, TESTE, true)),
    temporada2026Curtos: medir(curtos(rs, TEMPORADA_2026, true)),
    temporada2026LongosAtivos: medir(longosAtivos(rs, TEMPORADA_2026)),
    longosTodos: medir(longos(rs, tudo)),
    longosAcimaDoPiso: medir(longos(rs, tudo, true)),
  })
  const r = {
    B: bloco(rB),
    candidato: bloco(rC),
    piorCaso: {
      B: { teste: cobertura(curtos(pB, tudo)), temporada2026: cobertura(curtos(pB, TEMPORADA_2026)) },
      candidato: { teste: cobertura(curtos(pC, tudo)), temporada2026: cobertura(curtos(pC, TEMPORADA_2026)) },
    },
    noites2026: noitesParadas(TEMPORADA_2026),
  }
  const C = r.candidato
  r.condicoes = {
    'd: curtos, todos, dentro do dobro ≥ 60,5%': C.curtosTodos.dentroDoDobro >= 0.605,
    'd: curtos acima do piso, dentro do dobro ≥ 71,5%': C.curtosAcimaDoPiso.dentroDoDobro >= 0.715,
    'd: curtos, todos, perigoso ≤ 13,4%': C.curtosTodos.perigoso <= 0.134,
    'd: curtos acima do piso, perigoso ≤ 20,1%': C.curtosAcimaDoPiso.perigoso <= 0.201,
    'd: pior caso igual ao do B': r.piorCaso.B.teste === r.piorCaso.candidato.teste && r.piorCaso.B.temporada2026 === r.piorCaso.candidato.temporada2026,
    'd2: temporada 2026, perigoso sobe no máximo 1 caso': C.temporada2026Curtos.perigosos <= r.B.temporada2026Curtos.perigosos + 1,
    'e: longos acima do piso, dentro do dobro ≥ B + 10 pontos': C.longosAcimaDoPiso.dentroDoDobro >= r.B.longosAcimaDoPiso.dentroDoDobro + 0.1,
    'e: longos, todos, razão mediana ≤ 4,0': C.longosTodos.razaoMediana <= 4,
  }
  r.passou = Object.values(r.condicoes).every(Boolean)
  for (const [nome, rs] of [['B', r.B], ['candidato', C]]) {
    console.log(`\n${nome}`)
    for (const [k, m] of Object.entries(rs)) console.log(`  ${k.padEnd(26)} ${t(m)}`)
  }
  console.log(`\npior caso cobre (curtos): B ${pct(r.piorCaso.B.teste)} e ${pct(r.piorCaso.B.temporada2026)}; candidato ${pct(r.piorCaso.candidato.teste)} e ${pct(r.piorCaso.candidato.temporada2026)}`)
  console.log(`noites de 2026: ${JSON.stringify(r.noites2026)}`)
  for (const [k, v] of Object.entries(r.condicoes)) console.log(`  ${v ? 'passa' : 'NÃO PASSA'}: ${k}`)
  console.log(r.passou ? '\nPASSOU na regra de adoção.' : '\nNão passou na regra de adoção.')
  writeFileSync(arquivoTeste, JSON.stringify(r, null, 1))
}
