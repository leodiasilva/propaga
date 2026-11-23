import { CLASSE, classeBase } from './parametros.js'
import { comportamento, fatorDeDeclive, taxaNaDirecao } from './taxa.js'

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

// a cópia do motor em GPU (scripts/gpu/) usa a mesma vizinhança
export { VIZINHOS }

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
 * @param {{nx: number, ny: number, celula: number, classes: Uint8Array, elevacao?: Float32Array, linhas?: Uint8Array}} grade
 *   `elevacao` é a altitude de cada célula em metros (NaN onde não se sabe).
 *   `linhas` é o código da estrada ou do rio que passa em cada célula (0 =
 *   nenhum; ver src/estradas.js); com `ajustes.linhas`, atravessar a célula
 *   custa o tempo vezes o atrito daquele código.
 *   `celula` é o lado da célula em metros; a linha 0 é a mais ao norte.
 * @param {object|object[]} clima ventoKmh, ventoDe (graus, de onde o vento vem),
 *   umidadeCapim, curaCapim, umidadeSerrapilheira. Pode ser uma lista com um
 *   clima por hora, a partir da ignição; a última hora vale daí em diante.
 * @param {{col: number, lin: number}|{col: number, lin: number}[]} ignicao
 *   uma célula ou uma lista de células que já estão em chamas.
 * @param {{tempoMaximo?: number, ajustes?: object}} [opcoes] `tempoMaximo` em
 *   minutos (além disso não calcula); `ajustes` são os multiplicadores de
 *   calibração de taxa.js.
 * @returns {{chegada: Float64Array}} minutos desde a ignição; Infinity onde o
 *   fogo não chega.
 */
export function simular(grade, clima, ignicao, { tempoMaximo = Infinity, ajustes } = {}) {
  const { nx, ny, celula, classes, elevacao } = grade
  // atrito de atravessar estradas e rios, por código de linha (1 = nenhum)
  const atritos = grade.linhas && ajustes?.linhas ? grade.linhas : null
  const atritoDe = new Float64Array(256).fill(1)
  if (atritos) for (const [codigo, atrito] of Object.entries(ajustes.linhas)) atritoDe[Number(codigo)] = atrito
  const chegada = new Float64Array(nx * ny).fill(Infinity)

  const climas = Array.isArray(clima) ? clima : [clima]
  const nHoras = climas.length
  const classesPresentes = [...new Set(classes)]

  // Para cada hora, classe e direção: minutos por metro percorrido.
  const nClasses = 256
  const passoHora = nClasses * N_VIZ
  const minPorMetro = new Float64Array(nHoras * passoHora).fill(Infinity)
  const queima = new Uint8Array(nHoras * nClasses)
  climas.forEach((c, hora) => {
    // A cabeça do fogo vai para onde o vento sopra: o oposto de onde ele vem.
    const azimuteCabeca = (((c.ventoDe ?? 0) + 180) * Math.PI) / 180
    for (const classe of classesPresentes) {
      const fogo = comportamento(classe, c, ajustes)
      // opcional, para pesquisa: com `ajustes.decaimento`, a taxa cai à metade a
      // cada `meiaVidaHoras` (o fogo enfraquecendo com as horas); com
      // `mataNaoEnfraquece`, a mata em condição de queimar fica de fora.
      // Testado e não adotado (docs/pesquisa/calibracao.md): o motor em uso
      // (variante B, calibracao.json) não tem `decaimento`, e o trecho não age
      const enfraquece =
        ajustes?.decaimento && !(ajustes.decaimento.mataNaoEnfraquece && classeBase(classe) === CLASSE.FLORESTA)
      if (enfraquece) fogo.cabeca *= 0.5 ** ((hora + 0.5) / ajustes.decaimento.meiaVidaHoras)
      if (!(fogo.cabeca > 0)) continue
      queima[hora * nClasses + classe] = 1
      for (let k = 0; k < N_VIZ; k++) {
        const taxa = taxaNaDirecao(fogo, VIZINHOS[k].azimute - azimuteCabeca)
        minPorMetro[hora * passoHora + classe * N_VIZ + k] = 1 / taxa
      }
    }
  })

  const dentro = (col, lin) => col >= 0 && col < nx && lin >= 0 && lin < ny
  // A ignição pode ser uma célula ou várias (a frente de um incêndio em curso).
  // Entram só as que estão na grade e têm combustível em alguma hora.
  const inicios = (Array.isArray(ignicao) ? ignicao : [ignicao])
    .filter(({ col, lin }) => dentro(col, lin))
    .map(({ col, lin }) => lin * nx + col)
    .filter((celulaInicial) => climas.some((_, h) => queima[h * nClasses + classes[celulaInicial]]))
  if (inicios.length === 0) return { chegada }

  /**
   * Minutos para o fogo percorrer o passo inteiro até o vizinho k, com o
   * clima de uma hora. Infinity se, nessa hora, algo no caminho não queima.
   */
  function minutosDoPasso(hora, col, lin, k) {
    const v = VIZINHOS[k]
    const q = hora * nClasses
    const m = hora * passoHora
    for (const [pc, pl] of v.cantos) {
      if (!queima[q + classes[(lin + pl) * nx + col + pc]]) return Infinity
    }
    // soma o tempo gasto em cada célula atravessada
    let minutosPorMetro = 0
    for (const [pc, pl, fracao] of v.trechos) {
      const indice = (lin + pl) * nx + col + pc
      const classe = classes[indice]
      if (!queima[q + classe]) return Infinity
      const atrito = atritos ? atritoDe[atritos[indice]] : 1
      minutosPorMetro += fracao * minPorMetro[m + classe * N_VIZ + k] * atrito
    }
    const metros = v.distancia * celula
    if (!elevacao) return minutosPorMetro * metros
    // a declividade do passo acelera a subida e freia a descida
    const dz = elevacao[(lin + v.dl) * nx + col + v.dc] - elevacao[lin * nx + col]
    return (minutosPorMetro * metros) / fatorDeDeclive(dz, metros)
  }

  const fila = new Fila()
  for (const celulaInicial of inicios) {
    chegada[celulaInicial] = 0
    fila.inserir(0, celulaInicial)
  }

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

      // Percorre o passo hora a hora: se ele não termina dentro da hora
      // atual, o que falta segue no ritmo da hora seguinte.
      let t = tempo
      let resto = 1 // fração do passo ainda por percorrer
      for (;;) {
        const hora = Math.min(nHoras - 1, Math.floor(t / 60))
        const ultima = hora === nHoras - 1
        const fimDaHora = ultima ? Infinity : (hora + 1) * 60
        const minutos = minutosDoPasso(hora, col, lin, k)
        if (t + resto * minutos <= fimDaHora) {
          t += resto * minutos
          break
        }
        if (ultima) continue vizinhos
        if (minutos < Infinity) resto -= (fimDaHora - t) / minutos
        t = fimDaHora
        if (t > tempoMaximo) continue vizinhos
      }

      if (t < chegada[destino] && t <= tempoMaximo) {
        chegada[destino] = t
        fila.inserir(t, destino)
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
