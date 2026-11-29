import { ATIVIDADE_POR_HORA, CAPIM, CLASSE, classeBase, ELIPSE, FLORESTA, faixaDaQueima, mesesDaFaixa } from './parametros.js'

/**
 * Ajustes de calibração: multiplicadores aplicados sobre as fórmulas da
 * literatura. O valor 1 em tudo reproduz a literatura sem alteração.
 *   velocidade: multiplicador da taxa da cabeça, por classe de combustível
 *   vento:      fração do vento a 10 m que age sobre o fogo
 *   elipse:     multiplicador da razão comprimento/largura
 *   queima:     (opcional) recuperação da carga do capim depois de uma queima,
 *               {cargaInicial, mesesParaRecuperar}; ver fatorDaCarga
 *   ciclo:      (opcional) ciclo diário de atividade, {piso, expoente}; ver
 *               fatorDeAtividade. Precisa de `horaLocal` no clima.
 */
export const AJUSTES_NEUTROS = Object.freeze({
  velocidade: Object.freeze({
    [CLASSE.LAVRADO]: 1,
    [CLASSE.FLORESTA]: 1,
    [CLASSE.PASTO]: 1,
    [CLASSE.CAMPO_UMIDO]: 1,
    [CLASSE.DERRUBADA]: 1,
  }),
  vento: 1,
  elipse: 1,
})

const KMH_PARA_M_MIN = 1000 / 60

// classes de capim cuja carga se recupera depois de uma queima
const CAPIM_QUE_RECUPERA = new Set([CLASSE.LAVRADO, CLASSE.PASTO, CLASSE.CAMPO_UMIDO])

/** Efeito da umidade do combustível morto no capim (Cheney et al., 1998). */
function fatorUmidadeCapim(umidade, ventoKmh) {
  if (umidade < 12) return Math.exp(-0.108 * umidade)
  const fator = ventoKmh < 10 ? 0.684 - 0.0342 * umidade : 0.547 - 0.0228 * umidade
  return Math.max(0, fator)
}

/**
 * Efeito da cura do capim: 100% é capim todo seco; abaixo de ~50% quase não
 * propaga. Função de Cheney et al. (1998), conferida na equação 3.9 de Cruz
 * e outros (2015). O mesmo guia dá uma função mais nova (equação 3.10), que
 * deixa o fogo andar mais com o capim meio verde; não foi adotada. A tela usa
 * cura fixa de 95%, em que o fator desta função é 0,92.
 */
function fatorCura(cura) {
  return 1.12 / (1 + 59.2 * Math.exp(-0.124 * (cura - 50)))
}

function taxaCapim(tipo, clima) {
  const vento = Math.max(0, clima.ventoKmh)
  const potencial =
    vento < CAPIM.VENTO_LIMIAR
      ? tipo.base + tipo.linear * vento
      : tipo.patamar + tipo.potencia * (vento - CAPIM.VENTO_LIMIAR) ** CAPIM.EXPOENTE
  const kmh = potencial * fatorUmidadeCapim(clima.umidadeCapim, vento) * fatorCura(clima.curaCapim)
  return kmh * KMH_PARA_M_MIN
}

function taxaFloresta(clima) {
  const umidade = clima.umidadeSerrapilheira
  if (umidade >= FLORESTA.LIMIAR_UMIDADE) return 0
  const secura = 1 - Math.max(0, umidade) / FLORESTA.LIMIAR_UMIDADE
  return FLORESTA.TAXA_MINIMA + (FLORESTA.TAXA_MAXIMA - FLORESTA.TAXA_MINIMA) * secura
}

function excentricidadeCapim(ventoKmh, fatorElipse = 1) {
  const razao = Math.min(
    ELIPSE.RAZAO_MAXIMA,
    Math.max(1, fatorElipse * ELIPSE.FATOR * Math.max(0, ventoKmh) ** ELIPSE.EXPOENTE),
  )
  return Math.sqrt(razao * razao - 1) / razao
}

/**
 * Fração da carga de capim (e, por ela, da velocidade) numa célula que queimou
 * há `meses` meses: cresce em linha reta de `cargaInicial`, logo depois da
 * queima, até 1 em `mesesParaRecuperar`, e fica no teto daí em diante.
 * Sem `queima` nos ajustes, ou sem queima vista (meses ausente), vale 1.
 */
