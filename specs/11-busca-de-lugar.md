# 11. Busca de lugar ou endereço

## Objetivo

Deixar a pessoa chegar a um ponto do mapa pelo nome: ela digita um lugar ou um endereço, escolhe um dos resultados e vê a simulação de um fogo começando ali. A busca não muda o motor nem a projeção: só escolhe o ponto, como um clique no mapa ou o botão "Usar minha localização" ([spec 08](08-enviar-e-localizacao.md)).

## Requisitos

1. Na ficha inicial, ao lado do botão "Usar minha localização", há um formulário com o campo "Buscar um lugar ou endereço" e o botão "Buscar". Os dois ficam lado a lado quando há largura; na ficha de hoje (384 px) e no celular, o campo fica logo abaixo do botão.
2. O campo tem rótulo visível ligado a ele, funciona só com o teclado (Enter envia, Tab leva aos resultados) e tem alvo de toque de 44 px, como o botão e cada resultado.
3. A busca só roda no envio do formulário, nunca a cada tecla. A política de uso do Nominatim proíbe autocompletar.
4. Primeira etapa, sem sair do aparelho: o texto é procurado nos nomes das localidades de Roraima que o próprio site publica (`public/dados/territorio/localidades.geojson`, a mesma lista que a página já carrega para o mapa). A comparação ignora acento, maiúsculas e pontuação e aceita parte do nome. O nome igual vem primeiro, depois o que começa pelo texto, depois o resto.
5. A primeira etapa compara só o nome da localidade, não o município: quem digita o nome de uma cidade não recebe a lista das localidades dela.
6. Segunda etapa, só em dois casos: quando a lista do site não acha nada (o nome não está nela, o ponto dela cai fora do contorno do estado, ou a lista ainda não carregou), ou quando a pessoa, vendo os lugares da lista, toca em "Procurar também no OpenStreetMap". Aí o texto vai ao Nominatim, o serviço de busca do OpenStreetMap (`https://nominatim.openstreetmap.org/search`), com `format=jsonv2`, `countrycodes=br`, `viewbox` com a caixa de Roraima (`CAIXA_RORAIMA`, em `src/regiao.js`), `bounded=1`, `limit=5` e `accept-language=pt-BR`.
7. O botão "Procurar também no OpenStreetMap" só aparece junto dos lugares da lista do site. Ele existe porque a lista tem nomes iguais aos de outros lugares: há uma localidade "Boa Vista" em Caracaraí, e sem o botão a busca nunca chegaria à capital. O botão manda o texto da busca que está na tela, não o que foi digitado depois. Se o serviço falhar ou não achar nada em Roraima, os lugares da lista continuam na tela, e a mensagem não diz que nada foi encontrado: diz que o OpenStreetMap não achou.
8. O pedido ao Nominatim tem tempo-limite de 10 s. Entre dois pedidos passa pelo menos 1 segundo, e a mesma busca repetida não volta ao serviço: a última resposta fica na memória da página.
9. A tela mostra até 5 resultados numa lista. Cada um traz o nome e o município (lista do site) ou o tipo do lugar e o resto do endereço (Nominatim).
10. Só entram na lista os lugares dentro de Roraima, pelo contorno do estado; sem o contorno, pela caixa de `src/regiao.js`. É o mesmo teste do clique no mapa e do botão de localização. Se o lugar achado fica fora do estado, aparece uma mensagem clara e nada é simulado.
11. Ao escolher um resultado, a tela simula um fogo começando ali pelo mesmo caminho do botão "Usar minha localização": a origem é um ponto. A lista de resultados some.
12. Os erros viram mensagens simples: campo vazio, texto com menos de 2 letras, sem conexão, serviço fora do ar ou ocupado, tempo esgotado, nada encontrado e lugar fora de Roraima. A busca nunca deixa a tela presa em "Procurando…".
13. Com resultado vindo do Nominatim, a tela mostra o crédito "© OpenStreetMap", com o link para a página de direitos autorais do OpenStreetMap. Resultado da lista do site não leva esse crédito.
14. Privacidade, só o que é verdade no código. Junto do campo, a tela diz que a busca procura primeiro na lista de lugares do próprio site e que o texto digitado vai ao serviço de busca do OpenStreetMap (Nominatim) quando a lista não acha ou quando a pessoa toca em "Procurar também no OpenStreetMap". O detalhe "O que sai do aparelho" repete isso.
15. O texto digitado não é guardado: nem `localStorage`, nem cookie, nem log. Fica só na página aberta (no campo, no texto da busca que está na tela e na última resposta do Nominatim) e some ao fechar a aba. O campo não tem `name`, o formulário não recarrega a página e o texto nunca entra no endereço do site. O pedido ao Nominatim vai com `cache: 'no-store'`, para o navegador não guardar a resposta.
16. Nenhum nome de pessoa, telefone, e-mail ou endereço de pessoa em código, teste ou exemplo. Os testes usam nomes de localidades públicas e uma resposta resumida do Nominatim para "Boa Vista".

