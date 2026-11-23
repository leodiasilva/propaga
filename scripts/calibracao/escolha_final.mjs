// Escolha final do motor (regra da coordenação do projeto de 22/11/2026, fixada antes
// de medir). Ano de El Niño forte (NOAA, boletim de 12/11/2026): a população
// que decide são os pares das temporadas de El Niño.
//
// - El Niño de escolha: dezembro de 2023 a abril de 2024 (treino).
// - El Niño de prova: agosto a novembro de 2026 (teste).
// - Pares curtos (até 3 h) com avanço observado acima do piso de medida
//   (dados/trabalho/piso_de_medida.json, mediana da mata de 1 a 2 h).
// - Pares longos (6 a 12 h) só com o GOES vendo fogo ativo em pelo menos
//   metade das horas.
//
// Candidatos: B sem meia-vida; B + meia-vida de 4 h; variante I (1,2 h); e
// os dois com meia-vida também com a mata sem enfraquecimento.
// Métricas: dentro do dobro, razão mediana e a parcela perigosa (simulado
// abaixo da metade do observado: manda a equipe tarde).
// Vence a menor parcela perigosa nos longos ativos do El Niño de escolha,
// desde que os curtos de teste fiquem em 60% ou mais dentro do dobro e o pior
// caso cubra 80% ou mais nas temporadas de El Niño.
//
// Uso: node scripts/calibracao/escolha_final.mjs
// Saída: dados/trabalho/escolha_final.json e tabelas no terminal.

import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { VARIACOES } from '../../src/cenarios.js'
import { CLASSE } from '../../src/motor/parametros.js'
import { montarEquipe } from './equipe.mjs'
import { atividadeDoCaso } from './goes_atividade.mjs'
import { lerCasos } from './lib.mjs'

const AQUI = dirname(fileURLToPath(import.meta.url))
const TRABALHO = join(AQUI, '..', '..', 'dados', 'trabalho')
const ler = (f) => JSON.parse(readFileSync(f, 'utf8'))
const atual = ler(join(AQUI, '..', '..', 'src', 'motor', 'calibracao.json'))
const DESDE = atual.validacao.desde
const CELULA = 111
const PISO = ler(join(TRABALHO, 'piso_de_medida.json')).teste2.mata1a2h.cresceram.mediana

const B = ler(join(TRABALHO, 'calibracao_B_fixos.json')).relatorio.multiplicadores
const velocidadeB = {
  [CLASSE.LAVRADO]: B.lavrado,
  [CLASSE.PASTO]: B.pasto,
  [CLASSE.FLORESTA]: B.floresta,
  [CLASSE.CAMPO_UMIDO]: B.campoUmido,
  [CLASSE.DERRUBADA]: B.derrubada,
}
const base = { velocidade: velocidadeB, vento: 1, elipse: 1 }
const I = ler(join(TRABALHO, 'ajustes_I_meiavida.json'))
const CANDIDATOS = {
  'B, sem meia-vida': base,
  'B + 4 h': { ...base, decaimento: { meiaVidaHoras: 4 } },
  'B + 4 h, mata sem meia-vida': { ...base, decaimento: { meiaVidaHoras: 4, mataNaoEnfraquece: true } },
  'I (1,2 h)': I,
  'I (1,2 h), mata sem meia-vida': { ...I, decaimento: { ...I.decaimento, mataNaoEnfraquece: true } },
}

const noPeriodo = (de, ate) => (r) => r.inicio >= de && r.inicio < ate
const EL_NINO_ESCOLHA = noPeriodo('2023-12', '2024-05')
const EL_NINO_PROVA = noPeriodo('2026-08', '2026-12')
const TESTE = (r) => r.inicio >= DESDE

// pares longos com o GOES vendo fogo ativo em pelo menos metade das horas
const casos = new Map(lerCasos().map((c) => [c.id, c]))
const goes = ler(join(TRABALHO, 'goes_casos.json'))
const ativos = new Set(
  Object.entries(goes)
    .filter(([id, g]) => casos.has(id) && atividadeDoCaso(casos.get(id), g).fracaoAtiva >= 0.5)
    .map(([id]) => id),
)

