// Calibra os ajustes do motor nos casos reais de treino e mede no teste.
//
// Os casos são preparados uma vez só; depois o otimizador (Nelder-Mead em
// escala logarítmica, sem derivadas) testa conjuntos de parâmetros até o
// erro parar de cair. O teste usa casos de outro período, que o otimizador
// nunca viu.
//
// Uso:
//   node scripts/calibracao/calibrar.mjs [--treino-ate 2025-07-01]
//        [--fracao-treino 0.3] [--max-horas 12] [--avaliacoes 120]
//        [--fixos vento,elipse] [--manter lavrado,meiaVida] [--umidade-capim mcarthur|dpv]
//        [--mata fixa|dias-sem-chuva] [--queima sim] [--cura fixa|ndvi|climatologia]
//        [--mata-a-noite sim] [--nome variante] [--adotar sim]
//
// --fixos mantém os parâmetros citados no valor da literatura.
// --umidade-capim escolhe a fórmula da umidade do capim morto.
// --mata dias-sem-chuva calcula a umidade da serrapilheira pelos dias sem
//   chuva do INPE (scripts/calibracao/dias_sem_chuva.py) e otimiza quantos
//   dias a mata leva para secar (--dias-para-secar N dá o ponto de partida;
//   com --fixos ...,diasParaSecar ele fica fixo).
// --queima sim liga a recuperação da carga do capim depois de uma queima
//   (MapBiomas Fogo, scripts/preparar_queimadas.py) e otimiza a carga logo
//   depois da queima e os meses até ela voltar ao teto.
// --cura ndvi usa a cura do capim pelo NDVI do MODIS no local e na data de
//   cada caso; --cura climatologia, a média do mês no local
//   (scripts/calibracao/cura_ndvi.mjs). O padrão é a cura fixa de 95%.
//
// Saída: dados/trabalho/calibracao_<nome>.json. Só com --adotar sim grava
// src/motor/calibracao.json (os ajustes que a demo passa a usar).

import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { CLASSE } from '../../src/motor/parametros.js'
import { montarEquipe, resumir } from './equipe.mjs'

const AQUI = dirname(fileURLToPath(import.meta.url))
const TRABALHO = join(AQUI, '..', '..', 'dados', 'trabalho')
const SAIDA_MOTOR = join(AQUI, '..', '..', 'src', 'motor', 'calibracao.json')

const args = Object.fromEntries(
  process.argv.slice(2).reduce((pares, valor, i, lista) => {
    if (valor.startsWith('--')) pares.push([valor.slice(2), lista[i + 1]])
    return pares
  }, []),
)
const TREINO_ATE = args['treino-ate'] ?? '2025-07-01'
const FRACAO_TREINO = Number(args['fracao-treino'] ?? 1)
// só pares curtos: nos longos o fogo pode ter apagado entre as passagens, e o
// avanço observado deixa de medir a velocidade (ver docs/pesquisa/calibracao.md)
const MAX_HORAS = Number(args['max-horas'] ?? 3)
const AVALIACOES = Number(args.avaliacoes ?? 120)
const UMIDADE_CAPIM = args['umidade-capim'] ?? 'mcarthur'
const MATA = args.mata ?? 'fixa'
const NOME = args.nome ?? 'variante'
const ADOTAR = args.adotar === 'sim'
const QUEIMA = args.queima === 'sim'
const CURA = args.cura ?? 'fixa'
// --ciclo sim: ciclo diário de atividade (taxa.js, fatorDeAtividade) com piso
// noturno e expoente calibrados; use com --max-horas 12 para os pares longos
const CICLO = args.ciclo === 'sim'
// --linhas sim: atrito de atravessar estradas e rios, por tipo (src/estradas.js)
const LINHAS = args.linhas === 'sim'
// --decaimento sim: meia-vida da taxa de propagação (o fogo típico enfraquece), calibrada
const DECAIMENTO = args.decaimento === 'sim'
const MEIA_VIDA = 4 // horas; 0 em log
// --equilibrado sim: o erro é a média do erro dos pares curtos (até 3 h) e dos
// longos (6 h ou mais), para um não dominar o outro; use com --max-horas 12
const EQUILIBRADO = args.equilibrado === 'sim'
// --mata-a-noite sim: a serrapilheira segue a umidade de equilíbrio hora a hora,
// com atraso de 10 h (docs/pesquisa/experimento-mata-a-noite.md)
const MATA_A_NOITE = args['mata-a-noite'] === 'sim'
// --sem-teste sim: não toca no conjunto de teste (para quando a regra de adoção
// só permite consultar o teste depois das condições de treino)
const SEM_TESTE = args['sem-teste'] === 'sim'
// --inicio <nome>: começa dos multiplicadores de dados/trabalho/calibracao_<nome>.json
const INICIO = args.inicio ?? null
const NOMES_DAS_LINHAS = ['atritoVicinal', 'atritoPrimaria', 'atritoPavimentada', 'atritoIgarape', 'atritoRioMedio', 'atritoRioGrande']
const FIXOS = [
  ...(DECAIMENTO ? [] : ['meiaVida']),
  ...(LINHAS ? [] : NOMES_DAS_LINHAS),
  ...(CICLO ? [] : ['pisoNoturno', 'expoenteCiclo']),
  ...(args.fixos ?? '').split(',').filter(Boolean),
  ...(MATA === 'fixa' ? ['diasParaSecar'] : []),
  ...(QUEIMA ? [] : ['cargaInicial', 'mesesParaRecuperar']),
]

