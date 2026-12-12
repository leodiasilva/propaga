// Medida agregada da reconstituição: roda a leitura a cada passagem (fogo típico
// e fogo livre) numa amostra sorteada do catálogo, com semente fixa, e grava a
// distribuição das medidas. É a resposta a "vocês só mostraram os casos bons".
//
// Sorteio sem critério de qualidade: entram todos os eventos do catálogo (3
// observações ou mais, em Roraima). O que não pôde ser reconstituído (evento
// grande demais para a janela, fora da grade, falha de rede) fica na lista de
// excluídos, com o motivo, e não some da conta.
//
// Retoma de onde parou: se `dados/trabalho/medida_agregada.json` já tem a mesma
// semente e o mesmo tamanho, pula os eventos feitos.
//
// Uso:  node scripts/reconstituicao/medida_agregada.mjs [quantos eventos = 300] [semente = 20261122]
// Saída: dados/trabalho/medida_agregada.json (tudo) e
//        public/dados/reconstituicao/medida_agregada.json (só o resumo, para a tela)

import { execSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { resumirAgregada, sortear } from '../../src/reconstituicao/agregada.js'
import { lerAjustes, rodarEvento } from './lib.mjs'

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const CATALOGO = join(RAIZ, 'public', 'dados', 'reconstituicao', 'catalogo.json')
const COMPLETO = join(RAIZ, 'dados', 'trabalho', 'medida_agregada.json')
const RESUMO = join(RAIZ, 'public', 'dados', 'reconstituicao', 'medida_agregada.json')

const quantos = Number(process.argv[2] ?? 300)
const semente = Number(process.argv[3] ?? 20261122)

// nenhuma consulta fica pendurada para sempre
const buscarOriginal = globalThis.fetch
globalThis.fetch = (url, opcoes) => buscarOriginal(url, { signal: AbortSignal.timeout(60000), ...opcoes })

const catalogo = JSON.parse(readFileSync(CATALOGO, 'utf8'))
const ids = sortear(catalogo.eventos.map((e) => e[0]), quantos, semente)

// com que versão dos ajustes do motor os números saem (para não misturar com uma recalibração)
const ajustesCommit = execSync('git log -1 --format=%h -- src/motor/calibracao.json', { cwd: RAIZ, encoding: 'utf8' }).trim()
const meiaVidaHoras = lerAjustes().decaimento?.meiaVidaHoras ?? null

let estado = { semente, quantos, ajustesCommit, resultados: [], excluidos: [] }
if (existsSync(COMPLETO)) {
  const anterior = JSON.parse(readFileSync(COMPLETO, 'utf8'))
  if (anterior.semente === semente && anterior.quantos === quantos && anterior.ajustesCommit === ajustesCommit) estado = anterior
}
const feitos = new Set([...estado.resultados.map((r) => r.id), ...estado.excluidos.map((e) => e.id)])

const salvar = () => {
  mkdirSync(dirname(COMPLETO), { recursive: true })
  writeFileSync(COMPLETO, JSON.stringify(estado))
}

console.log(`${ids.length} eventos sorteados (semente ${semente}); ${feitos.size} já feitos.`)
const combustivel = (await import('../calibracao/lib.mjs')).carregarCombustivel()
let n = 0
for (const id of ids) {
  if (feitos.has(id)) continue
  try {
    const r = await rodarEvento(id, { combustivel })
    estado.resultados.push({ id, observacoes: r.observacoes, fonte: r.fonte, leituras: { tipico: { medidas: r.leituras.tipico.medidas }, livre: { medidas: r.leituras.livre.medidas } } })
  } catch (erro) {
    estado.excluidos.push({ id, motivo: erro.message.replace(/Evento \d+:? ?/, '').slice(0, 120) })
  }
  n++
  if (n % 10 === 0) {
    salvar()
    console.log(`${estado.resultados.length + estado.excluidos.length}/${ids.length} (${estado.excluidos.length} excluídos)`)
  }
  await new Promise((ok) => setTimeout(ok, 250)) // gentileza com os serviços
}
salvar()

const resumo = resumirAgregada(estado.resultados)
const motivos = {}
for (const e of estado.excluidos) {
  const grupo = e.motivo.replace(/\(\d+ células de lado; o máximo é \d+\)/, '').replace(/\(\d+\)/, '').trim()
  motivos[grupo] = (motivos[grupo] ?? 0) + 1
}
const publico = {
  gerado: new Date().toISOString().slice(0, 10),
  semente,
  ajustesCommit,
  meiaVidaHoras,
  sorteados: ids.length,
  reconstituidos: estado.resultados.length,
  excluidos: motivos,
  ...resumo,
}
mkdirSync(dirname(RESUMO), { recursive: true })
writeFileSync(RESUMO, JSON.stringify(publico)) // minificado, como todo .json de public/dados (src/peso.test.js confere)

const pct = (x) => (x == null ? '-' : `${Math.round(100 * x)}%`)
const num = (x) => (x == null ? '-' : x.toFixed(2))
console.log(`\n${publico.reconstituidos} reconstituídos de ${publico.sorteados} sorteados. Excluídos:`, motivos)
for (const leitura of ['tipico', 'livre']) {
  const m = publico.medidas[leitura]
  console.log(`\n${leitura === 'tipico' ? 'Fogo típico' : 'Fogo livre'} (mediana, faixa de 25% a 75%):`)
  console.log(`  erro de hora: ${num(m.erroDeHoraMedianaHoras.mediana)} h (${num(m.erroDeHoraMedianaHoras.p25)} a ${num(m.erroDeHoraMedianaHoras.p75)})`)
  console.log(`  ordem (tau-b): ${num(m.acertoDaOrdem.mediana)} (${num(m.acertoDaOrdem.p25)} a ${num(m.acertoDaOrdem.p75)})`)
  console.log(`  velocidade: ${num(m.razaoDeVelocidade.mediana)}× (${num(m.razaoDeVelocidade.p25)} a ${num(m.razaoDeVelocidade.p75)})`)
  console.log(`  alcance: ${pct(m.alcance.mediana)} (${pct(m.alcance.p25)} a ${pct(m.alcance.p75)})`)
}
console.log(`\nO fogo real fica entre o típico e o livre (velocidade) em ${publico.entreAsDuas.eventos} de ${publico.entreAsDuas.n} eventos (${pct(publico.entreAsDuas.fracao)}).`)
console.log(`Gravado em ${COMPLETO} e ${RESUMO}`)
