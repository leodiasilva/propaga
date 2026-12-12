# Serviço de envio do aviso

O site do Propaga é estático: qualquer chave posta nele ficaria à vista de todos. Este serviço pequeno, um Cloudflare Worker publicado à parte, guarda as chaves como segredos e faz o envio do aviso: e-mail pelo [Resend](https://resend.com) e WhatsApp pela [Evolution API](https://github.com/EvolutionAPI/evolution-api).

O site funciona sem ele. Com `URL_DO_SERVICO_DE_ENVIO` (em `src/config_envio.js`) vazia, o envio direto fica desligado e a tela usa só os botões que abrem o WhatsApp e o e-mail da própria pessoa. Na demo publicada, o serviço está ligado desde 12/12/2026.

## O que ele faz

`POST /enviar`, com JSON:

```json
{ "canal": "email", "destino": "nome@exemplo.com", "texto": "o aviso gerado pelo Propaga" }
```

- `canal`: `"email"` ou `"whatsapp"`.
- `destino`: um destinatário só. E-mail bem formado, ou telefone do Brasil com DDD (com ou sem o 55 na frente).
- `texto`: o aviso do Propaga, com até 4.000 caracteres.
- `turnstile`: o token do Cloudflare Turnstile, só quando essa proteção estiver ligada.

Resposta: `{ "ok": true }`, ou `{ "ok": false, "erro": "mensagem em português" }` com o código HTTP do problema (400 pedido inválido, 403 origem ou verificação recusada, 429 limite, 502 falha no provedor, 503 serviço sem configuração).

## Como publicar

É preciso ter Node.js e uma conta gratuita na Cloudflare. Todos os comandos rodam dentro da pasta `servico-envio/`.

1. Entre na conta:

   ```
   npx wrangler login
   ```

2. Crie o contador do teto diário e copie o `id` que o comando mostrar para o `wrangler.toml`, no lugar de `TROQUE_PELO_ID_DO_KV` (esse id não é segredo):

   ```
   npx wrangler kv namespace create CONTADOR
   ```

3. Publique:

   ```
   npx wrangler deploy
   ```

   O comando mostra o endereço do serviço, no formato `https://propaga-envio.SUA-CONTA.workers.dev`.

4. Cadastre cada segredo. O nome do segredo vai no comando, como está abaixo; o comando pergunta o valor, que não aparece na tela nem vai para o repositório. Digite o valor sem aspas. Fora da pasta `servico-envio/`, acrescente `--name propaga-envio` ao comando:

   ```
   npx wrangler secret put RESEND_CHAVE
   npx wrangler secret put RESEND_REMETENTE
   npx wrangler secret put EVOLUTION_URL
   npx wrangler secret put EVOLUTION_INSTANCIA
   npx wrangler secret put EVOLUTION_CHAVE
   npx wrangler secret put ORIGENS_PERMITIDAS
   ```

   | Segredo | O que é |
   | --- | --- |
   | `RESEND_CHAVE` | Chave de API do Resend. |
   | `RESEND_REMETENTE` | Remetente, num domínio verificado no Resend. Formato: `Propaga <aviso@seu-dominio>`. |
   | `EVOLUTION_URL` | Endereço base da Evolution API, com `https://` e sem caminho. Precisa ser um nome de domínio: o Worker não chama endereço IP direto. |
   | `EVOLUTION_INSTANCIA` | Nome da instância do WhatsApp na Evolution. |
   | `EVOLUTION_CHAVE` | Chave de API da Evolution (vai no cabeçalho `apikey`). |
   | `ORIGENS_PERMITIDAS` | Origens do site, separadas por vírgula, sem caminho. Para a demo: `https://leodiasilva.github.io`. |
   | `TURNSTILE_SEGREDO` | Opcional. Chave secreta do Turnstile; sem ela, a proteção fica desligada. |
   | `EVOLUTION_FORMATO` | Opcional. Ponha `v1` só se a Evolution for da versão 1 (corpo antigo). |

5. Teste com um pedido (troque o endereço do serviço e o destino por um seu):

   ```
   curl -X POST https://propaga-envio.SUA-CONTA.workers.dev/enviar \
     -H "Origin: https://leodiasilva.github.io" \
     -H "Content-Type: application/json" \
     -d '{"canal":"email","destino":"voce@exemplo.com","texto":"Teste do serviço. Não use para posicionar equipe nem rota de fuga."}'
   ```

   Deve responder `{"ok":true}` e a mensagem deve chegar. Repita com `"canal":"whatsapp"` e um telefone seu.

6. Ligue o site: ponha o endereço do serviço em `URL_DO_SERVICO_DE_ENVIO`, em `src/config_envio.js`. Esse endereço é público por natureza (o navegador de quem usa o site o vê); as chaves e o endereço da Evolution continuam só nos segredos.

Para testar na própria máquina antes de publicar: copie `.dev.vars.example` para `.dev.vars` (ignorado pelo git), preencha e rode `npx wrangler dev`.

## O que cada proteção faz, e o limite de cada uma

O endereço do serviço fica aberto na internet. As proteções reduzem o abuso; nenhuma delas é autenticação.

| Proteção | O que faz | Limite |
| --- | --- | --- |
| Origens permitidas | Só atende pedido cujo cabeçalho `Origin` está na lista, e só para elas responde com CORS. Impede outro site de usar o serviço pelo navegador das pessoas. | Fora do navegador o cabeçalho pode ser forjado. |
| Limite por IP | 5 pedidos por minuto por IP (recurso de limite de taxa do Workers; ajuste no `wrangler.toml`). | A contagem é aproximada e separada por localidade da Cloudflare. Pessoas atrás do mesmo IP dividem o limite. |
| Teto diário | 200 envios por dia (UTC), somando os dois canais (`TETO_DIARIO` no `wrangler.toml`). Contado no KV. | A contagem não é atômica: numa rajada, pode passar um pouco do teto. Conta a tentativa, mesmo se o provedor falhar. |
| Destino validado | Um destinatário por pedido: e-mail bem formado ou telefone do Brasil (55, DDD e número). | Não confere se o endereço ou o número existe. |
| Texto validado | Até 4.000 caracteres e precisa conter a linha de aviso de uso do Propaga ("Não use para posicionar equipe nem rota de fuga"). O serviço não serve para mandar mensagem qualquer. | Quem copiar essa linha consegue enviar outro texto junto. O teto diário limita o estrago. |
| Turnstile (opcional) | Com `TURNSTILE_SEGREDO` cadastrado, exige um token válido do Cloudflare Turnstile em cada pedido. | Desligado por padrão. Para ligar, a tela precisa mostrar o widget do Turnstile e mandar o token no campo `turnstile`; essa parte da tela ainda não existe. |
| Erros sem detalhe | Falha do provedor vira uma mensagem genérica em português; a resposta do provedor não é repassada. | |

Se houver abuso: apague o serviço (`npx wrangler delete`) ou esvazie `ORIGENS_PERMITIDAS`. O site volta sozinho para os botões do WhatsApp e do e-mail quando `URL_DO_SERVICO_DE_ENVIO` fica vazia.

## Privacidade

Texto para a tela, ao lado do campo de destino (está também em `TEXTO_DE_PRIVACIDADE`, em `src/ui/envio_servico.js`):

> O telefone ou e-mail informado é usado só para este envio. Ele passa pelo serviço de envio do Propaga e pelo provedor da mensagem (Resend, no e-mail; WhatsApp, pela Evolution API) e não é guardado pelo Propaga.

O que o código garante:

- O site manda o destino e o texto só ao serviço, só quando a pessoa pede o envio, e não os guarda no navegador.
- O serviço usa o destino e o texto para uma chamada ao provedor e não os grava nem registra. No KV fica só a data e o total de envios do dia. Em caso de falha, registra o canal e o código de resposta do provedor, mais nada.
- O IP de quem pede é usado na hora, como chave do limite de taxa (e na conferência do Turnstile, se ligada); o código não o grava.

O que o código não controla: o Resend e a Evolution API (e o próprio WhatsApp) recebem o destino e o texto para entregar a mensagem e seguem as regras e os registros deles.

## Testes

Os testes ficam em `src/index.test.js` e rodam com o `npm test` da raiz do repositório, sem rede (o `fetch` é falso). As regras de validação são as mesmas do site, em `src/envio_regras.js` na raiz.
