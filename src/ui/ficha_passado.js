// Textos da ficha do modo "Incêndios passados": o título do evento, as medidas
// de acerto e o clima da hora. Funções puras que devolvem HTML ou texto,
// testadas no Vitest; a tela só as coloca no lugar.

import { pontoCardeal } from '../clima.js'
import { escapar, FUSO } from './ficha.js'

const DIA = 86400000
const FUSO_BOA_VISTA_MS = -4 * 3600000 // sem horário de verão
const MAXIMO_DE_MARCAS = 8

const dia_mes = new Intl.DateTimeFormat('pt-BR', { timeZone: FUSO, day: '2-digit', month: '2-digit' })
const dia_mes_ano = new Intl.DateTimeFormat('pt-BR', { timeZone: FUSO, day: '2-digit', month: '2-digit', year: 'numeric' })
const casas = (n) => new Intl.NumberFormat('pt-BR', { minimumFractionDigits: n, maximumFractionDigits: n })
const umaCasa = casas(1)
const duasCasas = casas(2)
const inteiro = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 })
const TRACO = '–'

const valido = (x) => typeof x === 'number' && Number.isFinite(x)
// dia do calendário de Boa Vista, como número de dias desde 1970
const diaLocal = (ms) => Math.floor((ms + FUSO_BOA_VISTA_MS) / DIA)

/** "16/02": o dia em Boa Vista de `minutos` depois de `inicio` (ms). */
export const rotuloDoDia = (inicio, minutos = 0) => dia_mes.format(new Date(inicio + minutos * 60000))

/** "16/02/2026": a data completa em Boa Vista, para o evento não ficar sem ano. */
export const dataComAno = (ms) => dia_mes_ano.format(new Date(ms))

/** "dia 2 · 17/02": o dia do incêndio (o primeiro é o dia 1) no instante `t` (minutos). */
export function rotuloDoInstante(inicio, t) {
  const n = diaLocal(inicio + t * 60000) - diaLocal(inicio) + 1
  return `dia ${n} · ${rotuloDoDia(inicio, t)}`
}

/**
 * Minutos das marcas da régua: o começo, cada meia-noite de Boa Vista e o fim,
 * em no máximo `maximo` marcas (8), sem meia-noite colada nas pontas.
 */
export function marcasDoEvento(horizonteMin, inicio, maximo = MAXIMO_DE_MARCAS) {
  const proximaMeiaNoite = (diaLocal(inicio) + 1) * DIA - FUSO_BOA_VISTA_MS
  const noites = []
  // uma meia-noite colada no começo ou no fim ficaria por cima da marca da ponta
  const folga = horizonteMin * 0.06
  for (let ms = proximaMeiaNoite; (ms - inicio) / 60000 < horizonteMin; ms += DIA) {
    const minutos = Math.round((ms - inicio) / 60000)
    if (minutos > folga && minutos < horizonteMin - folga) noites.push(minutos)
  }
  // com meias-noites demais, ficam as mais próximas de pontos igualmente espaçados
  const vagas = maximo - 2
  const escolhidas =
    noites.length <= vagas
      ? noites
      : [
          ...new Set(
            Array.from({ length: vagas }, (_, i) => {
              const alvo = ((i + 1) / (vagas + 1)) * horizonteMin
              return noites.reduce((a, b) => (Math.abs(b - alvo) < Math.abs(a - alvo) ? b : a))
            }),
          ),
        ]
  return [0, ...escolhidas, horizonteMin]
}