// Parâmetros otimizados, todos multiplicadores em escala log (0 = valor da literatura)
// diasParaSecar: dias sem chuva até a serrapilheira chegar ao valor seco
// (só com --mata dias-sem-chuva; 0 em log = 20 dias)
// cargaInicial e mesesParaRecuperar: recuperação do capim depois da queima
// (só com --queima sim; 0 em log = 50% da carga e 24 meses)
const NOMES = [
  'lavrado', 'pasto', 'floresta', 'campoUmido', 'derrubada', 'vento', 'elipse',
  'diasParaSecar', 'cargaInicial', 'mesesParaRecuperar', 'pisoNoturno', 'expoenteCiclo',
  'atritoVicinal', 'atritoPrimaria', 'atritoPavimentada', 'atritoIgarape', 'atritoRioMedio', 'atritoRioGrande',
  'meiaVida',
]
const LIMITES = {
  lavrado: [-3, 1.5],
  pasto: [-3, 1.5],
  floresta: [-2, 2.5],
  campoUmido: [-3, 1.5],
  derrubada: [-3, 1.5],
  vento: [-1.6, 0.4],
  elipse: [-1, 0.7],
  diasParaSecar: [-2, 2],
  cargaInicial: [-3, 0.69],
  mesesParaRecuperar: [-2.5, 1.4],
  // 0 em log = piso de 0,1 e expoente 1
  pisoNoturno: [-2.3, 2.3],
  expoenteCiclo: [-1.2, 1.2],
  // 0 em log = atrito 1 (a linha não segura); até cerca de 100 vezes o tempo
  atritoVicinal: [0, 4.6],
  atritoPrimaria: [0, 4.6],
  atritoPavimentada: [0, 4.6],
  atritoIgarape: [0, 4.6],
  atritoRioMedio: [0, 4.6],
  atritoRioGrande: [0, 4.6],
  // de cerca de 1 h a 24 h
  meiaVida: [-1.4, 1.8],
}
const PISO_NOTURNO = 0.1
const CARGA_INICIAL = 0.5
const MESES_PARA_RECUPERAR = 24
// base de dias para secar; com 12, a mata passa do limiar de queima (23%) com 4 dias sem chuva
const DIAS_PARA_SECAR = Number(args['dias-para-secar'] ?? 20)

// valor efetivo de cada multiplicador: dentro dos limites, e 1 para os fixos
function multiplicadores(x) {
  return Object.fromEntries(
    NOMES.map((nome, i) => [
      nome,
      FIXOS.includes(nome) && !(args.manter ?? '').split(',').includes(nome)
        ? 1
        : Math.exp(Math.min(LIMITES[nome][1], Math.max(LIMITES[nome][0], x[i]))),
    ]),
  )
}

function paraParametros(x) {
  const v = multiplicadores(x)
  return {
    ajustes: {
      velocidade: {
        [CLASSE.LAVRADO]: v.lavrado,
        [CLASSE.PASTO]: v.pasto,
        [CLASSE.FLORESTA]: v.floresta,
        [CLASSE.CAMPO_UMIDO]: v.campoUmido,
        [CLASSE.DERRUBADA]: v.derrubada,
      },
      vento: v.vento,
      elipse: v.elipse,
      ...(QUEIMA
        ? { queima: { cargaInicial: Math.min(1, CARGA_INICIAL * v.cargaInicial), mesesParaRecuperar: MESES_PARA_RECUPERAR * v.mesesParaRecuperar } }
        : {}),
      ...(DECAIMENTO ? { decaimento: { meiaVidaHoras: MEIA_VIDA * v.meiaVida } } : {}),
      ...(LINHAS
        ? {
            linhas: Object.fromEntries(NOMES_DAS_LINHAS.map((nome, i) => [i + 1, v[nome]])),
          }
        : {}),
      ...(CICLO ? { ciclo: { piso: Math.min(1, PISO_NOTURNO * v.pisoNoturno), expoente: v.expoenteCiclo } } : {}),
    },
    // fixa: a mata conta como seca o bastante para queimar, porque os casos
    // são de fogo real; dias-sem-chuva: seca com os dias sem chuva do INPE
    umidadeSerrapilheira:
      MATA === 'fixa'
        ? 15
        : { porDiasSemChuva: { umida: 30, seca: 8, dias: DIAS_PARA_SECAR * v.diasParaSecar }, semDado: 15 },
    umidadeCapim: UMIDADE_CAPIM,
    ...(MATA_A_NOITE ? { mataANoite: { constanteHoras: 10 } } : {}),
    ...(CURA === 'fixa' ? {} : { curaCapim: CURA, curaSemDado: 95 }),
  }
}

