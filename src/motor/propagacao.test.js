import { describe, expect, it } from 'vitest'
import { CLASSE } from './parametros.js'
import { comportamento } from './taxa.js'
import { areaQueimadaHa, simular } from './propagacao.js'

const CELULA = 30 // metros
const N = 81 // grade 81 x 81, ignição no centro
const MEIO = 40

const climaBase = {
  ventoKmh: 0,
  ventoDe: 0,
  umidadeCapim: 6,
  curaCapim: 100,
  umidadeSerrapilheira: 15,
}

function grade(classe = CLASSE.LAVRADO) {
  return { nx: N, ny: N, celula: CELULA, classes: new Uint8Array(N * N).fill(classe) }
}

const em = (col, lin) => lin * N + col

describe('hora de chegada em terreno uniforme', () => {
  it('sem vento, o fogo chega ao mesmo tempo em todas as direções', () => {
    const { chegada } = simular(grade(), climaBase, { col: MEIO, lin: MEIO })
    const d = 30
    const leste = chegada[em(MEIO + d, MEIO)]
    const norte = chegada[em(MEIO, MEIO - d)]
    const oeste = chegada[em(MEIO - d, MEIO)]
    // ponto a 30 células de distância numa direção oblíqua (18, 24)
    const obliquo = chegada[em(MEIO + 18, MEIO + 24)]
    expect(norte).toBeCloseTo(leste, 6)
    expect(oeste).toBeCloseTo(leste, 6)
    expect(Math.abs(obliquo - leste) / leste).toBeLessThan(0.05)
  })

  it('sem vento, a hora de chegada bate com distância dividida pela taxa', () => {
    const { chegada } = simular(grade(), climaBase, { col: MEIO, lin: MEIO })
    const { cabeca } = comportamento(CLASSE.LAVRADO, climaBase)
    const esperado = (20 * CELULA) / cabeca
    expect(chegada[em(MEIO + 20, MEIO)]).toBeCloseTo(esperado, 6)
    expect(chegada[em(MEIO, MEIO)]).toBe(0)
  })

  it('com vento vindo do norte, a cabeça vai para o sul', () => {
    const clima = { ...climaBase, ventoKmh: 20, ventoDe: 0 }
    const { chegada } = simular(grade(), clima, { col: MEIO, lin: MEIO })
    const sul = chegada[em(MEIO, MEIO + 20)]
    const norte = chegada[em(MEIO, MEIO - 20)]
    const leste = chegada[em(MEIO + 20, MEIO)]
    const { cabeca } = comportamento(CLASSE.LAVRADO, clima)
    expect(sul).toBeCloseTo((20 * CELULA) / cabeca, 6)
    expect(leste).toBeGreaterThan(sul * 3)
    expect(norte).toBeGreaterThan(leste)
  })

  it('com vento vindo do leste, a cabeça vai para o oeste', () => {
    const clima = { ...climaBase, ventoKmh: 20, ventoDe: 90 }
    const { chegada } = simular(grade(), clima, { col: MEIO, lin: MEIO })
    expect(chegada[em(MEIO - 20, MEIO)]).toBeLessThan(chegada[em(MEIO + 20, MEIO)] / 3)
  })
})

describe('forma da mancha com vento', () => {
  it('a área bate com a da elipse teórica', () => {
    const n = 241
    const g = { nx: n, ny: n, celula: CELULA, classes: new Uint8Array(n * n).fill(CLASSE.LAVRADO) }
    const clima = { ...climaBase, ventoKmh: 15, ventoDe: 0 }
    const { cabeca, excentricidade: e } = comportamento(CLASSE.LAVRADO, clima)
    // tempo para a cabeça correr 180 células para o sul
    const t = (180 * CELULA) / cabeca
    const { chegada } = simular(g, clima, { col: 120, lin: 30 }, { tempoMaximo: t })
    const semiEixoMaior = (cabeca * t) / (1 + e)
    const semiEixoMenor = semiEixoMaior * Math.sqrt(1 - e * e)
    const esperado = (Math.PI * semiEixoMaior * semiEixoMenor) / 10000
    const obtido = areaQueimadaHa(chegada, t, CELULA)
    expect(Math.abs(obtido - esperado) / esperado).toBeLessThan(0.1)
  })

  it('um trecho de mata seca no caminho atrasa o fogo, mesmo sendo estreito', () => {
    const g = grade()
    // duas colunas de mata a leste da ignição
    for (let lin = 0; lin < N; lin++) {
      g.classes[em(MEIO + 5, lin)] = CLASSE.FLORESTA
      g.classes[em(MEIO + 6, lin)] = CLASSE.FLORESTA
    }
    const clima = { ...climaBase, umidadeSerrapilheira: 22 }
    const { chegada } = simular(g, clima, { col: MEIO, lin: MEIO })
    const lavrado = comportamento(CLASSE.LAVRADO, clima).cabeca
    const mata = comportamento(CLASSE.FLORESTA, clima).cabeca
    const esperado = (8 * CELULA) / lavrado + (2 * CELULA) / mata
    expect(chegada[em(MEIO + 10, MEIO)]).toBeCloseTo(esperado, 6)
  })
})

