import { CAPIM, CLASSE, ELIPSE, FLORESTA } from './parametros.js'

const KMH_PARA_M_MIN = 1000 / 60

/** Efeito da umidade do combustível morto no capim (Cheney et al., 1998). */
function fatorUmidadeCapim(umidade, ventoKmh) {
  if (umidade < 12) return Math.exp(-0.108 * umidade)
  const fator = ventoKmh < 10 ? 0.684 - 0.0342 * umidade : 0.547 - 0.0228 * umidade
  return Math.max(0, fator)
}

/** Efeito da cura do capim: 100% é capim todo seco; abaixo de ~50% quase não propaga. */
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

function excentricidadeCapim(ventoKmh) {
  const razao = Math.min(
    ELIPSE.RAZAO_MAXIMA,
    Math.max(1, ELIPSE.FATOR * Math.max(0, ventoKmh) ** ELIPSE.EXPOENTE),
  )
  return Math.sqrt(razao * razao - 1) / razao
}

/**
 * Comportamento do fogo numa classe de combustível, para um clima.
 * @returns {{cabeca: number, excentricidade: number}} taxa da cabeça em m/min
 *   e excentricidade da elipse (0 = círculo).
 */
export function comportamento(classe, clima) {
  switch (classe) {
    case CLASSE.LAVRADO:
    case CLASSE.CAMPO_UMIDO: // provisório: a calibrar com a experiência de campo
      return { cabeca: taxaCapim(CAPIM.NATURAL, clima), excentricidade: excentricidadeCapim(clima.ventoKmh) }
    case CLASSE.PASTO:
      return { cabeca: taxaCapim(CAPIM.PASTEJADO, clima), excentricidade: excentricidadeCapim(clima.ventoKmh) }
    case CLASSE.FLORESTA:
      // sob o dossel o vento quase não chega ao fogo rasteiro: avanço circular
      return { cabeca: taxaFloresta(clima), excentricidade: 0 }
    default:
      return { cabeca: 0, excentricidade: 0 }
  }
}

/**
 * Taxa de propagação (m/min) numa direção que faz o ângulo `teta` (radianos)
 * com a direção da cabeça. Elipse com a ignição no foco traseiro.
 */
export function taxaNaDirecao({ cabeca, excentricidade }, teta) {
  return (cabeca * (1 - excentricidade)) / (1 - excentricidade * Math.cos(teta))
}