## Atualização de 12/12/2026, à tarde

- **Uma linha só.** O campo, o botão "Buscar" e o botão de ícone de "Usar minha localização" ficam na mesma linha, também no celular. O rótulo do campo fica só para leitor de tela; o próprio campo diz "Lugar ou endereço".
- **O mapa se aproxima do lugar escolhido** antes de a simulação começar.
- **O texto de privacidade junto do campo ficou curto** ("Se o lugar não estiver na lista do site, a busca consulta o OpenStreetMap. A localização só é pedida no toque do botão. Nada é guardado.") e fica dentro de "Privacidade: o que sai do aparelho", com o detalhe completo. Vale no lugar das frases citadas nos requisitos acima.

## Fora do escopo

- Sugestões enquanto a pessoa digita (autocompletar).
- Busca por coordenada, por CEP ou por número de evento.
- Servidor intermediário ou cópia local do Nominatim.
- Guardar buscas anteriores ou lugares favoritos.
- Mostrar o lugar no mapa sem simular.
- Procurar nas escolas, unidades de saúde, terras indígenas e unidades de conservação que o site publica.

## Critérios de aceite

- `npm test` passa, com `src/busca_lugar.test.js` e `src/ui/busca_lugar_tela.test.js`, sem rede: o serviço é um `fetch` de mentira.
- `npm run build` passa.
- Digitar "apiau" e apertar Enter mostra "Apiaú, município de Mucajaí", sem nenhum pedido ao Nominatim.
- Digitar "Boa Vista" mostra "Boa Vista, município de Caracaraí", da lista do site, sem pedido ao Nominatim, e o botão "Procurar também no OpenStreetMap". Tocar no botão faz um pedido e mostra só os resultados de Roraima, com o crédito "© OpenStreetMap".
- Digitar um nome que a lista do site não tem (por exemplo, "Caracaraí") faz um pedido ao Nominatim.
- Digitar sem enviar não faz pedido nenhum.
- Escolher um resultado abre a simulação naquele ponto, e o botão "← Todos os fogos" volta à lista.
- Com a rede desligada, um nome da lista do site ainda é achado; um nome de fora da lista mostra a mensagem de falta de conexão.
- Em 375 px de largura, o campo e o botão cabem sem rolagem horizontal.

## Onde está

- `src/busca_lugar.js` e `src/busca_lugar.test.js`: `normalizar`, `procurarNasLocalidades`, `urlDoNominatim`, `lerRespostaDoNominatim`, `caiEmRoraima`, as mensagens e `criarBuscaDeLugar`, que devolve a função de busca com o `fetch` trocável.
- `src/ui/busca_lugar_tela.js` e `src/ui/busca_lugar_tela.test.js`: a ligação do formulário, a lista de resultados, a frase de contagem e o crédito.
- `src/main.js`: uma linha de importação e o bloco `ligarBuscaDeLugar`, logo depois do "Usar minha localização".
- `index.html`: o formulário `#busca-lugar`, o estado, a lista, o botão `#busca-lugar-osm` e o crédito dentro do bloco `.localizacao`, com o texto de privacidade.
- `src/ui/enviar_e_localizacao.css`: o estilo, no fim do arquivo.
- `docs/dados/fontes.md`: a linha do Nominatim, com a licença e a política de uso.
