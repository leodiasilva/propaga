// Mensagens para a pessoa: erro de rede e de serviço em linguagem comum.

const SERVICOS = [
  [/^(Painel do Fogo|Censipam)/i, 'O Painel do Fogo'],
  [/^Open-Meteo/i, 'O serviço de clima'],
]

/** O que mostrar na tela para um erro: erros de rede e de serviço em linguagem comum; os nossos já vêm em português. */
export function mensagemDeErro(erro) {
  const texto = String(erro?.message ?? erro)
  if (erro instanceof TypeError || /fetch|network|load failed/i.test(texto)) {
    return 'Sem conexão com o Painel do Fogo ou com o serviço de clima agora. Confira a internet e tente de novo.'
  }
  const codigo = texto.match(/respondeu (\d{3})/)
  if (codigo) {
    const servico = SERVICOS.find(([padrao]) => padrao.test(texto))?.[1] ?? 'Um serviço de dados'
    return `${servico} está fora do ar agora (erro ${codigo[1]}). Tente de novo daqui a pouco.`
  }
  return texto
}

/** "1 detecção", "3 detecções". */
export const pluralizar = (n, singular, plural) => `${n} ${n === 1 ? singular : plural}`
