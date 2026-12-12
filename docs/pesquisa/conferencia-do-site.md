# Conferência do site com o Firecrawl

Na final do Hack Brasil 2026 o site é lido por um rastreador de IA. Para ver o que um rastreador recebe, a página publicada foi conferida com o [Firecrawl](https://www.firecrawl.dev) em 12/12/2026, antes e depois da publicação da versão da final. A conferência foi feita pelo conector do Firecrawl no Claude Code, pedindo o texto em markdown, os links e os metadados da página.

O script `scripts/site/conferir_rastreio.mjs` repete a conferência para todas as páginas do sitemap, com uma chave própria do Firecrawl (`FIRECRAWL_API_KEY`).

## Antes: 12/12/2026, 12h29 (Brasília)

No ar estava a versão de 30/11/2026, a da fase online.

| O que o rastreador recebeu | Resultado |
|---|---|
| Resposta | 200 |
| Título | "Propaga" |
| Descrição | "Propaga: o avanço do fogo nas próximas 3 horas em Roraima, o alcance possível em 6 e 12 horas, e quem está no caminho." |
| Idioma | pt-BR |
| Links na página | 5, todos para fora do site (OpenFreeMap, OpenMapTiles, OpenStreetMap, Open-Meteo e Creative Commons) |
| `sitemap.xml`, `robots.txt` e `llms.txt` | 404: não existiam |
| Texto | Os rótulos da tela, a explicação "Como funciona" e os números da aba Confiança |

O que faltava:

- **Para quem é e para que serve.** O texto recebido não dizia quem usa o Propaga.
- **Políticas.** Não havia política de privacidade nem termos de uso.
- **Caminho para o rastreador.** Sem sitemap e sem nenhum link interno, a página era um beco sem saída.
- **Começo claro.** O texto abria com rótulos de botão colados ("ProjeçãoIncêndios passadosPassados") e com "Carregando os eventos de fogo…".

## Depois: 12/12/2026, 12h45 (Brasília)

No ar, a versão da final, publicada no `main` às 12h44.

| O que o rastreador recebeu | Resultado |
|---|---|
| Resposta | 200 |
| Título | "Propaga: simulador de propagação de incêndios em Roraima" |
| Descrição | "Simulador gratuito e de código aberto que projeta o avanço de incêndios de vegetação em Roraima nas próximas 3 horas, o alcance possível em 6 e 12 horas e quem está no caminho." |
| Idioma | pt-BR |
| Links na página | 17, entre eles as quatro páginas novas (para que serve e quem usa, perguntas frequentes, privacidade e termos de uso), o repositório, a reprodução dos números e as fontes de dados |
| `sitemap.xml`, `robots.txt` e `llms.txt` | 200; o sitemap lista as cinco páginas |
| Página inexistente | 404, com a página própria de "não encontrado" |
| Política de privacidade | 200, texto inteiro em markdown, com título e descrição próprios |

Pedimos também ao Firecrawl um resumo da página principal. Ele descreveu o Propaga como um simulador que projeta o avanço de incêndios de vegetação em Roraima em 3 horas, com alcance possível de 6 a 12 horas, feito para apoiar a decisão de equipes de combate e autoridades locais, e disse que não é para uso operacional e tem incertezas. É o que o site quer dizer.

O que mudou em relação ao "antes": o rastreador passou a receber para quem é o produto, as políticas, os limites e um caminho para as outras páginas.

O que ainda pode melhorar: o texto da página principal continua começando pelos rótulos da tela do simulador, antes da seção "Sobre".
