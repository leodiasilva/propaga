// Exporta os pares curtos de teste com o avanço observado e o simulado pelo
// motor adotado (cenário provável e pior caso), numa tabela pequena que vai no
// repositório. Com ela, qualquer pessoa refaz os números publicados da
// validação de até 3 h (dentro do dobro, razão mediana, erro perigoso, linha
// de base constante, correlação, direção) sem baixar os dados brutos nem rodar
// o motor em milhares de casos. Revisão de 29/11/2026.
//
// O pior caso aqui usa a mata na umidade da calibração (15%), como em
// escolha_final.mjs. A cobertura publicada de 87% foi medida com a mata
// automática pelos dias sem chuva (espalhamento.mjs, 496 casos com o dado do
// INPE), por isso o número desta tabela é um pouco diferente.
//
// Uso: node scripts/reproducao/exportar_pares.mjs
// Saída: docs/reproducao/pares_de_teste.csv

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { VARIACOES } from '../../src/cenarios.js'
import { montarEquipe } from '../calibracao/equipe.mjs'

const AQUI = dirname(fileURLToPath(import.meta.url))
const RAIZ = join(AQUI, '..', '..')
const calibracao = JSON.parse(readFileSync(join(RAIZ, 'src', 'motor', 'calibracao.json'), 'utf8'))
const parametros = { ajustes: calibracao.ajustes, umidadeSerrapilheira: calibracao.umidadeSerrapilheira }

const equipe = await montarEquipe({ de: calibracao.validacao.desde, maxHoras: calibracao.validacao.maxHoras })
const provavel = await equipe.avaliar(parametros)
const pior = new Map((await equipe.avaliar({ ...parametros, variacoes: VARIACOES })).map((r) => [r.id, r]))
await equipe.encerrar()

// precisão inteira: muitas razões caem exatamente em 0,5 ou 2, e arredondar muda a contagem
const metros = (x) => (Number.isFinite(x) ? String(x) : '')
const linhas = provavel
  .sort((a, b) => (a.id < b.id ? -1 : 1))
  .map((r) =>
    [
      r.id.split('_')[0],
      r.inicio,
      r.horas,
      r.classe,
      metros(r.avancoObs),
      metros(r.avancoSim),
      metros(pior.get(r.id)?.avancoSim),
      r.erroDirecao == null ? '' : String(r.erroDirecao),
    ].join(','),
  )
const cabecalho = 'evento,inicio_utc,horas,classe,avanco_observado_m,avanco_simulado_m,avanco_pior_caso_m,erro_direcao_graus'
mkdirSync(join(RAIZ, 'docs', 'reproducao'), { recursive: true })
writeFileSync(join(RAIZ, 'docs', 'reproducao', 'pares_de_teste.csv'), `${[cabecalho, ...linhas].join('\n')}\n`)
console.log(`${linhas.length} pares gravados em docs/reproducao/pares_de_teste.csv`)
