// Monta os casos de calibração a partir das passagens de satélite do Censipam.
//
// Um caso é um par de observações seguidas do mesmo evento de fogo:
//   - antes:  perímetro acumulado até a observação anterior (pode não existir)
//   - inicio: perímetro acumulado na hora A
//   - fim:    perímetro acumulado na hora B, de 1 a 12 horas depois
// O motor parte do que queimou entre "antes" e "inicio" (a frente ativa) e a
// simulação é comparada com o que cresceu entre "inicio" e "fim".
//
// Passagens a menos de 30 minutos uma da outra (dois satélites em sequência)
// contam como uma só observação.
//
// Entrada:  dados/brutos/censipam/mv_indicadores_queimadas_AAAA-MM.json
// Saída:    dados/trabalho/casos.ndjson (um caso por linha)
//
// Uso:  node scripts/calibracao/montar_casos.mjs

import { createWriteStream, readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { centroDasGeometrias } from '../../src/rasterizar.js'
import { CAIXA_RORAIMA, dentroDaCaixa } from '../../src/regiao.js'

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const ORIGEM = join(RAIZ, 'dados', 'brutos', 'censipam')
const DESTINO = join(RAIZ, 'dados', 'trabalho', 'casos.ndjson')

const MESMA_OBSERVACAO_MIN = 30
const INTERVALO_MIN_H = 1
const INTERVALO_MAX_H = 12

/** Lê todos os meses e agrupa as passagens por evento. */
function lerPassagens() {
  const porEvento = new Map()
  const arquivos = readdirSync(ORIGEM).filter((a) => /^mv_indicadores_queimadas_\d{4}-\d{2}\.json$/.test(a))
  for (const arquivo of arquivos.sort()) {
    const { features } = JSON.parse(readFileSync(join(ORIGEM, arquivo), 'utf8'))
    for (const f of features) {
      if (!f.geometry) continue
      const p = f.properties
      const passagem = {
        tempo: Date.parse(p.dt_passagem),
        areaHa: p.area_acumulada_ha,
        focos: p.q_focos,
        frp: p.frp_med,
        geometria: f.geometry,
      }
      if (!porEvento.has(p.id_evento)) porEvento.set(p.id_evento, [])
      porEvento.get(p.id_evento).push(passagem)
    }
  }
  return porEvento
}

/** Junta passagens quase simultâneas: fica a última, que é a mais completa. */
function observacoes(passagens) {
  passagens.sort((a, b) => a.tempo - b.tempo)
  const lista = []
  for (const p of passagens) {
    const ultima = lista.at(-1)
    if (ultima && (p.tempo - ultima.tempo) / 60000 <= MESMA_OBSERVACAO_MIN) {
      // o perímetro é acumulado: a passagem com mais área contém a outra
      if (p.areaHa >= ultima.areaHa) lista[lista.length - 1] = { ...p, focos: ultima.focos + p.focos }
    } else {
      lista.push(p)
    }
  }
  return lista
}

const porEvento = lerPassagens()
const saida = createWriteStream(DESTINO)
const resumo = { eventos: porEvento.size, casos: 0, comCrescimento: 0, porAno: {} }

for (const [idEvento, passagens] of porEvento) {
  const obs = observacoes(passagens)
  for (let i = 1; i < obs.length; i++) {
    const inicio = obs[i - 1]
    const fim = obs[i]
    const horas = (fim.tempo - inicio.tempo) / 3600000
    if (horas < INTERVALO_MIN_H || horas > INTERVALO_MAX_H) continue
    const centro = centroDasGeometrias([inicio.geometria])
    if (!centro || !dentroDaCaixa(centro.lon, centro.lat, CAIXA_RORAIMA)) continue

    const crescimentoHa = fim.areaHa - inicio.areaHa
    const caso = {
      id: `${idEvento}_${new Date(inicio.tempo).toISOString().slice(0, 16)}`,
      idEvento,
      inicio: new Date(inicio.tempo).toISOString(),
      fim: new Date(fim.tempo).toISOString(),
      horas: Math.round(horas * 100) / 100,
      centro,
      areaInicioHa: inicio.areaHa,
      crescimentoHa,
      focosInicio: inicio.focos,
      frpInicio: inicio.frp,
      antes: i >= 2 ? obs[i - 2].geometria : null,
      geometriaInicio: inicio.geometria,
      geometriaFim: fim.geometria,
    }
    saida.write(`${JSON.stringify(caso)}\n`)

    const ano = caso.inicio.slice(0, 4)
    resumo.casos++
    resumo.porAno[ano] ??= { casos: 0, comCrescimento: 0 }
    resumo.porAno[ano].casos++
    if (crescimentoHa > 1) {
      resumo.comCrescimento++
      resumo.porAno[ano].comCrescimento++
    }
  }
}

saida.end(() => console.log(JSON.stringify(resumo, null, 1)))
