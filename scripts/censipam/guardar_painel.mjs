// Guarda um retrato dos fogos de agora (eventos, frentes e alertas do Painel do
// Fogo do Censipam) em public/dados/painel_reserva.json. A demo só usa esse
// arquivo quando o Censipam não responde e o navegador não tem cópia própria:
// assim quem abre pela primeira vez com o serviço fora do ar vê os fogos do dia
// em que o retrato foi tirado, com a data à vista, em vez de um mapa vazio.
//
// Rodar de novo antes de cada envio ao GitHub, para a reserva ser a mais nova possível.
//
// Uso:  node scripts/censipam/guardar_painel.mjs

import { statSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buscarPainel } from '../../src/censipam.js'
import { CAIXA_RORAIMA } from '../../src/regiao.js'

const DESTINO = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'public', 'dados', 'painel_reserva.json')

/** Cinco casas decimais (cerca de 1 m) bastam para o mapa e deixam o arquivo menor. */
const arredondar = (coords) => (typeof coords[0] === 'number' ? coords.map((c) => Math.round(c * 1e5) / 1e5) : coords.map(arredondar))
const enxugar = (geojson) => ({
  type: 'FeatureCollection',
  features: geojson.features.map((f) => ({ type: 'Feature', geometry: { ...f.geometry, coordinates: arredondar(f.geometry.coordinates) }, properties: f.properties })),
})

const painel = await buscarPainel(CAIXA_RORAIMA)
if (painel.doCache) throw new Error('O Censipam não respondeu: a reserva não foi gravada.')
const reserva = { quando: painel.quando, eventos: enxugar(painel.eventos), frentes: enxugar(painel.frentes), alertas: enxugar(painel.alertas) }
writeFileSync(DESTINO, JSON.stringify(reserva))
console.log(
  `${reserva.eventos.features.length} eventos, ${reserva.frentes.features.length} frentes e ${reserva.alertas.features.length} alertas de ${reserva.quando}: ` +
    `${Math.round(statSync(DESTINO).size / 1024)} KB em ${DESTINO}`,
)
