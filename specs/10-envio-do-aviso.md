# 10. Envio do aviso

## Objetivo

Deixar quem está na tela mandar o aviso do fogo direto para um e-mail ou um WhatsApp, sem pôr chave nenhuma no site. O site é estático; o envio passa por um serviço pequeno, publicado à parte, que guarda as chaves como segredos.

## Requisitos

1. O serviço atende `POST /enviar` com `{ canal, destino, texto }`, um destinatário por pedido, e responde `{ ok: true }` ou `{ ok: false, erro }` em português.
2. `canal` é `email` (Resend) ou `whatsapp` (Evolution API).
3. Chaves, remetente, endereço e instância da Evolution e a lista de origens vêm só do ambiente do serviço. Nada disso aparece no repositório nem no site.
4. O serviço só atende origens da lista (CORS e conferência do `Origin`).
5. O serviço limita os pedidos por IP e tem um teto de envios por dia.
6. `destino` é validado: e-mail bem formado ou telefone do Brasil (55, DDD e número). O site e o serviço usam a mesma função.
7. `texto` tem tamanho máximo e precisa conter a linha de aviso de uso que todo aviso do Propaga leva.
8. O Turnstile é opcional: desligado quando o segredo não existe.
9. O serviço não grava nem registra destinatário ou texto, e não repassa detalhe do provedor nas respostas de erro.
10. No site, `enviarPeloServico({ canal, destino, texto })` chama o serviço com tempo-limite e devolve o resultado com mensagem simples, sem lançar erro.
11. Com o endereço do serviço vazio, o envio direto fica desligado e a função informa isso, para a tela usar só os botões que abrem o WhatsApp e o e-mail da própria pessoa.
12. A tela mostra o texto de privacidade ao lado do campo de destino.
13. Com o serviço configurado e uma projeção aberta, a ficha mostra o bloco "Enviar o aviso direto pelo Propaga": o canal (WhatsApp ou e-mail), um campo de destino e o botão de enviar. O destino não é guardado no navegador, e o campo é limpo depois de um envio aceito. Em qualquer falha a tela mostra a mensagem do serviço, e os botões da [spec 08](08-enviar-e-localizacao.md) continuam ali.
14. Na demo publicada, `URL_DO_SERVICO_DE_ENVIO` aponta para o serviço publicado pelo autor em 12/12/2026. O endereço é público (o navegador de quem usa o site o vê) e leva só `https` e o nome do serviço: sem caminho, consulta, usuário nem chave. Um teste confere isso.

15. Com o serviço configurado, os botões "WhatsApp" e "E-mail" ao lado de "Copiar aviso" abrem este bloco já no canal escolhido, com o foco no campo de destino.

## Fora do escopo

- Publicar o serviço, criar conta e cadastrar segredos: é tarefa do dono do projeto (`servico-envio/LEIAME.md`).
- Vários destinatários, listas de contatos, agendamento ou envio automático.
- Confirmação de entrega ou de leitura.
- Autenticação de quem envia.
- O widget do Turnstile na tela.
- Mensagem com imagem, mapa ou anexo.

## Critérios de aceite

- `npm test` roda os testes das regras, do serviço e do módulo do site, sem rede.
- Pedido de origem fora da lista, com destino inválido ou com texto que não é o aviso é recusado sem chamada ao provedor.
- Passado o limite por IP ou o teto diário, o serviço responde 429 sem chamar o provedor.
- A chamada ao Resend leva um destinatário, o assunto com o lugar do fogo (a segunda linha do aviso; sem ela, "Simulação de fogo do Propaga") e o texto; a da Evolution leva o número com 55 e o texto.
- Nenhuma chave, token ou endereço de servidor aparece em arquivo do repositório.
- Com o endereço do serviço vazio, `enviarPeloServico` não faz chamada e devolve o motivo `nao_configurado`.
- Na demo publicada, com uma projeção aberta, um aviso enviado por e-mail e outro por WhatsApp chegam ao destino informado. Conferido em 12/12/2026 com um pedido direto ao serviço publicado, um por canal, aceito pelos dois provedores.

## Onde está

- `servico-envio/src/index.js`: o Worker. Testes em `servico-envio/src/index.test.js`.
- `servico-envio/wrangler.toml`, `servico-envio/.dev.vars.example`: configuração, sem segredo.
- `servico-envio/LEIAME.md`: como publicar, proteções, limites e privacidade.
- `src/envio_regras.js`: validação de destino e de texto, usada pelo site e pelo serviço.
- `src/ui/envio_servico.js`: `enviarPeloServico`, `envioDiretoConfigurado` e `TEXTO_DE_PRIVACIDADE`.
- `src/ui/envio_direto_tela.js`: o bloco de envio direto na ficha. Testes em `src/ui/envio_direto_tela.test.js`.
- `src/config_envio.js`: `URL_DO_SERVICO_DE_ENVIO`, o endereço público do serviço. Vazia, desliga o envio direto.