/** Parâmetros sem ajuste: multiplicadores da literatura e sem a recuperação da queima. */
function parametrosNeutros() {
  const p = paraParametros(NOMES.map(() => 0))
  delete p.ajustes.queima
  delete p.ajustes.ciclo
  delete p.ajustes.linhas
  delete p.ajustes.decaimento
  return p
}

/**
 * Erro de um conjunto de resultados: média do erro logarítmico do avanço,
 * limitado a 3 (um fator de 20), nos casos em que o evento cresceu.
 */
function erro(resultados, celula = 111) {
  if (EQUILIBRADO) {
    const curtos = resultados.filter((r) => r.horas <= 3)
    const longos = resultados.filter((r) => r.horas >= 6)
    return (erroSimples(curtos, celula) + erroSimples(longos, celula)) / 2
  }
  return erroSimples(resultados, celula)
}

function erroSimples(resultados, celula = 111) {
  const validos = resultados.filter((r) => r.avancoObs >= celula && r.horas <= MAX_HORAS)
  if (validos.length === 0) return Infinity
  let soma = 0
  for (const r of validos) soma += Math.min(3, Math.abs(Math.log(Math.max(r.avancoSim, celula / 2) / r.avancoObs)))
  return soma / validos.length
}

/** Resumo do teste que a tela mostra: casos que o ajuste não viu. */
function validacao(relatorio) {
  const { neutro, calibrado } = relatorio.teste
  return {
    desde: relatorio.configuracao.TREINO_ATE,
    maxHoras: relatorio.configuracao.MAX_HORAS,
    casos: calibrado.comCrescimento,
    dentroDoDobro: calibrado.dentroDoDobro,
    dentroDoDobroSemAjuste: neutro.dentroDoDobro,
    razaoMediana: calibrado.razaoMediana,
  }
}

/** Nelder-Mead simples. */
async function nelderMead(f, x0, passo, maxAval) {
  const n = x0.length
  let simplex = [x0, ...x0.map((_, i) => x0.map((v, j) => (i === j ? v + passo : v)))]
  let valores = []
  let avaliacoes = 0
  for (const x of simplex) {
    valores.push(await f(x))
    avaliacoes++
  }
  while (avaliacoes < maxAval) {
    const ordem = valores.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0]).map(([, i]) => i)
    simplex = ordem.map((i) => simplex[i])
    valores = ordem.map((i) => valores[i])
    if (valores[n] - valores[0] < 1e-4) break
    const centro = x0.map((_, j) => simplex.slice(0, n).reduce((s, x) => s + x[j], 0) / n)
    const ponto = (t) => centro.map((c, j) => c + t * (simplex[n][j] - c))
    const refletido = ponto(-1)
    const fr = await f(refletido)
    avaliacoes++
    if (fr < valores[0]) {
      const expandido = ponto(-2)
      const fe = await f(expandido)
      avaliacoes++
      if (fe < fr) {
        simplex[n] = expandido
        valores[n] = fe
      } else {
        simplex[n] = refletido
        valores[n] = fr
      }
    } else if (fr < valores[n - 1]) {
      simplex[n] = refletido
      valores[n] = fr
    } else {
      const contraido = ponto(0.5)
      const fc = await f(contraido)
      avaliacoes++
      if (fc < valores[n]) {
        simplex[n] = contraido
        valores[n] = fc
      } else {
        for (let i = 1; i <= n; i++) {
          simplex[i] = simplex[i].map((v, j) => simplex[0][j] + 0.5 * (v - simplex[0][j]))
          valores[i] = await f(simplex[i])
          avaliacoes++
        }
      }
    }
  }
  const melhor = valores.indexOf(Math.min(...valores))
  return { x: simplex[melhor], valor: valores[melhor], avaliacoes }
}

const relogio = Date.now()
const segundos = () => ((Date.now() - relogio) / 1000).toFixed(0)

const treino = await montarEquipe({ ate: TREINO_ATE, fracao: FRACAO_TREINO, maxHoras: MAX_HORAS })
console.log(`treino: ${treino.total} casos antes de ${TREINO_ATE} (${segundos()} s)`)