describe('clima variando hora a hora', () => {
  const vento = { ...climaBase, ventoKmh: 3, ventoDe: 0 }
  const parado = { ...climaBase, curaCapim: 0 } // capim verde: o fogo praticamente não anda

  it('uma lista de climas iguais dá o mesmo resultado que um clima só', () => {
    const fixo = simular(grade(), vento, { col: MEIO, lin: 5 }, { tempoMaximo: 300 })
    const lista = simular(grade(), [vento, vento, vento], { col: MEIO, lin: 5 }, { tempoMaximo: 300 })
    let maiorDiferenca = 0
    for (let i = 0; i < fixo.chegada.length; i++) {
      const a = fixo.chegada[i]
      const b = lista.chegada[i]
      if (a === Infinity || b === Infinity) expect(a).toBe(b)
      else maiorDiferenca = Math.max(maiorDiferenca, Math.abs(a - b))
    }
    expect(maiorDiferenca).toBeLessThan(1e-6)
  })

  it('o fogo para de avançar quando as condições da hora seguinte não deixam', () => {
    const { cabeca } = comportamento(CLASSE.LAVRADO, vento)
    const alcance1h = Math.floor((cabeca * 60) / CELULA) // células ao sul em 1 hora
    const { chegada } = simular(grade(), [vento, parado], { col: MEIO, lin: 5 }, { tempoMaximo: 720 })
    expect(chegada[em(MEIO, 5 + alcance1h - 1)]).toBeLessThan(60)
    expect(chegada[em(MEIO, 5 + alcance1h + 3)]).toBe(Infinity)
  })

  it('a última hora da lista vale para o resto da simulação', () => {
    const { chegada } = simular(grade(), [parado, vento], { col: MEIO, lin: 5 }, { tempoMaximo: 720 })
    const { cabeca } = comportamento(CLASSE.LAVRADO, vento)
    // parado na primeira hora, depois corre: 30 células levam 60 min + percurso
    const esperado = 60 + (30 * CELULA) / cabeca
    expect(chegada[em(MEIO, 35)]).toBeGreaterThan(60)
    expect(chegada[em(MEIO, 35)]).toBeLessThan(esperado + 5)
  })
})

describe('ignição por várias células', () => {
  it('uma linha de fogo avança como frente, e não como ponto', () => {
    const linha = []
    for (let col = 20; col <= 60; col++) linha.push({ col, lin: MEIO })
    const { chegada } = simular(grade(), climaBase, linha)
    const { cabeca } = comportamento(CLASSE.LAVRADO, climaBase)
    const esperado = (10 * CELULA) / cabeca
    // 10 células ao norte da linha, no meio e perto da ponta: mesma hora
    expect(chegada[em(MEIO, MEIO - 10)]).toBeCloseTo(esperado, 6)
    expect(chegada[em(25, MEIO - 10)]).toBeCloseTo(esperado, 6)
    expect(chegada[em(MEIO, MEIO)]).toBe(0)
    expect(chegada[em(60, MEIO)]).toBe(0)
  })

  it('ignora células fora da grade ou sem combustível', () => {
    const g = grade()
    g.classes[em(10, 10)] = CLASSE.NAO_QUEIMA
    const { chegada } = simular(g, climaBase, [
      { col: -5, lin: 3 },
      { col: 10, lin: 10 },
      { col: MEIO, lin: MEIO },
    ])
    expect(chegada[em(MEIO, MEIO)]).toBe(0)
    expect(chegada[em(10, 10)]).toBe(Infinity)
  })

  it('sem nenhuma célula válida, nada queima', () => {
    const { chegada } = simular(grade(), climaBase, [{ col: -1, lin: -1 }])
    expect(chegada.every((t) => t === Infinity)).toBe(true)
  })
})

