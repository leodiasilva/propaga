// Texto da validação do motor, mostrado na tela: quanto a simulação acerta
// em passagens reais de satélite que não entraram no ajuste.

import { VARIACOES } from './cenarios.js'

const pct = (x) => `${Math.round(x * 100)}%`

function mesAno(data) {
  const [ano, mes] = data.split('-')
  return `${mes}/${ano}`
}

/**
 * Nota dos cenários, com a cobertura dos cenários adversos medida nos casos de teste.
 * @param {{validacao?: {piorCasoCobre?: number}}} calibracao
 */
export function textoDosCenarios(calibracao) {
  const n = VARIACOES.length
  const cobre = calibracao?.validacao?.piorCasoCobre
  return (
    `${n} cenários: o de referência, vento e umidade dentro do erro da previsão e fogo duas vezes mais rápido que o típico, com a mata queimando pela borda.` +
    (cobre ? ` Nos testes, os cenários adversos alcançaram a distância do avanço real em ${pct(cobre)} dos casos; nos outros ${pct(1 - cobre)}, o fogo foi além deles. É uma medida de distância, não de área coberta.` : '')
  )
}

const ok = (x) => typeof x === 'number' && Number.isFinite(x)
const metros = (n) => `${new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 }).format(n)} m`
const inteiros = (n) => n.toLocaleString('pt-BR')

/**
 * O recorte que vai na frente: os avanços acima da incerteza de posição do satélite,
 * os únicos em que dá para dizer se o modelo acertou. Vem todo do `calibracao.json`;
 * sem o recorte (ou sem o piso que o explica), devolve `null` e a tela mostra o total, como antes.
 * @returns {{dentroDoDobro: number, casos: number, metros: number}|null}
 */
function recorteAcimaDaIncerteza(v) {
  const a = v?.acimaDoPiso
  if (!ok(a?.casos) || !ok(a?.dentroDoDobro) || !ok(v?.pisoDeMedida?.metros)) return null
  return { dentroDoDobro: a.dentroDoDobro, casos: a.casos, metros: v.pisoDeMedida.metros }
}

/**
 * @param {{validacao?: {desde: string, maxHoras: number, casos: number,
 *   dentroDoDobro: number, dentroDoDobroSemAjuste: number,
 *   acimaDoPiso?: {casos: number, dentroDoDobro: number}, pisoDeMedida?: {metros: number}}}} calibracao
 * @returns {string|null} null quando o motor ainda não foi calibrado
 */
export function textoDaValidacao(calibracao) {
  const v = calibracao?.validacao
  if (!v || !v.casos) return null
  const recorte = recorteAcimaDaIncerteza(v)
  if (recorte) {
    const mata = v.condicaoDaMata === 'seca' ? ', com a mata em condição de queimar' : ''
    return (
      `Testado em ${inteiros(v.casos)} avanços reais de fogo vistos por satélite em Roraima ` +
      `desde ${mesAno(v.desde)}, que não entraram no ajuste (intervalos de até ${v.maxHoras} h${mata}). ` +
      `Em ${pct(recorte.dentroDoDobro)} dos avanços que o satélite consegue medir, o avanço simulado ficou entre a metade e o dobro do real ` +
      `(${inteiros(recorte.casos)} casos acima da incerteza de posição de ${metros(recorte.metros)}). ` +
      `Contando todos os ${inteiros(v.casos)} em que o fogo cresceu, ${pct(v.dentroDoDobro)}; sem calibrar, ${pct(v.dentroDoDobroSemAjuste)}.`
    )
  }
  return (
    `Testado em ${inteiros(v.casos)} avanços reais de fogo vistos por satélite em Roraima ` +
    `desde ${mesAno(v.desde)}, que não entraram no ajuste (intervalos de até ${v.maxHoras} h). ` +
    `Em ${pct(v.dentroDoDobro)} deles, o avanço simulado ficou entre a metade e o dobro do observado ` +
    `(sem calibração: ${pct(v.dentroDoDobroSemAjuste)})` +
    (v.condicaoDaMata === 'seca' ? ', com a mata em condição de queimar.' : '.')
  )
}

/**
 * O número grande da apresentação, antes da primeira simulação, em poucas palavras: o recorte
 * acima da incerteza de posição do satélite na frente e o total ao lado (nunca em letra miúda).
 * @returns {{numero: string, texto: string}|null}
 */
