import { comportamento, taxaNaDirecao } from './taxa.js'

// Raio da vizinhança, em células. O caminho mínimo só anda nas direções dos
// vizinhos, então a mancha é um polígono inscrito na elipse real: com poucas
// direções e vento forte ela vira um losango. Raio 6 dá 96 direções.
const RAIO = 6

const mdc = (a, b) => (b === 0 ? a : mdc(b, a % b))

/**
 * Vizinhos de uma célula. Cada um guarda os trechos do caminho reto até ele
 * (em quais células passa e que fração do percurso fica em cada uma) e as
 * células que o caminho só toca pelo canto. Assim o tempo de percurso soma o
 * combustível de tudo o que é atravessado, e o fogo não pula barreiras.
 */
const VIZINHOS = (() => {
  const lista = []
  for (let dl = -RAIO; dl <= RAIO; dl++) {
    for (let dc = -RAIO; dc <= RAIO; dc++) {
      if (mdc(Math.abs(dc), Math.abs(dl)) !== 1) continue // só direções distintas

      // instantes (0 a 1) em que a reta cruza uma borda de célula
      const cruzamentos = [0, 1]
      for (let i = 0; i < Math.abs(dc); i++) cruzamentos.push((i + 0.5) / Math.abs(dc))
      for (let j = 0; j < Math.abs(dl); j++) cruzamentos.push((j + 0.5) / Math.abs(dl))
      cruzamentos.sort((a, b) => a - b)

      const trechos = []
      const cantos = []
      for (let i = 1; i < cruzamentos.length; i++) {
        const t0 = cruzamentos[i - 1]
        const t1 = cruzamentos[i]
        if (t1 - t0 < 1e-9) {
          // duas bordas cruzadas no mesmo instante: a reta passa por um canto
          // e encosta nas duas células ao lado dele
          const x = t1 * dc
          const y = t1 * dl
          for (const cx of [Math.floor(x), Math.ceil(x)])
            for (const cy of [Math.floor(y), Math.ceil(y)]) cantos.push([cx, cy])
          continue
        }
        const meio = (t0 + t1) / 2
        trechos.push([Math.round(meio * dc), Math.round(meio * dl), t1 - t0])
      }

      lista.push({
        dc,
        dl,
        trechos,
        cantos,
        distancia: Math.hypot(dc, dl),
        // azimute do deslocamento: 0 = norte, sentido horário; a linha 0 é o norte
        azimute: Math.atan2(dc, -dl),
      })
    }
  }
  return lista
})()

const N_VIZ = VIZINHOS.length

/** Fila de prioridade mínima (heap binário) de pares (tempo, célula). */
class Fila {
  constructor() {
    this.tempos = []
    this.celulas = []
  }

  get vazia() {
    return this.tempos.length === 0
  }

  inserir(tempo, celula) {
    const { tempos, celulas } = this
    let i = tempos.length
    tempos.push(tempo)
    celulas.push(celula)
    while (i > 0) {
      const pai = (i - 1) >> 1
      if (tempos[pai] <= tempo) break
      tempos[i] = tempos[pai]
      celulas[i] = celulas[pai]
      i = pai
    }
    tempos[i] = tempo
    celulas[i] = celula
  }

  retirar() {
    const { tempos, celulas } = this
    const topo = [tempos[0], celulas[0]]
    const tempo = tempos.pop()
    const celula = celulas.pop()
    const n = tempos.length
    if (n > 0) {
      let i = 0
      for (;;) {
        let filho = 2 * i + 1
        if (filho >= n) break
        if (filho + 1 < n && tempos[filho + 1] < tempos[filho]) filho++
        if (tempos[filho] >= tempo) break
        tempos[i] = tempos[filho]
        celulas[i] = celulas[filho]
        i = filho
      }
      tempos[i] = tempo
      celulas[i] = celula
    }
    return topo
  }
}

/**
 * Calcula a hora de chegada do fogo em cada célula, por caminho mínimo
 * (Dijkstra), na linha do "minimum travel time" de Finney (2002).
 *
 * @param {{nx: number, ny: number, celula: number, classes: Uint8Array}} grade
 *   `celula` é o lado da célula em metros; a linha 0 é a mais ao norte.
 * @param {object} clima ventoKmh, ventoDe (graus, de onde o vento vem),
 *   umidadeCapim, curaCapim, umidadeSerrapilheira.
 * @param {{col: number, lin: number}} ignicao
 * @param {{tempoMaximo?: number}} [opcoes] minutos; além disso não calcula.
 * @returns {{chegada: Float64Array}} minutos desde a ignição; Infinity onde o
 *   fogo não chega.
 */
export function simular(grade, clima, ignicao, { tempoMaximo = Infinity } = {}) {
  const { nx, ny, celula, classes } = grade
  const chegada = new Float64Array(nx * ny).fill(Infinity)

  // A cabeça do fogo vai para onde o vento sopra: o oposto de onde ele vem.
  const azimuteCabeca = (((clima.ventoDe ?? 0) + 180) * Math.PI) / 180

  // Para cada classe e direção: minutos por metro percorrido.
  const nClasses = 256
  const minPorMetro = new Float64Array(nClasses * N_VIZ).fill(Infinity)
  const queima = new Uint8Array(nClasses)
  for (const classe of new Set(classes)) {
    const c = comportamento(classe, clima)
    if (!(c.cabeca > 0)) continue
    queima[classe] = 1
    for (let k = 0; k < N_VIZ; k++) {
      const v = VIZINHOS[k]
      const taxa = taxaNaDirecao(c, v.azimute - azimuteCabeca)
      minPorMetro[classe * N_VIZ + k] = 1 / taxa
    }
  }

  const inicio = ignicao.lin * nx + ignicao.col
  const dentro = (col, lin) => col >= 0 && col < nx && lin >= 0 && lin < ny
  if (!dentro(ignicao.col, ignicao.lin) || !queima[classes[inicio]]) return { chegada }

  const fila = new Fila()
  chegada[inicio] = 0
  fila.inserir(0, inicio)

  while (!fila.vazia) {
    const [tempo, atual] = fila.retirar()
    if (tempo > chegada[atual]) continue // entrada antiga da fila
    const col = atual % nx
    const lin = (atual - col) / nx

    vizinhos: for (let k = 0; k < N_VIZ; k++) {
      const v = VIZINHOS[k]
      const c2 = col + v.dc
      const l2 = lin + v.dl
      if (!dentro(c2, l2)) continue
      const destino = l2 * nx + c2
      if (!queima[classes[destino]]) continue

      for (const [pc, pl] of v.cantos) {
        if (!queima[classes[(lin + pl) * nx + col + pc]]) continue vizinhos
      }
      // soma o tempo gasto em cada célula atravessada
      let minutosPorMetro = 0
      for (const [pc, pl, fracao] of v.trechos) {
        const classe = classes[(lin + pl) * nx + col + pc]
        if (!queima[classe]) continue vizinhos
        minutosPorMetro += fracao * minPorMetro[classe * N_VIZ + k]
      }
      const novo = tempo + minutosPorMetro * v.distancia * celula
      if (novo < chegada[destino] && novo <= tempoMaximo) {
        chegada[destino] = novo
        fila.inserir(novo, destino)
      }
    }
  }

  return { chegada }
}

/** Área queimada (hectares) até `minutos` depois da ignição. */
export function areaQueimadaHa(chegada, minutos, celula) {
  let n = 0
  for (let i = 0; i < chegada.length; i++) if (chegada[i] <= minutos) n++
  return (n * celula * celula) / 10000
}