export function fatorDaCarga(meses, queima) {
  if (!queima || !(meses > 0)) return 1
  const inicial = Math.min(1, Math.max(0, queima.cargaInicial))
  const n = queima.mesesParaRecuperar
  if (!(n > 0) || meses >= n) return 1
  return inicial + ((1 - inicial) * meses) / n
}

/**
 * Comportamento do fogo numa classe de combustível, para um clima. O código
 * da classe pode levar a faixa de tempo desde a última queima (ver QUEIMA em
 * parametros.js); ela só pesa com `ajustes.queima` e só no capim.
 * @param {object} [ajustes] multiplicadores de calibração (ver AJUSTES_NEUTROS)
 * @returns {{cabeca: number, excentricidade: number}} taxa da cabeça em m/min
 *   e excentricidade da elipse (0 = círculo).
 */
export function comportamento(codigo, clima, ajustes = AJUSTES_NEUTROS) {
  const classe = classeBase(codigo)
  const faixa = faixaDaQueima(codigo)
  const carga = faixa ? fatorDaCarga(mesesDaFaixa(faixa), ajustes.queima) : 1
  const velocidade =
    (ajustes.velocidade?.[classe] ?? 1) *
    (CAPIM_QUE_RECUPERA.has(classe) ? carga : 1) *
    fatorDeAtividade(clima.horaLocal, ajustes.ciclo)
  // o vento que age no fogo é uma fração do medido a 10 m
  const noFogo = { ...clima, ventoKmh: Math.max(0, clima.ventoKmh) * (ajustes.vento ?? 1) }
  const excentricidade = excentricidadeCapim(noFogo.ventoKmh, ajustes.elipse ?? 1)
  switch (classe) {
    case CLASSE.LAVRADO:
    case CLASSE.CAMPO_UMIDO: // provisório: a calibrar com a experiência de campo
      return { cabeca: velocidade * taxaCapim(CAPIM.NATURAL, noFogo), excentricidade }
    case CLASSE.PASTO:
    case CLASSE.DERRUBADA:
      return { cabeca: velocidade * taxaCapim(CAPIM.PASTEJADO, noFogo), excentricidade }
    case CLASSE.FLORESTA:
      // sob o dossel o vento quase não chega ao fogo rasteiro: avanço circular
      return { cabeca: velocidade * taxaFloresta(clima), excentricidade: 0 }
    default:
      return { cabeca: 0, excentricidade: 0 }
  }
}

/**
 * Fração da velocidade que vale numa hora local, pelo ciclo diário de
 * atividade (ATIVIDADE_POR_HORA, medido no GOES). `piso` é o mínimo da
 * madrugada e `expoente` acentua (> 1) ou suaviza (< 1) a curva. Sem ciclo ou
 * sem hora, vale 1.
 */
export function fatorDeAtividade(horaLocal, ciclo) {
  if (!ciclo || horaLocal == null || !Number.isFinite(horaLocal)) return 1
  const a = ATIVIDADE_POR_HORA[((Math.floor(horaLocal) % 24) + 24) % 24]
  const piso = Math.min(1, Math.max(0, ciclo.piso ?? 0))
  return piso + (1 - piso) * a ** (ciclo.expoente ?? 1)
}

/**
 * Taxa de propagação (m/min) numa direção que faz o ângulo `teta` (radianos)
 * com a direção da cabeça. Elipse com a ignição no foco traseiro.
 */
export function taxaNaDirecao({ cabeca, excentricidade }, teta) {
  return (cabeca * (1 - excentricidade)) / (1 - excentricidade * Math.cos(teta))
}

// Efeito da declividade (McArthur, 1967; Sullivan e outros, 2014): no aclive a
// velocidade dobra a cada 10 graus; no declive cai, tendendo à metade. O
// ângulo é limitado a 20 graus, como no simulador Spark da CSIRO.
const DECLIVE_MAXIMO_GRAUS = 20

/**
 * Multiplicador da velocidade para um passo que sobe `dz` metros numa
 * distância horizontal `distancia` (dz negativo é descida). Sem altitude
 * conhecida (NaN), o terreno é tratado como plano.
 */
export function fatorDeDeclive(dz, distancia) {
  if (!Number.isFinite(dz) || !(distancia > 0)) return 1
  const graus = Math.max(
    -DECLIVE_MAXIMO_GRAUS,
    Math.min(DECLIVE_MAXIMO_GRAUS, (Math.atan(dz / distancia) * 180) / Math.PI),
  )
  if (graus >= 0) return 2 ** (graus / 10)
  const c = 2 ** (-graus / 10)
  return c / (2 * c - 1)
}
