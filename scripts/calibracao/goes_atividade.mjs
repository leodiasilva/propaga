// Classifica um caso longo de calibração pela atividade do fogo que o GOES-East
// (2 km, uma imagem por hora) viu no evento ao longo do intervalo entre as duas
// passagens dos satélites polares.
//
// A série vem de scripts/goes/series_goes.py: [hora ISO, pixels com fogo,
// pixels de baixa probabilidade, potência (MW), pixels com nuvem, sem dado].

const HORA = 3600000

export const GRUPOS = Object.freeze({
  ATIVO: 'ativo até o fim',
  PAROU: 'apagou ou parou antes do fim',
  ENCOBERTO: 'fim encoberto por nuvem',
  NAO_VIU: 'GOES não viu fogo',
})

/**
 * @param {{inicio: string, fim: string, horas: number}} caso
 * @param {{pixels: number, serie: Array}} goes
 * @param {{janelaFim?: number, nuvemMax?: number}} opcoes
 *   janelaFim: horas antes do fim em que uma detecção conta como "ativo no fim";
 *   nuvemMax: fração de pixels com nuvem acima da qual a ausência de fogo não prova nada.
 */
export function atividadeDoCaso(caso, goes, { janelaFim = 2, nuvemMax = 0.5 } = {}) {
  const inicio = Date.parse(caso.inicio)
  const fim = Date.parse(caso.fim)
  const quadros = goes.serie.map(([hora, fogo, , potencia, nuvem]) => ({
    t: Date.parse(hora),
    fogo,
    potencia,
    nuvem: goes.pixels ? nuvem / goes.pixels : 0,
  }))
  // a imagem da hora H varre a região entre H e H+10 min
  const dentro = quadros.filter((q) => q.t + HORA / 6 > inicio && q.t <= fim)
  const noFim = quadros.filter((q) => q.t >= fim - janelaFim * HORA && q.t <= fim)
  const noInicio = quadros.filter((q) => Math.abs(q.t - inicio) <= HORA)

  const ativoNoFim = noFim.some((q) => q.fogo > 0)
  const viuFogo = ativoNoFim || dentro.some((q) => q.fogo > 0) || noInicio.some((q) => q.fogo > 0)
  const nuvemNoFim = noFim.length ? noFim.reduce((s, q) => s + q.nuvem, 0) / noFim.length : 1
  const encoberto = !ativoNoFim && (noFim.length === 0 || nuvemNoFim >= nuvemMax)
  const comFogo = dentro.filter((q) => q.fogo > 0)
  const ultima = comFogo.length ? comFogo[comFogo.length - 1].t : null

  const grupo = ativoNoFim
    ? GRUPOS.ATIVO
    : encoberto
      ? GRUPOS.ENCOBERTO
      : viuFogo
        ? GRUPOS.PAROU
        : GRUPOS.NAO_VIU

  // tempo de fogo ativo: do início até meia hora depois da última detecção
  let horasAtivas = caso.horas
  if (grupo === GRUPOS.PAROU) {
    horasAtivas = ultima === null ? 1 : Math.min(caso.horas, Math.max(1, (ultima + HORA / 2 - inicio) / HORA))
  }

  return {
    grupo,
    ativoNoFim,
    viuFogo,
    nuvemNoFim,
    horasAtivas,
    // fração das horas do intervalo em que o GOES viu fogo no evento
    fracaoAtiva: dentro.length ? comFogo.length / dentro.length : 0,
    potenciaMaxima: Math.max(0, ...quadros.map((q) => q.potencia)),
  }
}