const historico = []
const objetivo = async (x) => {
  const valor = erro(await treino.avaliar(paraParametros(x)))
  historico.push({ x, valor })
  if (historico.length % 5 === 0) {
    const melhor = Math.min(...historico.map((h) => h.valor))
    console.log(`${historico.length} avaliações, melhor erro ${melhor.toFixed(4)} (${segundos()} s)`)
  }
  return valor
}

const neutro = NOMES.map(() => 0)
const erroNeutroTreino = erro(await treino.avaliar(parametrosNeutros()))
await objetivo(neutro)
// o otimizador só anda nos parâmetros livres; os fixos ficam em 0 (literatura)
const livres = NOMES.map((nome, i) => i).filter((i) => !FIXOS.includes(NOMES[i]))
// ponto de partida: zero (literatura) ou os multiplicadores de uma calibração anterior
const multiplicadoresDoInicio = INICIO
  ? JSON.parse(readFileSync(join(TRABALHO, `calibracao_${INICIO}.json`), 'utf8')).relatorio.multiplicadores
  : {}
const doInicio = (i) => (multiplicadoresDoInicio[NOMES[i]] > 0 ? Math.log(multiplicadoresDoInicio[NOMES[i]]) : 0)
// --manter a,b: parâmetros fixos no valor do --inicio, e não no da literatura
const MANTER = (args.manter ?? '').split(',').filter(Boolean)
const completar = (parcial) =>
  NOMES.map((nome, i) => (livres.includes(i) ? parcial[livres.indexOf(i)] : MANTER.includes(nome) ? doInicio(i) : 0))
const partida = livres.map((i) => doInicio(i))
const parcial = await nelderMead((xl) => objetivo(completar(xl)), partida, INICIO ? 0.3 : 0.5, AVALIACOES)
const otimo = { ...parcial, x: completar(parcial.x) }
const resumoTreino = {
  neutro: resumir(await treino.avaliar(parametrosNeutros())),
  calibrado: resumir(await treino.avaliar(paraParametros(otimo.x))),
}
await treino.encerrar()

let resultadosNeutro = []
let resultadosCalibrado = []
if (!SEM_TESTE) {
  const teste = await montarEquipe({ de: TREINO_ATE, maxHoras: MAX_HORAS })
  console.log(`teste: ${teste.total} casos a partir de ${TREINO_ATE} (${segundos()} s)`)
  resultadosNeutro = await teste.avaliar(parametrosNeutros())
  resultadosCalibrado = await teste.avaliar(paraParametros(otimo.x))
  await teste.encerrar()
}

const nomesDasClasses = Object.fromEntries(Object.entries(CLASSE).map(([nome, codigo]) => [codigo, nome]))
const porClasse = (resultados) =>
  Object.fromEntries(
    [...new Set(resultados.map((r) => r.classe))].map((c) => [nomesDasClasses[c], resumir(resultados.filter((r) => r.classe === c))]),
  )

const parametros = paraParametros(otimo.x)
const relatorio = {
  data: new Date().toISOString(),
  configuracao: {
    TREINO_ATE,
    FRACAO_TREINO,
    MAX_HORAS,
    AVALIACOES,
    FIXOS,
    UMIDADE_CAPIM,
    MATA,
    QUEIMA,
    CURA,
    CICLO,
    LINHAS,
    DECAIMENTO,
    MATA_A_NOITE,
    SEM_TESTE,
    EQUILIBRADO,
    INICIO,
    avaliacoesFeitas: otimo.avaliacoes + 1,
  },
  multiplicadores: multiplicadores(otimo.x),
  noLimite: NOMES.filter((nome, i) => !FIXOS.includes(nome) && (otimo.x[i] <= LIMITES[nome][0] || otimo.x[i] >= LIMITES[nome][1])),
  erro: {
    treino: { neutro: erroNeutroTreino, calibrado: otimo.valor },
    teste: SEM_TESTE ? null : { neutro: erro(resultadosNeutro), calibrado: erro(resultadosCalibrado) },
  },
  treino: resumoTreino,
  teste: SEM_TESTE ? 'não consultado (--sem-teste sim)' : {
    neutro: resumir(resultadosNeutro),
    calibrado: resumir(resultadosCalibrado),
    porClasseNeutro: porClasse(resultadosNeutro),
    porClasseCalibrado: porClasse(resultadosCalibrado),
  },
}
writeFileSync(join(TRABALHO, `calibracao_${NOME}.json`), JSON.stringify({ relatorio, historico }, null, 1))
if (ADOTAR && !SEM_TESTE) writeFileSync(SAIDA_MOTOR, `${JSON.stringify({ origem: 'scripts/calibracao/calibrar.mjs', data: relatorio.data, ...parametros, validacao: validacao(relatorio) }, null, 2)}\n`)
console.log(JSON.stringify(relatorio, null, 1))
console.log(`pronto em ${segundos()} s`)
