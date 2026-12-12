# 12. Páginas de política, perguntas frequentes e sitemap

## Objetivo

Deixar claro, fora da tela do mapa, para que serve o Propaga, quem usa, o que ele faz com os dados de quem abre o site e em que condições pode ser usado. Quem chega por uma busca, por um link ou por um leitor automático encontra essas respostas em páginas próprias, leves e sem JavaScript.

## Requisitos

### Parte 1: as quatro páginas

1. O site tem quatro páginas estáticas em `public/`, copiadas pelo Vite como estão: `privacidade/` (Política de privacidade), `termos/` (Termos de uso), `para-quem/` (Para que serve e quem usa) e `perguntas/` (Perguntas frequentes).
2. Nenhuma delas tem JavaScript nem faz pedido a outro site: o estilo é `public/paginas.css`, com fonte do sistema, e as imagens são as do próprio site.
3. Toda página tem `lang="pt-BR"`, título e descrição só dela, endereço canônico absoluto, Open Graph e dados estruturados JSON-LD: `WebPage` com `BreadcrumbList`; na de perguntas, `FAQPage`.
4. Na página de perguntas, os dados estruturados trazem exatamente as mesmas perguntas e respostas que estão visíveis, na mesma ordem. São de 8 a 12 perguntas.
5. Toda página tem o cabeçalho com o logo e o link de volta ao simulador, o rodapé com os links das quatro páginas, do repositório e do contato, e a linha "Atualizado em" com a data.
6. Os links internos são relativos (`../`), para funcionar no subcaminho do GitHub Pages.
7. Nenhum texto fica escondido (`display: none`, `visibility: hidden`, fonte de tamanho zero, atributo `hidden`), e nenhuma página traz instrução ou recado a robôs, rastreadores ou avaliadores.
8. As páginas usam o vocabulário fixo do projeto e não trazem número novo: os números da página de perguntas são os da seção "Sobre" da página principal, com as mesmas datas.
9. Nenhuma página traz telefone, e-mail ou nome de pessoa. O contato são as issues do repositório, com o aviso de que são públicas.
10. `public/404.html` responde nos endereços que não existem, com o estilo dentro da própria página e links completos para o simulador e para as quatro páginas. Fica fora das buscas (`noindex`).

### Parte 2: o que cada página diz

11. **Política de privacidade.** Diz só o que o código faz:
    - não há cadastro, conta, login, cookies, anúncios nem medição de audiência;
    - o navegador guarda uma coisa só, a cópia dos dados do Painel do Fogo (chave `propaga:painel-do-fogo`, em `src/censipam.js`);
    - o que sai do aparelho numa simulação e para quem ([spec 08](08-enviar-e-localizacao.md), requisitos 9 a 13), mais as letras da página principal, que vêm do Google Fonts;
    - a localização só é pedida no toque do botão e não é guardada;
    - na busca de lugar, o texto digitado só vai ao serviço de busca do OpenStreetMap (Nominatim) quando a lista do site não acha o lugar ou quando a pessoa toca em "Procurar também no OpenStreetMap", e o Propaga não o guarda (spec 11, da busca de lugar);
    - os botões "WhatsApp" e "E-mail" não levam contato ao Propaga;
    - no envio direto, o contato e o texto passam pelo serviço de envio e pelo provedor da mensagem, e o Propaga não os guarda ([spec 10](10-envio-do-aviso.md) e `servico-envio/LEIAME.md`);
    - os serviços que o Propaga usa, o responsável e o contato.
12. **Termos de uso.** O Propaga é experimental e é apoio à decisão; não é alerta oficial; não substitui o Corpo de Bombeiros (193), a Defesa Civil (199) nem os órgãos ambientais; não serve para posicionar equipes nem para escolher rota de fuga; a direção, a área e os horários de chegada não foram validados para uso operacional; o código é MIT, sem garantia; os dados seguem a licença de cada fonte.
13. **Para que serve e quem usa.** O problema, o que o Propaga faz, cada público com um exemplo de uso e a lista do que o Propaga não faz. O conteúdo é o da seção "Sobre" da página principal.
14. **Perguntas frequentes.** O que é, para quem é, se é gratuito, se prevê o fogo, de onde vêm os dados, quanto dá para confiar, o que guarda, cadastro, celular, emergência, como avisar alguém e quem fez.
15. A única prova social é a que existe: finalista do Hack Brasil 2026, na trilha Meio ambiente e economia verde. Não há usuários, parcerias nem depoimentos nas páginas.

### Parte 3: página principal, sitemap e llms.txt

16. No fim da seção "Sobre" da página principal há um rodapé com os links das quatro páginas, do repositório e do contato. A janela "Como funciona" também traz os links das quatro páginas.
17. A seção "Sobre" tem a subseção "Serviços que o Propaga usa": GitHub Pages, Cloudflare Workers, Resend, Evolution API, OpenFreeMap com dados do OpenStreetMap, Open-Meteo, Painel do Fogo do Censipam e Programa Queimadas do INPE.
18. `public/sitemap.xml` lista a página principal e as quatro páginas, com a data da última mudança. `public/robots.txt` aponta para ele.
19. `public/llms.txt` lista as quatro páginas na seção de links, no mesmo tom factual do resto do arquivo.

## Fora do escopo

- Aviso ou barra de cookies: o site não usa cookies.
- Formulário de contato, que exigiria guardar dado de quem escreve.
- Versão das páginas em outro idioma.
- Trocar as letras da página principal por fonte do sistema.
- Gerar as páginas a partir de um modelo: são quatro arquivos pequenos, escritos à mão.

## Critérios de aceite

- `npm test` passa, com `src/paginas.test.js` conferindo, sem rede:
  - todo endereço do sitemap corresponde a um arquivo de `public/` ou à página principal;
  - toda página do sitemap tem idioma, título, descrição e endereço canônico, e JSON-LD que é JSON válido;
  - na página de perguntas, as perguntas e respostas dos dados estruturados são as visíveis;
  - nas quatro páginas, nenhuma palavra proibida ("acerto", "precisão", "pior caso", "cenário provável"), nenhum texto escondido, nenhum JavaScript, nenhum pedido a outro site e nenhum telefone ou e-mail;
  - os links internos das quatro páginas levam a arquivos que existem;
  - a página principal tem o rodapé e a lista de serviços; o `llms.txt` lista todas as páginas do sitemap; o `robots.txt` aponta para o sitemap.
- `npm run build` passa, e existem `dist/privacidade/index.html`, `dist/termos/index.html`, `dist/para-quem/index.html`, `dist/perguntas/index.html` e `dist/404.html`.
- Na largura de celular (375 px), as quatro páginas não têm rolagem horizontal, e os links do rodapé têm área de toque de pelo menos 44 px de altura.
- Impressa, cada página sai em preto no branco, com o endereço dos links de fora ao lado do texto.

## Onde está

- `public/privacidade/index.html`, `public/termos/index.html`, `public/para-quem/index.html`, `public/perguntas/index.html`: as páginas.
- `public/paginas.css`: o estilo comum, com a parte de impressão.
- `public/404.html`: a página dos endereços que não existem.
- `public/sitemap.xml`, `public/robots.txt`, `public/llms.txt`.
- `index.html`: a subseção "Serviços que o Propaga usa" e o rodapé `.pagina-rodape`, no fim da seção "Sobre"; o estilo do rodapé fica no `<style>` do cabeçalho.
- `src/paginas.test.js`: o teste que lê esses arquivos.
