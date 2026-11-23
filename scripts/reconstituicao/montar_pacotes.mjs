// Guarda os dados de cada evento da vitrine (passagens do Painel do Fogo, vento e
// chuva do Open-Meteo) em public/dados/reconstituicao/pacotes/<id>.json, para a
// reconstituição abrir sem esses dois serviços (ADR 0007).
//
// Para cada evento: busca na rede, monta o pacote, e confere que a reconstituição
// feita com o pacote dá o MESMO resultado da feita com a rede (as medidas das duas
// leituras, bit a bit). Só grava o pacote que passou na conferência.
//
// Uso:  node scripts/reconstituicao/montar_pacotes.mjs [id ...]   (sem ids: toda a vitrine)

import { mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buscarClimaPassado, buscarMataNaData } from '../../src/reconstituicao/clima_passado.js'
import { escolherJanela } from '../../src/reconstituicao/janela.js'
import { agruparObservacoes } from '../../src/reconstituicao/observacoes.js'
import { desempacotar, empacotar } from '../../src/reconstituicao/pacote.js'
import { buscarPassagens } from '../../src/reconstituicao/passagens.js'
import { CURA_DO_CAPIM } from '../../src/reconstituicao/reconstituir.js'
import { alinharVitrine } from './alinhar_vitrine.mjs'
import { rodarEvento } from './lib.mjs'

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const PASTA = join(RAIZ, 'public', 'dados', 'reconstituicao')
const HORA = 3600000

const vitrine = JSON.parse(readFileSync(join(PASTA, 'vitrine.json'), 'utf8'))
const ids = process.argv.length > 2 ? process.argv.slice(2).map(Number) : vitrine.eventos.map((e) => e.id)
const gerado = new Date(Date.now() - 4 * HORA).toISOString().slice(0, 10) // dia em Boa Vista
const combustivel = (await import('../calibracao/lib.mjs')).carregarCombustivel()

// o serviço do Censipam derruba conexões de vez em quando: tenta de novo, devagar
async function insistir(fazer, vezes = 5) {
  for (let i = 1; ; i++) {
    try {
      return await fazer()
    } catch (erro) {
      if (i >= vezes) throw erro
      await new Promise((ok) => setTimeout(ok, 3000 * i))
    }
  }
}

mkdirSync(join(PASTA, 'pacotes'), { recursive: true })
let total = 0
for (const id of ids) {
  const observacoes = agruparObservacoes(await insistir(() => buscarPassagens(id)))
  const { janela, motivo } = escolherJanela(observacoes, combustivel.meta)
  if (!janela) throw new Error(`Evento ${id}: ${motivo}`)
  const { lat, lon } = janela.centro
  const mata = await insistir(() => buscarMataNaData({ lat, lon, data: observacoes[0].tempo }))
  const base = { curaCapim: CURA_DO_CAPIM, umidadeSerrapilheira: mata.umidade }
  const climas = await insistir(() => buscarClimaPassado({ lat, lon, inicio: observacoes[0].tempo, fim: observacoes.at(-1).tempo + 24 * HORA }, base))

  const pacote = empacotar({ id, gerado, observacoes, mata, climas })
  // o pacote passa pelo mesmo caminho que o arquivo: texto e de volta
  const lido = JSON.parse(JSON.stringify(pacote))

  const pelaRede = await insistir(() => rodarEvento(id, { combustivel }))
  const peloPacote = await rodarEvento(id, {
    combustivel,
    buscar: async () => lido.observacoes,
    mata: async () => lido.mata,
    clima: async (_, baseDoClima) => desempacotar(lido, baseDoClima).climas,
  })
  if (JSON.stringify(pelaRede) !== JSON.stringify(peloPacote)) {
    throw new Error(`Evento ${id}: o resultado com o pacote difere do resultado com a rede; pacote não gravado`)
  }

  const arquivo = join(PASTA, 'pacotes', `${id}.json`)
  writeFileSync(arquivo, JSON.stringify(pacote))
  const bytes = statSync(arquivo).size
  total += bytes
  console.log(`${id}: ${observacoes.length} observações, ${climas.length} horas, ${(bytes / 1024).toFixed(0)} KB, igual ao da rede`)
}
alinharVitrine() // a lista da vitrine passa a dizer o mesmo que a ficha
console.log(`Total: ${(total / 1024).toFixed(0)} KB (${ids.length} pacotes)`)
