// Reconstitui um incêndio passado no Node, com o mesmo código da tela, e mede
// o acerto da simulação contra as passagens de satélite, em duas leituras:
// fogo típico (ajustes do produto, com meia-vida) e fogo livre (sem ela).
//
// Uso:  node scripts/reconstituicao/rodar_evento.mjs <id do evento>
// Saída: tabela por passagem, as quatro medidas e dados/trabalho/reconstituicao_<id>.json

import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { rodarEvento } from './lib.mjs'

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const id = process.argv[2]
if (!id) {
  console.error('Uso: node scripts/reconstituicao/rodar_evento.mjs <id do evento>')
  process.exit(2)
}

const local = (ms) => new Date(ms).toLocaleString('pt-BR', { timeZone: 'America/Boa_Vista', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
const pct = (x) => (x == null ? '-' : `${Math.round(x * 100)}%`)
const num = (x, casas = 2) => (x == null ? '-' : x.toFixed(casas))

try {
  const r = await rodarEvento(id)
  const { tipico, livre } = r.leituras
  console.log(`Evento ${r.id}: ${r.observacoes} observações, de ${local(r.inicio)} a ${local(r.fim)} (Boa Vista)`)
  console.log(`Domínio: ${r.fonte}. Janela de ${r.janela.n} células. Mata: ${r.mata.diasSemChuva} dias sem chuva.`)
  for (const aviso of r.avisos) console.log(`Aviso: ${aviso}`)

  console.log('\n  k  de            até           h     novas  alcançadas (típico / livre)  simuladas (típico / livre)')
  tipico.segmentos.forEach((s, i) => {
    const l = livre.segmentos[i]
    const alcancadas = `${s.alcancadas} / ${l.alcancadas}`.padStart(26)
    const simuladas = `${s.simuladas} / ${l.simuladas}`.padStart(25)
    console.log(`${String(s.k).padStart(3)}  ${local(s.de)}  ${local(s.ate)}  ${s.horas.toFixed(1).padStart(4)}  ${String(s.novas).padStart(5)}  ${alcancadas}  ${simuladas}`)
  })

  console.log('\nMedidas da reconstituição a cada passagem:')
  console.log(`  ${''.padEnd(38)}${tipico.rotulo.padStart(12)}${livre.rotulo.padStart(12)}`)
  const linha = (nome, f) => console.log(`  ${nome.padEnd(38)}${f(tipico.medidas).padStart(12)}${f(livre.medidas).padStart(12)}`)
  linha('erro de hora (mediana, h)', (m) => num(m.erroDeHoraMedianaHoras))
  linha('acerto da ordem (tau-b)', (m) => num(m.acertoDaOrdem))
  linha('razão de velocidade (sim/obs)', (m) => num(m.razaoDeVelocidade))
  linha('alcance até a passagem seguinte', (m) => pct(m.alcance))

  const saida = join(RAIZ, 'dados', 'trabalho', `reconstituicao_${r.id}.json`)
  mkdirSync(dirname(saida), { recursive: true })
  writeFileSync(saida, JSON.stringify(r, null, 1))
  console.log(`\nGravado em ${saida}`)
} catch (erro) {
  console.error(`Não foi possível reconstituir: ${erro.message}`)
  process.exit(1)
}