describe('barreiras', () => {
  it('uma faixa de água segura o fogo', () => {
    const g = grade()
    for (let lin = 0; lin < N; lin++) g.classes[em(MEIO + 5, lin)] = CLASSE.NAO_QUEIMA
    const { chegada } = simular(g, climaBase, { col: MEIO, lin: MEIO })
    expect(chegada[em(MEIO + 4, MEIO)]).toBeLessThan(Infinity)
    expect(chegada[em(MEIO + 6, MEIO)]).toBe(Infinity)
    expect(chegada[em(N - 1, 0)]).toBe(Infinity)
  })

  it('uma barreira em diagonal, de uma célula de largura, também segura', () => {
    const g = grade()
    // escada: cada degrau encosta no anterior só pelo canto
    for (let i = 0; i < N; i++) g.classes[em(i, N - 1 - i)] = CLASSE.NAO_QUEIMA
    const { chegada } = simular(g, climaBase, { col: 10, lin: 10 })
    expect(chegada[em(20, 20)]).toBeLessThan(Infinity)
    expect(chegada[em(N - 5, N - 5)]).toBe(Infinity)
  })

  it('a mata úmida segura o fogo do lavrado; a mata seca deixa entrar devagar', () => {
    const g = grade()
    for (let lin = 0; lin < N; lin++)
      for (let col = MEIO + 5; col < N; col++) g.classes[em(col, lin)] = CLASSE.FLORESTA

    const umida = simular(g, { ...climaBase, umidadeSerrapilheira: 30 }, { col: MEIO, lin: MEIO })
    expect(umida.chegada[em(MEIO + 4, MEIO)]).toBeLessThan(Infinity)
    expect(umida.chegada[em(MEIO + 8, MEIO)]).toBe(Infinity)

    const seca = simular(g, { ...climaBase, umidadeSerrapilheira: 10 }, { col: MEIO, lin: MEIO })
    const noLavrado = seca.chegada[em(MEIO + 4, MEIO)]
    const naMata = seca.chegada[em(MEIO + 8, MEIO)]
    expect(naMata).toBeLessThan(Infinity)
    // 4 células de mata demoram mais que as 4 de lavrado
    expect(naMata - noLavrado).toBeGreaterThan(noLavrado)
  })

  it('ignição em célula que não queima não gera fogo', () => {
    const g = grade(CLASSE.NAO_QUEIMA)
    const { chegada } = simular(g, climaBase, { col: MEIO, lin: MEIO })
    expect(chegada.every((t) => t === Infinity)).toBe(true)
  })
})

describe('limite de tempo e área', () => {
  it('não calcula além do tempo máximo pedido', () => {
    const { chegada } = simular(grade(), climaBase, { col: MEIO, lin: MEIO }, { tempoMaximo: 200 })
    expect(chegada[em(MEIO + 1, MEIO)]).toBeLessThanOrEqual(200)
    expect(chegada[em(0, 0)]).toBe(Infinity)
    expect(chegada.every((t) => t === Infinity || t <= 200)).toBe(true)
  })

  it('a área queimada sem vento é próxima à do círculo', () => {
    const { chegada } = simular(grade(), climaBase, { col: MEIO, lin: MEIO })
    const { cabeca } = comportamento(CLASSE.LAVRADO, climaBase)
    const t = (25 * CELULA) / cabeca
    const raio = cabeca * t
    const esperado = (Math.PI * raio * raio) / 10000
    const obtido = areaQueimadaHa(chegada, t, CELULA)
    expect(Math.abs(obtido - esperado) / esperado).toBeLessThan(0.06)
  })

  it('a área cresce com o tempo', () => {
    const { chegada } = simular(grade(), climaBase, { col: MEIO, lin: MEIO })
    expect(areaQueimadaHa(chegada, 600, CELULA)).toBeGreaterThan(areaQueimadaHa(chegada, 300, CELULA))
  })
})

describe('relevo', () => {
  it('o fogo sobe a encosta mais depressa do que desce', () => {
    const g = grade()
    // rampa: a altitude cresce 10 m por célula de 30 m para o leste (cerca de 18 graus)
    g.elevacao = new Float32Array(N * N)
    for (let lin = 0; lin < N; lin++) for (let col = 0; col < N; col++) g.elevacao[em(col, lin)] = col * 10
    const { chegada } = simular(g, climaBase, { col: MEIO, lin: MEIO })
    const subindo = chegada[em(MEIO + 15, MEIO)]
    const descendo = chegada[em(MEIO - 15, MEIO)]
    expect(subindo).toBeLessThan(descendo / 2)
  })

  it('sem altitude, o resultado é o mesmo do terreno plano', () => {
    const plano = simular(grade(), climaBase, { col: MEIO, lin: MEIO }).chegada
    const g = grade()
    g.elevacao = new Float32Array(N * N).fill(Number.NaN)
    const semDado = simular(g, climaBase, { col: MEIO, lin: MEIO }).chegada
    expect([...semDado]).toEqual([...plano])
  })
})

