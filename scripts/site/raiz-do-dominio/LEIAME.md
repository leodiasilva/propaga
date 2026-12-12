# Raiz do domínio

Cópia dos arquivos publicados em <https://github.com/leodiasilva/leodiasilva.github.io>, o repositório que serve a raiz de `leodiasilva.github.io`. Criado em 12/12/2026, na final do Hack Brasil 2026.

**Por que existe.** Rastreadores procuram o `robots.txt` e o `llms.txt` na raiz do domínio, e não na pasta `/propaga/`, onde o site do Propaga é publicado. Sem esse repositório, `leodiasilva.github.io/robots.txt` respondia 404, embora `leodiasilva.github.io/propaga/robots.txt` respondesse 200. No GitHub Pages, só um repositório com o nome `<usuário>.github.io` publica na raiz.

**O que tem lá.** Só quatro arquivos estáticos, sem código do Propaga:

| Arquivo | O que é |
|---|---|
| `robots.txt` | Libera o rastreio e aponta os dois mapas do site |
| `llms.txt` | Cópia de [`public/llms.txt`](../../../public/llms.txt) deste repositório |
| `sitemap.xml` | As mesmas cinco páginas de [`public/sitemap.xml`](../../../public/sitemap.xml) |
| `index.html` | Página de entrada que aponta para `/propaga/` |

Esta pasta guarda a cópia para que tudo o que foi escrito no concurso esteja neste repositório. O `llms.txt` não é repetido aqui: quando `public/llms.txt` mudar, copie de novo para o repositório da raiz.

Conferido em 12/12/2026: `https://leodiasilva.github.io/robots.txt` e `https://leodiasilva.github.io/llms.txt` respondem 200.
