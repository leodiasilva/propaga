// Parâmetros do motor de propagação. Tudo o que é calibrável fica aqui.
//
// Os coeficientes abaixo vêm da literatura. Foram conferidos contra fontes
// abertas da própria CSIRO e do Serviço Florestal do Canadá, não contra os
// artigos originais, que são pagos: o guia de Cruz e outros (2015), equações
// 3.5 a 3.9 (em 29/11/2026), o código do CSIRO Spark, os boletins PyroPage e
// o pacote cffdrs (docs/pesquisa/artigos-cientificos.md, seção 5). A velocidade de cada classe
// é multiplicada pelo ajuste de src/motor/calibracao.json (ADR 0004).

/** Classes de combustível de cada célula da grade. */
export const CLASSE = Object.freeze({
  NAO_QUEIMA: 0, // água, área urbana, solo exposto
  LAVRADO: 1, // savana de capim nativo
  FLORESTA: 2, // fogo rasteiro de sub-bosque
  PASTO: 3, // capim baixo, pastejado ou área aberta antropizada
  CAMPO_UMIDO: 4, // campo alagável e vereda; por ora queima como o lavrado
  // mata cortada há até 24 meses (DETER e PRODES): galhada seca no chão,
  // exposta ao vento; queima como capim baixo, com multiplicador calibrado
  DERRUBADA: 5,
})

// Capim: modelo de Cheney, Gould e Catchpole (1998), CSIRO.
// Taxa em km/h, vento a 10 m em km/h. Abaixo de 5 km/h a relação é linear;
// acima, é uma potência com expoente menor que 1.
export const CAPIM = Object.freeze({
  VENTO_LIMIAR: 5,
  EXPOENTE: 0.844,
  // pasto natural, não pastejado (lavrado)
  NATURAL: { base: 0.054, linear: 0.269, patamar: 1.4, potencia: 0.838 },
  // pasto pastejado ou roçado
  PASTEJADO: { base: 0.054, linear: 0.209, patamar: 1.1, potencia: 0.715 },
})

// Floresta: fogo de sub-bosque. A mata só queima com a serrapilheira abaixo
// do limiar de umidade de 23% (Ray, Nepstad e Moutinho, 2005). A rampa de 0,2
// a 0,5 m/min é uma aproximação nossa da ordem de grandeza da literatura, não
// a equação de Ray. Atenção: o multiplicador calibrado da floresta parou no
// teto do otimizador (e^2,5 = 12,18), em pares dominados pela incerteza de
// posição do satélite. A velocidade resultante (cerca de 3,7 m/min com a
// serrapilheira a 15%) pode refletir os incêndios observados e os limites
// dos dados (posição dos focos, classificação, borda e mata alterada). Não é
// uma taxa física validada de propagação em floresta fechada.
export const FLORESTA = Object.freeze({
  LIMIAR_UMIDADE: 23, // % de umidade da serrapilheira
  TAXA_MINIMA: 0.2, // m/min, no limiar
  TAXA_MAXIMA: 0.5, // m/min, com serrapilheira totalmente seca
})

// Forma da elipse no capim: razão comprimento/largura em função do vento,
// 1,1·V^0,464. Vem do sistema canadense FBP, combustível O-1 (Forestry Canada,
// 1992), lida no código do pacote cffdrs; não é de Cheney. O teto de 8 é
// escolha nossa e só atua acima de 72 km/h de vento.
export const ELIPSE = Object.freeze({
  FATOR: 1.1,
  EXPOENTE: 0.464,
  RAZAO_MAXIMA: 8,
})

// Tempo desde a última queima (cicatrizes mensais do MapBiomas Fogo). O capim
// queimado há pouco tem pouca carga e o fogo seguinte anda mais devagar. A
// classe da célula passa a levar, nos bits de cima, a faixa de tempo desde a
// última queima: código = classe + 8 * faixa. Faixa 0 = nenhuma queima vista;
// faixa f >= 1 = de 3(f-1)+1 a 3f meses desde a queima.
export const QUEIMA = Object.freeze({
  BITS_DA_CLASSE: 3,
  MESES_POR_FAIXA: 3,
  FAIXA_MAXIMA: 31,
})

/** Classe de combustível de um código que pode levar a faixa da queima. */
export const classeBase = (codigo) => codigo & 7

/** Faixa de tempo desde a última queima guardada num código de célula. */
export const faixaDaQueima = (codigo) => codigo >> QUEIMA.BITS_DA_CLASSE

/** Faixa de um número de meses desde a última queima (0 ou ausente = nenhuma). */
export function faixaDeMeses(meses) {
  if (!(meses > 0)) return 0
  return Math.min(QUEIMA.FAIXA_MAXIMA, 1 + Math.floor((meses - 1) / QUEIMA.MESES_POR_FAIXA))
}

/** Meses no meio de uma faixa (o valor usado no cálculo da carga). */
export const mesesDaFaixa = (faixa) => (faixa - 1) * QUEIMA.MESES_POR_FAIXA + (QUEIMA.MESES_POR_FAIXA + 1) / 2

// Ciclo diário de atividade do fogo em Roraima: fração da atividade da hora
// mais ativa, por hora local (0 h a 23 h). Contagem dos focos do GOES-16 e do
// GOES-19 (que observam o tempo todo) em Roraima de 2023 a 2026, 112.894 focos
// do BDQueimadas (INPE), média móvel de 3 horas. O fogo praticamente para
// entre 2 h e 8 h e é mais ativo das 10 h às 21 h.
export const ATIVIDADE_POR_HORA = Object.freeze([
  0.26, 0.16, 0.09, 0.06, 0.04, 0.02, 0.01, 0.02, 0.09, 0.36, 0.74, 0.9, 0.78, 0.69, 0.79, 1.0, 0.95, 0.71, 0.68, 0.69,
  0.8, 0.64, 0.5, 0.38,
])