describe('estradas e rios', () => {
  // uma linha (estrada ou rio) na coluna MEIO + 10, de cima a baixo
  function comLinha(codigo = 1) {
    const g = grade()
    g.linhas = new Uint8Array(N * N)
    for (let lin = 0; lin < N; lin++) g.linhas[em(MEIO + 10, lin)] = codigo
    return g
  }

  it('sem o ajuste de atrito, a linha não muda nada', () => {
    const sem = simular(grade(), climaBase, { col: MEIO, lin: MEIO }).chegada
    const com = simular(comLinha(), climaBase, { col: MEIO, lin: MEIO }).chegada
    expect(com[em(MEIO + 20, MEIO)]).toBeCloseTo(sem[em(MEIO + 20, MEIO)], 9)
  })

  it('com atrito, o fogo demora mais para passar da linha, e só depois dela', () => {
    const ajustes = { linhas: { 1: 10 } }
    const sem = simular(grade(), climaBase, { col: MEIO, lin: MEIO }, { ajustes }).chegada
    const com = simular(comLinha(1), climaBase, { col: MEIO, lin: MEIO }, { ajustes }).chegada
    // antes da linha, igual; depois dela, mais tarde
    expect(com[em(MEIO + 5, MEIO)]).toBeCloseTo(sem[em(MEIO + 5, MEIO)], 9)
    expect(com[em(MEIO + 20, MEIO)]).toBeGreaterThan(sem[em(MEIO + 20, MEIO)] * 1.3)
    // do outro lado, longe da linha, nada muda
    expect(com[em(MEIO - 20, MEIO)]).toBeCloseTo(sem[em(MEIO - 20, MEIO)], 9)
  })

  it('o atrito vale por tipo de linha', () => {
    const ajustes = { linhas: { 1: 1, 6: 50 } }
    const vicinal = simular(comLinha(1), climaBase, { col: MEIO, lin: MEIO }, { ajustes }).chegada
    const rio = simular(comLinha(6), climaBase, { col: MEIO, lin: MEIO }, { ajustes }).chegada
    expect(rio[em(MEIO + 20, MEIO)]).toBeGreaterThan(vicinal[em(MEIO + 20, MEIO)])
  })
})

describe('enfraquecimento do fogo com as horas', () => {
  const horas = (n) => Array.from({ length: n }, () => climaBase)

  it('sem o ajuste, nada muda; com meia-vida, o fogo anda menos', () => {
    const sem = simular(grade(), horas(13), { col: MEIO, lin: MEIO }).chegada
    const com = simular(grade(), horas(13), { col: MEIO, lin: MEIO }, { ajustes: { decaimento: { meiaVidaHoras: 4 } } }).chegada
    expect(com[em(MEIO + 30, MEIO)]).toBeGreaterThan(sem[em(MEIO + 30, MEIO)])
  })

  it('o fator de cada hora é 0,5 elevado a (hora + 0,5) / meia-vida', () => {
    const ajustes = { decaimento: { meiaVidaHoras: 4 } }
    const sem = simular(grade(), horas(13), { col: MEIO, lin: MEIO }).chegada
    const com = simular(grade(), horas(13), { col: MEIO, lin: MEIO }, { ajustes }).chegada
    // a célula vizinha é alcançada entre a primeira e a segunda hora: a razão
    // de velocidade fica entre os fatores dessas duas horas (0,92 e 0,77)
    const razao = sem[em(MEIO + 1, MEIO)] / com[em(MEIO + 1, MEIO)]
    expect(razao).toBeLessThanOrEqual(0.5 ** (0.5 / 4) + 1e-9)
    expect(razao).toBeGreaterThanOrEqual(0.5 ** (1.5 / 4) - 1e-9)
  })
})

describe('mata sem enfraquecimento', () => {
  const horas = (n) => Array.from({ length: n }, () => climaBase)
  it('com mataNaoEnfraquece, a mata segue no ritmo pleno e o capim enfraquece', () => {
    const mata = grade(CLASSE.FLORESTA)
    const capim = grade(CLASSE.LAVRADO)
    const com = { decaimento: { meiaVidaHoras: 2 } }
    const semMata = { decaimento: { meiaVidaHoras: 2, mataNaoEnfraquece: true } }
    const livre = simular(mata, horas(13), { col: MEIO, lin: MEIO }).chegada
    expect(simular(mata, horas(13), { col: MEIO, lin: MEIO }, { ajustes: semMata }).chegada[em(MEIO + 5, MEIO)]).toBeCloseTo(livre[em(MEIO + 5, MEIO)], 6)
    expect(simular(mata, horas(13), { col: MEIO, lin: MEIO }, { ajustes: com }).chegada[em(MEIO + 5, MEIO)]).toBeGreaterThan(livre[em(MEIO + 5, MEIO)])
    const capimLivre = simular(capim, horas(13), { col: MEIO, lin: MEIO }).chegada
    expect(simular(capim, horas(13), { col: MEIO, lin: MEIO }, { ajustes: semMata }).chegada[em(MEIO + 30, MEIO)]).toBeGreaterThan(capimLivre[em(MEIO + 30, MEIO)])
  })
})
