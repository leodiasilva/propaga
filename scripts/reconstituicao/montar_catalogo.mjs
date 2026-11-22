// Monta o catálogo de eventos de fogo que dá para reconstituir.
//
// Entrada:  dados/brutos/censipam/mv_indicadores_queimadas_AAAA-MM.json
//           (baixados por scripts/calibracao/baixar_censipam.py; fora do git)
// Saída:    public/dados/reconstituicao/catalogo.json
//
// Uso:  node scripts/reconstituicao/montar_catalogo.mjs

import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { montarCatalogo } from '../../src/reconstituicao/catalogo.js'
import { agruparObservacoes } from '../../src/reconstituicao/observacoes.js'

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const ORIGEM = join(RAIZ, 'dados', 'brutos', 'censipam')
const DESTINO = join(RAIZ, 'public', 'dados', 'reconstituicao', 'catalogo.json')

// por evento: passagens sem geometria (só tempo, área e focos) e a geometria da
// passagem de maior área, que dá o centro; poupa memória nos meses de 90 MB
const porEvento = new Map()
const arquivos = readdirSync(ORIGEM).filter((a) => /^mv_indicadores_queimadas_\d{4}-\d{2}\.json$/.test(a)).sort()
for (const arquivo of arquivos) {
  const { features } = JSON.parse(readFileSync(join(ORIGEM, arquivo), 'utf8'))
  for (const f of features) {
    if (!f.geometry) continue
    const p = f.properties
    let evento = porEvento.get(p.id_evento)
    if (!evento) porEvento.set(p.id_evento, (evento = { passagens: [], maior: { areaHa: -1, geometria: null } }))
    evento.passagens.push({ tempo: Date.parse(p.dt_passagem), areaHa: p.area_acumulada_ha, focos: p.q_focos, geometria: null })
    if (p.area_acumulada_ha > evento.maior.areaHa) evento.maior = { areaHa: p.area_acumulada_ha, geometria: f.geometry }
  }
  console.log(`${arquivo}: ${porEvento.size} eventos até aqui`)
}

const observacoesPorEvento = new Map()
for (const [id, { passagens, maior }] of porEvento) {
  const observacoes = agruparObservacoes(passagens)
  if (observacoes.length) observacoes.at(-1).geometria = maior.geometria
  observacoesPorEvento.set(id, observacoes)
}

const catalogo = montarCatalogo(observacoesPorEvento)
mkdirSync(dirname(DESTINO), { recursive: true })
writeFileSync(DESTINO, JSON.stringify({ gerado: new Date().toISOString().slice(0, 10), ...catalogo }))
const kb = Math.round(statSync(DESTINO).size / 1024)
console.log(`\n${porEvento.size} eventos lidos, ${catalogo.eventos.length} no catálogo (3 observações ou mais, em Roraima).`)
console.log(`${DESTINO}: ${kb} KB`)