export function textoDaApresentacao(calibracao) {
  const v = calibracao?.validacao
  if (!v?.casos) return null
  const recorte = recorteAcimaDaIncerteza(v)
  const semCalibrar = ok(v.dentroDoDobroSemAjuste) ? pct(v.dentroDoDobroSemAjuste) : null
  const ate = v.maxHoras ? ` de até ${v.maxHoras} horas` : ''
  // frase inteira, em palavras comuns: o que o número é, o total ao lado e onde estão os limites
  const medida = `das simulações${ate} ficaram entre a metade e o dobro do avanço que o satélite mediu depois`
  const limites = ' Os limites estão na aba Confiança.'
  if (recorte) {
    return {
      numero: pct(recorte.dentroDoDobro),
      texto:
        `${medida}, nos ${inteiros(recorte.casos)} avanços grandes o bastante para medir bem. ` +
        `Contando também os avanços menores, ${pct(v.dentroDoDobro)} de ${inteiros(v.casos)}. São incêndios reais de Roraima.` +
        limites,
    }
  }
  return {
    numero: pct(v.dentroDoDobro),
    texto: `${medida}, em ${inteiros(v.casos)} avanços de incêndios reais de Roraima.${semCalibrar ? ` Sem a calibração, eram ${semCalibrar}.` : ''}${limites}`,
  }
}

/**
 * Os três números do topo da aba Confiança: o acerto de curto prazo, a cobertura
 * dos cenários adversos e o exagero do horizonte longo. O detalhe fica em "Como foi testado".
 * Cada número leva a legenda curta (`curto`), que fica à vista, e a frase inteira (`texto`), que vai para o detalhe.
 * @returns {{numero: string, curto: string, texto: string}[]}
 */
export function numerosDeConfianca(calibracao) {
  const v = calibracao?.validacao
  if (!v?.casos) return []
  const numeros = []
  const recorte = recorteAcimaDaIncerteza(v)
  const ate = v.maxHoras ? ` até ${v.maxHoras} h` : ''
  const semCalibrar = ok(v.dentroDoDobroSemAjuste) ? `${pct(v.dentroDoDobroSemAjuste)} sem calibrar` : ''
  if (recorte) {
    numeros.push({
      numero: pct(recorte.dentroDoDobro),
      curto: `dentro do dobro${ate} (${pct(v.dentroDoDobro)} em todos os que cresceram)`,
      texto: `dentro do dobro${ate}, onde o satélite consegue medir (${[`${pct(v.dentroDoDobro)} contando todos os avanços em que o fogo cresceu`, semCalibrar].filter(Boolean).join('; ')})`,
    })
  } else {
    numeros.push({ numero: pct(v.dentroDoDobro), curto: `dentro do dobro${ate}`, texto: `dentro do dobro${ate}${semCalibrar ? ` (${semCalibrar})` : ''}` })
  }
  if (ok(v.piorCasoCobre)) {
    numeros.push({
      numero: pct(v.piorCasoCobre),
      curto: 'dos casos: adversos alcançaram a distância real',
      texto: `dos casos: os cenários adversos alcançaram a distância do avanço real, em qualquer direção (não é cobertura de área). Nos outros ${pct(1 - v.piorCasoCobre)}, o fogo foi além`,
    })
  }
  if (ok(v.longos?.razaoMediana) && v.longos.razaoMediana >= 1.5) {
    numeros.push({
      numero: `${v.longos.razaoMediana.toFixed(1).replace('.', ',')}×`,
      curto: `de exagero de ${v.longos.horas} h`,
      texto: `de exagero de ${v.longos.horas} h, na mediana: leia como alcance possível, não previsão`,
    })
  }
  return numeros
}

/** O que "dentro do dobro" quer dizer, numa frase, para quem não conhece a medida. */
export function definicaoDoAcerto(calibracao) {
  const v = calibracao?.validacao
  if (!v?.casos) return ''
  return `Dentro do dobro: o avanço simulado ficou entre a metade e o dobro do real, em ${inteiros(v.casos)} avanços de incêndios reais não usados no ajuste do modelo. Mede só a distância do avanço, não a direção nem a forma.`
}

/**
 * Acerto separado por horizonte: até 3 h e de 6 a 12 h. O produto projeta
 * 12 h; a tela diz o limite medido, não só o número das primeiras horas.
 * @param {{validacao?: {casos: number, maxHoras: number, dentroDoDobro: number,
 *   longos?: {horas: string, casos: number, dentroDoDobro: number, razaoMediana: number}}}} calibracao
 * @returns {string|null}
 */
