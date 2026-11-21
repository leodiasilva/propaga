// Conferência: nos pares curtos, o crescimento observado vai a favor do vento?
// Se a convenção de direção estiver certa, o ângulo entre o crescimento
// observado e a direção para onde o vento sopra deve se concentrar perto de 0.
//
// Uso:  node scripts/calibracao/conferir_direcao.mjs [classe=1] [maxHoras=2]

import { CLASSE } from '../../src/motor/parametros.js'
import { carregarCombustivel, classeDaFrente, climaDoCaso, lerCasos, prepararCaso } from './lib.mjs'

const classe = Number(process.argv[2] ?? CLASSE.LAVRADO)
const maxHoras = Number(process.argv[3] ?? 2)
const combustivel = carregarCombustivel()

function centroide(celulas, n) {
  let c = 0
  let l = 0
  for (const i of celulas) {
    const col = i % n
    c += col
    l += (i - col) / n
  }
  return [c / celulas.length, l / celulas.length]
}

const angulos = []
for (const caso of lerCasos()) {
  if (caso.horas > maxHoras || caso.crescimentoHa < 20) continue
  const clima = climaDoCaso(caso)
  if (!clima) continue
  const preparo = prepararCaso(caso, combustivel)
  if (!preparo || preparo.observado.length < 5 || classeDaFrente(preparo) !== classe) continue
  const { n } = preparo
  const [fc, fl] = centroide(preparo.frente, n)
  const [oc, ol] = centroide(preparo.observado, n)
  // azimute do crescimento: 0 = norte, sentido horário (a linha cresce para o sul)
  const crescimento = (Math.atan2(oc - fc, -(ol - fl)) * 180) / Math.PI
  // média vetorial do vento no intervalo, para onde ele sopra
  let x = 0
  let y = 0
  for (const c of clima) {
    const para = ((c.ventoDe + 180) * Math.PI) / 180
    x += Math.sin(para) * c.ventoKmh
    y += Math.cos(para) * c.ventoKmh
  }
  const vento = (Math.atan2(x, y) * 180) / Math.PI
  angulos.push(((crescimento - vento + 540) % 360) - 180)
}

const faixas = [0, 30, 60, 90, 120, 150, 180]
const contagem = faixas.slice(1).map((limite, i) => angulos.filter((a) => Math.abs(a) >= faixas[i] && Math.abs(a) < limite).length)
const mediana = [...angulos].map(Math.abs).sort((a, b) => a - b)[angulos.length >> 1]
console.log(`casos: ${angulos.length}; diferença mediana entre crescimento e vento: ${mediana?.toFixed(0)} graus`)
faixas.slice(1).forEach((limite, i) => console.log(`${String(faixas[i]).padStart(3)} a ${limite} graus: ${contagem[i]}`))
console.log('(sem relação com o vento, cada faixa de 30 graus teria cerca de 1/6 dos casos)')
