# 08 · Enviar o aviso e usar a localização

## Objetivo

Encurtar dois caminhos: do aviso na tela até quem precisa ser avisado (WhatsApp e e-mail) e de "estou aqui" até a simulação de um fogo começando onde a pessoa está. Nestes dois caminhos, tudo sem servidor: os botões não enviam mensagem nem recebem contato, e o site não guarda a localização de ninguém. O envio direto, que passa por um serviço à parte, está na [spec 10](10-envio-do-aviso.md).

## Requisitos

1. Ao lado de "Copiar aviso" há os botões "WhatsApp" e "E-mail". O primeiro abre `https://wa.me/?text=…`; o segundo, `mailto:?subject=…&body=…`. Nenhum dos dois leva destinatário: quem escolhe para quem mandar e aperta "enviar" é a pessoa, no aplicativo dela.
2. O texto enviado é o mesmo do "Copiar aviso" (`src/ui/aviso_texto.js`), com o mesmo aviso de uso e de incerteza no fim.
3. Os endereços são montados por funções puras, com codificação correta de acentos, quebras de linha, `&`, `?` e `#`. No e-mail, os espaços vão como `%20` e as quebras de linha como CR LF.
4. O texto no endereço tem limite de tamanho já codificado: 1.800 caracteres no e-mail e 6.000 no WhatsApp. Acima disso o texto é cortado antes de codificar, por letra inteira, com reticências; corta-se o meio, e o último parágrafo (o aviso de uso e de incerteza) fica. Quando o começo tem várias linhas, o corte recua até o fim de uma linha inteira.
5. O assunto do e-mail é curto (até 78 caracteres), numa linha só, diz que é simulação e leva o lugar do fogo: "Simulação de fogo do Propaga: [lugar]". A regra fica em `src/envio_regras.js` e vale também para o serviço de envio.
6. Os dois botões ficam desabilitados sem projeção aberta, exatamente como o "Copiar aviso", e abrem em nova aba com `rel="noopener noreferrer"`.
7. Os dois botões saem por uma única função, `enviar(canal, texto)`, que não faz chamada de rede: só abre o endereço do aplicativo. O envio pelo serviço é outro caminho, `enviarPeloServico` ([spec 10](10-envio-do-aviso.md)). Não há chave nem token no repositório; o único endereço de serviço é o público do serviço de envio, em `src/config_envio.js`.
8. Na ficha inicial há o botão "Usar minha localização", que simula um fogo no ponto onde a pessoa está, pelo mesmo caminho do clique no mapa.
9. A localização só é pedida quando a pessoa toca no botão; nunca ao abrir a página.
10. A localização não é guardada: nem `localStorage`, nem cookie, nem log. Fica só na memória da página, como a origem de qualquer simulação, e some ao voltar à lista ou fechar a aba.
11. O pedido ao navegador tem tempo-limite próprio (15 s), e os erros viram mensagens simples: permissão negada, posição indisponível, tempo esgotado, navegador sem suporte.
12. Fora de Roraima (pelo contorno do estado; sem ele, pela caixa de `src/regiao.js`), aparece uma mensagem clara e nada é simulado.
13. Junto do botão, um texto curto diz o que acontece com a localização, e só o que é verdade no código:
    - clima no Open-Meteo, com o ponto arredondado a 3 casas (cerca de 100 m): `src/clima.js`, `buscarPrevisao` e `buscarChuvaRecente`;
    - dias sem chuva no INPE, com uma caixa de 0,1° (uns 11 km) em volta do ponto: `src/secura_inpe.js`, `urlDosFocosComSecura`;
    - só com a camada de imagem de satélite ligada, o ponto vai ao Painel do Fogo do Censipam para achar a data da imagem: `src/censipam.js`, `urlDaPassagemSentinel`;
    - o mapa de fundo (OpenFreeMap) e o relevo sombreado (ladrilhos públicos hospedados na Amazon) recebem pedidos da região mostrada na tela;
    - é o mesmo que acontece com um clique no mapa. Os focos do INPE (`src/focos.js`) são um arquivo do país inteiro e não levam coordenada.
    - a busca de lugar ou endereço, no mesmo bloco, tem a sua própria spec, com o que acontece com o texto digitado: [spec 11](11-busca-de-lugar.md).
14. Os dois botões funcionam no celular: alvo de toque de 44 px e nenhuma dependência de mouse.

## Atualização de 12/12/2026, à tarde

- **Com o serviço de envio ligado, os botões "WhatsApp" e "E-mail" abrem o envio direto** já no canal escolhido ([spec 10](10-envio-do-aviso.md)): a pessoa informa o número ou o e-mail e o Propaga manda o aviso. Os requisitos 1 e 7 acima descrevem o que os botões fazem sem o serviço.
- **"Usar minha localização" virou um botão de ícone** na mesma linha da busca de lugar ([spec 11](11-busca-de-lugar.md)), com nome acessível, e o mapa se aproxima do ponto.

## Fora do escopo

- Envio por serviço (e-mail transacional, API de WhatsApp): exige um intermediário fora do GitHub Pages e está na [spec 10](10-envio-do-aviso.md).
- Lista de contatos, destinatário pré-preenchido ou qualquer cadastro.
- Acompanhar a posição da pessoa (`watchPosition`) ou mostrar a posição no mapa sem simular.
- Mudar o conteúdo do aviso.

## Critérios de aceite

- `npm test` passa, com `src/ui/enviar_aviso.test.js` e `src/localizacao.test.js`, sem rede e sem a localização de verdade.
- `npm run build` passa.
- Sem projeção aberta, "WhatsApp" e "E-mail" estão desabilitados; com ela, abrem o endereço certo, que termina com o aviso de uso e de incerteza.
- Abrir a página não dispara pedido de localização; tocar no botão dispara um só.
- Com a posição em Boa Vista, a simulação abre; em Manaus, aparece a mensagem de fora do estado e a lista continua na tela.
- Nenhum telefone ou e-mail em código, teste ou exemplo.

## Onde está

- `src/ui/enviar_aviso.js` e `src/ui/enviar_aviso.test.js`: endereços, corte, assunto, `enviar(canal, texto)` e a ligação dos botões.
- `src/localizacao.js` e `src/localizacao.test.js`: pedido da posição, mensagens e conferência com Roraima.
- `src/ui/enviar_e_localizacao.css`: o estilo das duas entregas.
- `src/main.js`: três linhas de importação e um bloco logo depois do "Copiar aviso".
- `index.html`: dois botões em `.origem-acoes` e o bloco `.localizacao` na ficha inicial.