export function textoDosHorizontes(calibracao) {
  const v = calibracao?.validacao
  if (!v?.casos || !v.longos?.casos) return null
  const l = v.longos
  const exagero =
    l.razaoMediana >= 1.5
      ? ` Nesse horizonte a projeção tende a exagerar: o avanço simulado é, na mediana, ${l.razaoMediana.toFixed(1).replace('.', ',')} vezes o observado, porque o fogo real enfraquece, para à noite ou é combatido.`
      : ''
  const recorte = recorteAcimaDaIncerteza(v)
  const curtos = recorte
    ? `Até ${v.maxHoras} h: ${pct(recorte.dentroDoDobro)} acima da incerteza de posição do satélite (${pct(v.dentroDoDobro)} contando todos os ${inteiros(v.casos)} em que o fogo cresceu). `
    : `Até ${v.maxHoras} h: ${pct(v.dentroDoDobro)} dos avanços simulados ficaram entre a metade e o dobro do real (${inteiros(v.casos)} casos). `
  return `${curtos}De ${l.horas} h: ${pct(l.dentroDoDobro)} (${inteiros(l.casos)} casos).${exagero}`
}

const numero = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 })
const quantos = (n, singular, plural) => `${numero.format(n)} ${n === 1 ? singular : plural}`

/**
 * O que a validação recente diz, em linguagem de quem combate o fogo: o acerto
 * acima da incerteza de medida do satélite, o erro que faz o aviso chegar tarde
 * e o resultado da temporada atual. Tudo lido do `calibracao.json`; o que não
 * estiver lá não aparece.
 * @returns {{titulo: string, texto: string}[]}
 */
export function blocosDaValidacaoRecente(calibracao) {
  const v = calibracao?.validacao ?? {}
  const blocos = []

  const piso = v.pisoDeMedida
  const acima = v.acimaDoPiso
  // o acerto acima da incerteza já está no topo da aba (e na apresentação): aqui só o porquê do recorte
  if (recorteAcimaDaIncerteza(v)) {
    const curtos = ok(piso.fracaoCurtosAbaixoDe2Pisos)
      ? `, e ${pct(piso.fracaoCurtosAbaixoDe2Pisos)} dos avanços curtos (de 1 a 2 h) ficam abaixo do dobro dessa faixa`
      : ''
    const ate = ok(piso.p90Metros) ? ` (em 90% dos casos, até ${numero.format(piso.p90Metros)} m)` : ''
    const razao = ok(acima.razaoMediana)
      ? ` Nesses ${quantos(acima.casos, 'avanço', 'avanços')}, o simulado tem mediana de ${numero.format(acima.razaoMediana)} vez do real.`
      : ` O destaque conta só os ${quantos(acima.casos, 'avanço', 'avanços')} acima dessa incerteza.`
    blocos.push({
      titulo: 'Por que o recorte acima da incerteza.',
      texto:
        `O satélite mede a borda do fogo com incerteza de posição da ordem de ${numero.format(piso.metros)} m${ate}: avanços menores que isso não dizem se o modelo acertou${curtos}.${razao}`,
    })
  }

  if (ok(v.erroPerigoso)) {
    const acimaDaIncerteza = ok(acima?.erroPerigoso) ? ` Acima da incerteza de posição do satélite, a parcela é de ${pct(acima.erroPerigoso)}.` : ''
    blocos.push({
      titulo: 'O erro que faz o aviso chegar tarde.',
      texto:
        `Em ${pct(v.erroPerigoso)} dos casos o avanço do cenário de referência ficou abaixo da metade do avanço real: é o erro que faz o aviso e a proteção chegarem tarde.${acimaDaIncerteza} ` +
        'Por isso a tela põe na frente a hora mais cedo entre os cenários. O fogo pode chegar antes dela: ela não é limite de segurança.',
    })
  }

  const t = v.temporadaAtual
  if (ok(t?.curtosAcimaDoPiso?.casos)) {
    const c = t.curtosAcimaDoPiso
    const longos =
      ok(t.longosAtivos?.casos)
        ? ` Avanços longos com o fogo ativo: ${quantos(t.longosAtivos.casos, 'caso', 'casos')}${t.longosAtivos.nota ? `, ${t.longosAtivos.nota}` : ''}.`
        : ''
    blocos.push({
      titulo: 'Nesta temporada.',
      texto:
        `${t.periodo ? `De ${t.periodo}: ` : ''}em ${quantos(c.casos, 'avanço curto', 'avanços curtos')} acima da incerteza de posição do satélite, ` +
        `${pct(c.dentroDoDobro)} ficaram entre a metade e o dobro do real e ${pct(c.erroPerigoso)} abaixo da metade.${longos}`,
    })
  }

  const elNino = v.piorCasoElNino
  if (elNino && Object.keys(elNino).length > 0) {
    const partes = Object.entries(elNino).map(([periodo, x]) => `${pct(x)} dos casos de ${periodo}`)
    blocos.push({
      titulo: 'El Niño.',
      texto: `Os cenários adversos alcançaram a distância do avanço real em ${partes.join(' e em ')}.`,
    })
  }
  return blocos
}