const mediana = (v) => (v.length ? [...v].sort((a, b) => a - b)[Math.floor(v.length / 2)] : null)
function medir(lista) {
  const v = lista.filter((r) => r.avancoObs >= CELULA)
  const razoes = v.map((r) => Math.max(r.avancoSim, CELULA / 2) / r.avancoObs)
  return {
    pares: v.length,
    dentroDoDobro: v.length ? razoes.filter((x) => x >= 0.5 && x <= 2).length / v.length : null,
    razaoMediana: mediana(razoes),
    perigoso: v.length ? razoes.filter((x) => x < 0.5).length / v.length : null,
  }
}
const cobertura = (lista) => {
  const v = lista.filter((r) => r.avancoObs >= CELULA)
  return v.length ? v.filter((r) => r.avancoSim >= r.avancoObs).length / v.length : null
}

const equipe = await montarEquipe({ maxHoras: 12 })
const saida = { piso: PISO, longosAtivosNaAmostra: ativos.size, candidatos: {} }
const pct = (x) => (x == null ? '-' : `${(100 * x).toFixed(1)}%`)
console.log(`piso de medida: ${Math.round(PISO)} m; pares longos ativos na amostra do GOES: ${ativos.size}`)
for (const [nome, ajustes] of Object.entries(CANDIDATOS)) {
  const provavel = await equipe.avaliar({ ajustes, umidadeSerrapilheira: 15 })
  const pior = await equipe.avaliar({ ajustes, umidadeSerrapilheira: 15, variacoes: VARIACOES })
  const curtosAcima = (f) => provavel.filter((r) => r.horas <= 3 && r.avancoObs >= PISO && f(r))
  const longosAtivos = (f) => provavel.filter((r) => r.horas >= 6 && ativos.has(r.id) && f(r))
  const c = {
    elNinoEscolha: { curtos: medir(curtosAcima(EL_NINO_ESCOLHA)), longosAtivos: medir(longosAtivos(EL_NINO_ESCOLHA)) },
    elNinoProva: { curtos: medir(curtosAcima(EL_NINO_PROVA)), longosAtivos: medir(longosAtivos(EL_NINO_PROVA)) },
    populacaoInteira: {
      curtosTeste: medir(provavel.filter((r) => r.horas <= 3 && TESTE(r))),
      longosTeste: medir(provavel.filter((r) => r.horas >= 6 && TESTE(r))),
    },
    piorCaso: {
      elNinoEscolha: cobertura(pior.filter((r) => r.horas <= 3 && EL_NINO_ESCOLHA(r))),
      elNinoProva: cobertura(pior.filter((r) => r.horas <= 3 && EL_NINO_PROVA(r))),
    },
  }
  c.cumpre =
    c.populacaoInteira.curtosTeste.dentroDoDobro >= 0.6 && c.piorCaso.elNinoEscolha >= 0.8 && c.piorCaso.elNinoProva >= 0.8
  saida.candidatos[nome] = c
  const t = (m) => `${pct(m.dentroDoDobro)} | ${m.razaoMediana?.toFixed(2) ?? '-'} | perigoso ${pct(m.perigoso)} (${m.pares})`
  console.log(`\n${nome}${c.cumpre ? '' : '  [não cumpre as condições]'}`)
  console.log(`  El Niño 23-24, curtos acima do piso: ${t(c.elNinoEscolha.curtos)}`)
  console.log(`  El Niño 23-24, longos ativos:       ${t(c.elNinoEscolha.longosAtivos)}`)
  console.log(`  El Niño 2026, curtos acima do piso: ${t(c.elNinoProva.curtos)}`)
  console.log(`  El Niño 2026, longos ativos:       ${t(c.elNinoProva.longosAtivos)}`)
  console.log(`  Teste inteiro, curtos:              ${t(c.populacaoInteira.curtosTeste)}`)
  console.log(`  Teste inteiro, longos:              ${t(c.populacaoInteira.longosTeste)}`)
  console.log(`  Pior caso cobre (curtos): El Niño 23-24 ${pct(c.piorCaso.elNinoEscolha)}, El Niño 2026 ${pct(c.piorCaso.elNinoProva)}`)
}
await equipe.encerrar()
const elegiveis = Object.entries(saida.candidatos).filter(([, c]) => c.cumpre && c.elNinoEscolha.longosAtivos.perigoso != null)
elegiveis.sort((a, b) => a[1].elNinoEscolha.longosAtivos.perigoso - b[1].elNinoEscolha.longosAtivos.perigoso)
saida.escolhido = elegiveis[0]?.[0] ?? null
console.log(`\nEscolhido pela regra (menor parcela perigosa nos longos ativos do El Niño 23-24, entre os que cumprem): ${saida.escolhido}`)
writeFileSync(join(TRABALHO, 'escolha_final.json'), JSON.stringify(saida, null, 1))