const diaEMes = (iso) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`

/** Título da ficha: o evento, o período e as passagens (e, se foram guardados no site, o dia dos dados). */
export function htmlTitulo({ id, inicio, fim, observacoes, guardadoEm = null }) {
  const guardado = guardadoEm ? ` · dados guardados em ${diaEMes(guardadoEm)}` : ''
  return `<h2 class="origem-titulo">Evento ${escapar(id)}</h2>
    <p class="nota">${dataComAno(inicio)} a ${dataComAno(fim)} · ${inteiro.format(observacoes)} passagens de satélite${guardado}</p>`
}

/**
 * De onde vem a forma do fogo. A área de influência avisa que não é a área
 * queimada; a cicatriz de satélite diz as datas das cenas.
 * @param {string} fonte
 * @param {{antes: string, depois: string}|null} [cicatriz] propriedades do pacote da cicatriz
 * @param {string|null} [guardadoEm] dia (AAAA-MM-DD) dos dados guardados no site, quando foram eles que valeram
 */
export function htmlFonte(fonte, cicatriz = null, guardadoEm = null) {
  const aviso = fonte.startsWith('Área de influência')
    ? ' A área de influência, o contorno que o Painel do Fogo desenha em volta das detecções do satélite, cobre o fogo e mais um pouco: não é a área queimada.'
    : ''
  const imagens = cicatriz?.antes
    ? ` Cenas do Sentinel-2 de ${diaEMes(cicatriz.antes)} e ${diaEMes(cicatriz.depois)}: a cicatriz é o que escureceu entre as duas cenas, ou seja, a área queimada vista do satélite, e o que ficou sob nuvem entra nela.`
    : ''
  const guardado = guardadoEm
    ? `<p class="nota">As passagens do Painel do Fogo e o vento e a chuva da época foram guardados em ${diaEMes(guardadoEm)}. Este evento já terminou, e a reconstituição não depende do Censipam nem do Open-Meteo estarem no ar.</p>`
    : ''
  return `<p class="nota">Forma do fogo: ${escapar(fonte)}.${aviso}${imagens}</p>${guardado}`
}

const horas = (x) => (valido(x) ? `${umaCasa.format(x)} h` : TRACO)
const indice = (x) => (valido(x) ? duasCasas.format(x) : TRACO)
const razao = (x) => (valido(x) ? `${duasCasas.format(x)}×` : TRACO)
const porcento = (x) => (valido(x) ? `${inteiro.format(100 * x)}%` : TRACO)

/** Mediana, em horas, do intervalo entre passagens seguidas (tempos em ms). */
export function intervaloMedianoEmHoras(tempos) {
  const passos = tempos.slice(1).map((t, i) => (t - tempos[i]) / 3600000).sort((a, b) => a - b)
  if (passos.length === 0) return null
  const meio = passos.length >> 1
  return passos.length % 2 ? passos[meio] : (passos[meio - 1] + passos[meio]) / 2
}

/**
 * Frases de leitura para as medidas que assustam sem contexto. Os números ficam
 * na tabela; a frase só diz o que eles querem dizer neste evento.
 * @param {{erroDeHoraMedianaHoras: number|null, razaoDeVelocidade: number|null}} medidas
 * @param {number|null} intervaloH mediana do intervalo entre as passagens do evento
 */
export function frasesDeLeitura(medidas, intervaloH) {
  const frases = []
  const erro = medidas.erroDeHoraMedianaHoras
  if (valido(erro) && valido(intervaloH) && intervaloH > 0 && (erro >= 24 || erro > 3 * intervaloH)) {
    frases.push(
      `Erro de hora de ${horas(erro)}: a hora simulada de chegada ficou, em mediana, ${horas(erro)} fora do intervalo em que o satélite viu aquele ponto do mapa entrar no evento. ` +
        `As passagens deste evento distam ${horas(intervaloH)} em mediana, então são ${umaCasa.format(erro / intervaloH)} intervalos: a simulação alcançou pontos que o satélite só viu queimar muito antes ou muito depois. ` +
        'O motor foi validado em projeções de 3 a 12 h; esta medida mostra o limite dele, não de uma previsão.',
    )
  }
  const razaoDeArea = medidas.razaoDeVelocidade
  if (valido(razaoDeArea) && razaoDeArea >= 3) {
    frases.push(
      `Área simulada ÷ observada de ${razao(razaoDeArea)}: em cada intervalo o fogo simulado cobriu ${razao(razaoDeArea)} a área nova que o satélite viu. ` +
        'Razão alta aparece quando a área nova vista é pequena perto da simulada; essa medida não é a velocidade da cabeça do fogo.',
    )
  }
  return frases
}

/**
 * Acerto da reconstituição a cada passagem, com o fogo típico e o fogo livre
 * lado a lado.
 * @param {{tipico: {rotulo: string, medidas: object}, livre: {rotulo: string, medidas: object}}} leituras
 * @param {{intervaloH?: number|null}} [contexto] `intervaloH`: mediana do intervalo entre as passagens do evento
 */
export function htmlMedidas({ tipico, livre, igual = false }, { intervaloH = null } = {}) {
  const colunas = igual ? [tipico] : [tipico, livre]
  const linha = (nome, formato, chave) =>
    `<tr><th scope="row">${nome}</th>${colunas.map((l) => `<td>${formato(l.medidas[chave])}</td>`).join('')}</tr>`
  const n = tipico.medidas.observacoes
  const explicacao = igual
    ? ''
    : ` <strong>Fogo típico</strong>: os ajustes do produto, com o fogo enfraquecendo com as horas.
      <strong>Fogo livre</strong>: sem esse enfraquecimento.`
  const legenda =
    ' Ordem de chegada: 1 quando os pontos do mapa queimaram na mesma ordem em que o satélite os viu, 0 quando não há relação.' +
    ' Área nova observada coberta a tempo: a parte da área que o satélite viu crescer no intervalo e que a simulação alcançou até a passagem seguinte.'
  return `<table class="medidas">
      <caption class="visualmente-oculto">Medidas da reconstituição em ${inteiro.format(n)} passagens de satélite</caption>
      <thead><tr><th></th>${colunas.map((l) => `<th scope="col">${escapar(l.rotulo)}</th>`).join('')}</tr></thead>
      <tbody>
        ${linha('Erro de hora (mediana)', horas, 'erroDeHoraMedianaHoras')}
        ${linha('Ordem de chegada (0 a 1)', indice, 'acertoDaOrdem')}
        ${linha('Área nova simulada ÷ observada', razao, 'razaoDeVelocidade')}
        ${linha('Área nova observada coberta a tempo', porcento, 'alcance')}
      </tbody>
    </table>
    <p class="nota">Medido em ${inteiro.format(n)} passagens, partindo do fogo real de cada uma até a seguinte.${explicacao}${legenda}</p>
    ${frasesDeLeitura(tipico.medidas, intervaloH).map((f) => `<p class="nota leitura">${escapar(f)}</p>`).join('')}`
}

/** Vento e umidade da hora, para a linha que acompanha a régua. */
export function htmlAgora(clima) {
  if (!clima) return ''
  return `Vento de ${inteiro.format(clima.ventoKmh)} km/h do ${pontoCardeal(clima.ventoDe)} · umidade do ar ${inteiro.format(clima.umidadeRelativa)}% · ${inteiro.format(clima.temperatura)} °C`
}

/**
 * Lista de eventos de um dia, os maiores primeiro; cada um é um botão que abre
 * a reconstituição (`data-id`). O que passa de `maximo` vira uma linha de contagem.
 * Com `lugar` (a localidade mais próxima), o título é a área e o lugar, e o número do evento desce para a segunda linha.
 * @param {{id: number, inicio: number, fim: number, observacoes: number, areaHa: number, lugar?: string}[]} eventos
 */
export function htmlListaDeEventos(eventos, maximo = 12) {
  if (eventos.length === 0) return '<li class="vazio">Nenhum evento com passagem de satélite neste dia.</li>'
  const itens = eventos.slice(0, maximo).map((e) => {
    const area = `${inteiro.format(e.areaHa)} ha`
    const resto = `${inteiro.format(e.observacoes)} passagens · ${dataComAno(e.inicio)} a ${dataComAno(e.fim)}`
    const linhas = e.lugar
      ? [`${area} · ${e.lugar}`, `Evento ${e.id} · ${resto}`]
      : [`Evento ${e.id}`, `${area} · ${resto}`]
    return `<li><button type="button" class="evento-da-lista" data-id="${escapar(e.id)}">
      <b>${escapar(linhas[0])}</b>
      <span>${escapar(linhas[1])}</span>
    </button></li>`
  })
  const resto = eventos.length - maximo
  if (resto > 0) itens.push(`<li class="mais">e mais ${resto} ${resto === 1 ? 'evento menor' : 'eventos menores'}</li>`)
  return itens.join('')
}

/**
 * O que a amostra sorteada de eventos mostra (scripts/reconstituicao/medida_agregada.mjs):
 * o contexto honesto para ler as medidas de um evento só.
 * @param {{sorteados: number, semente: number, medidas: object, entreAsDuas: {n: number, eventos: number, fracao: number|null}}|null} agregada
 */
export function htmlAgregada(agregada) {
  const t = agregada?.medidas?.tipico?.razaoDeVelocidade?.mediana
  const l = agregada?.medidas?.livre?.razaoDeVelocidade?.mediana
  const entre = agregada?.entreAsDuas
  if (![t, l].every(valido)) return ''
  const mesma = Math.abs(t - l) < 1e-9
  const medida = mesma
    ? `teve mediana de ${duasCasas.format(t)}×`
    : `teve mediana de ${duasCasas.format(t)}× no fogo típico e ${duasCasas.format(l)}× no fogo livre; o fogo real ficou entre os dois em ${inteiro.format(100 * (entre?.fracao ?? 0))}% dos eventos`
  if (!mesma && !entre?.n) return ''
  return `<p class="nota">Em ${inteiro.format(agregada.sorteados)} eventos sorteados, a área nova simulada ÷ observada ${medida}. Essa medida compara a área nova coberta no intervalo, dentro do contorno que o Painel do Fogo desenha (a área de influência), e não a velocidade da cabeça do fogo: boa parte do crescimento observado são manchas novas soltas do
    perímetro anterior, que a simulação não alcança.</p>`
}
