# ADR 0009: módulos da final e serviço opcional de envio

**Data:** 12/12/2026 · **Situação:** aceita em 12/12/2026 (decisões do autor na final do Hack Brasil) · Complementa a [ADR 0002](0002-stack-no-navegador.md), sem reabri-la

## Contexto

Na final presencial o time continuou o mesmo projeto e decidiu ampliar o que a demo faz. As ideias vieram do uso em campo: testar um aceiro antes de abri-lo, simular a partir de onde a pessoa está, ver o estado inteiro de uma vez, ver o risco antes de haver foco, e mandar o aviso em vez de só copiá-lo.

A [ADR 0002](0002-stack-no-navegador.md) decidiu que a demo roda inteira no navegador, sem servidor. Mandar e-mail ou WhatsApp em nome do Propaga exige chaves de serviços de envio, e chave posta num site estático fica à vista de qualquer pessoa.

## Decisão

1. **Simulador de aceiros** ([spec 07](../../../specs/07-aceiros.md)). Uma linha riscada no mapa vira faixa sem combustível e a tela compara a área com e sem ela. É exercício: supõe o aceiro pronto, limpo e largo o bastante, e não foi validado contra incêndio real.
2. **Localização do aparelho e botões de WhatsApp e e-mail** ([spec 08](../../../specs/08-enviar-e-localizacao.md)). A localização só é pedida no toque do botão e não é guardada. Os botões abrem o aplicativo da própria pessoa com o aviso pronto; quem escolhe o destinatário e envia é ela.
3. **Resumo de Roraima e camada do Risco de Fogo do INPE** ([spec 09](../../../specs/09-resumo-estadual-e-risco.md)). O resumo soma o que o Painel do Fogo já entrega. O risco é dado do INPE, mostrado com crédito e data; não é modelo do Propaga e não entra no motor.
4. **Serviço opcional de envio** ([spec 10](../../../specs/10-envio-do-aviso.md)). Um serviço pequeno, publicado à parte (`servico-envio/`), guarda as chaves como segredos e faz o envio por e-mail e por WhatsApp. O endereço dele fica em `src/config_envio.js`, vazio por padrão.

## O que não muda

- **A demo continua funcionando sem servidor.** Com o endereço do serviço vazio, ou com o serviço fora do ar, a tela usa os botões do item 2. Nenhuma função de projeção depende dele.
- **Nenhuma chave, token ou endereço de servidor entra no repositório.** As chaves ficam só nos segredos do serviço publicado.
- **O motor e os números da validação não mudam.** Uma projeção sem aceiro dá o mesmo resultado de antes.

## Cuidados do serviço de envio

- **Dado pessoal.** O telefone ou e-mail informado é usado só para aquele envio e não é gravado nem registrado pelo serviço. O que o provedor da mensagem guarda está fora do controle do código, e a tela diz por onde o dado passa.
- **Abuso.** O serviço só aceita as origens da lista, tem limite por visitante e teto diário, e só envia texto que contenha o aviso de uso do Propaga. Sem o limite configurado, ele recusa em vez de enviar sem teto.
- **Um destinatário por pedido,** informado por quem está usando a tela.

## O que fica para depois

- **Dispersão de fumaça.** É um modelo novo, que não dá para conferir contra dado real no prazo; não entra sem conferência.
- **Validar o aceiro** contra incêndios em que houve aceiro documentado em fonte aberta.
- **Risco de Fogo atualizado todo dia,** em vez de um arquivo gerado por script.

## Atualização, ainda em 12/12/2026: serviço publicado e ligado na demo

O texto acima fica como foi escrito, com o endereço do serviço "vazio por padrão". Depois dele, no mesmo dia:

- **O autor publicou o serviço** e cadastrou os segredos. Um pedido direto ao serviço publicado, um por canal, foi aceito pelo Resend (e-mail) e pela Evolution API (WhatsApp).
- **O endereço público do serviço entrou em `src/config_envio.js`,** por decisão do autor, e a demo passou a mostrar "Enviar o aviso direto pelo Propaga" com uma projeção aberta. Esse endereço não é segredo: o navegador de quem usa o site o vê. As chaves continuam só nos segredos do serviço.
- **Risco aceito.** Com o envio ligado, qualquer visitante pode mandar o aviso a um telefone ou e-mail, dentro do limite por visitante (5 pedidos por minuto) e do teto diário (200 envios). A conferência contra robôs (Turnstile) não está na tela.
- **Como desligar.** Esvaziar a lista de origens no serviço corta o envio na hora, sem mexer no site; esvaziar o endereço em `src/config_envio.js` tira o bloco da tela. Nos dois casos ficam os botões que abrem o aplicativo da pessoa.

## Segunda atualização, à tarde de 12/12/2026

- **Entraram mais quatro peças,** todas decididas pelo autor durante a final: a busca de lugar ou endereço (spec 11), as páginas de política com sitemap (spec 12), o indicador de processamento no mapa (spec 02, R21) e a revisão de linguagem simples (`docs/produto/linguagem-simples.md`).
- **Os botões "WhatsApp" e "E-mail" passaram a enviar pelo serviço** quando ele está ligado. O item 2 da decisão, acima, descreve o comportamento sem o serviço.
- **O cadastro para receber avisos de uma área não foi feito.** Ele pede guardar contato e lugar de pessoas, confirmação de quem se inscreve, saída a qualquer momento e um disparo confiável do aviso. Coletar esses dados sem o aviso funcionando seria pior que não coletar; fica como próximo passo, com o uso dos dados restrito ao aviso.
- **O motor e os números da validação continuam os mesmos.**
