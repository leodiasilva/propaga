# Roteiro de publicação

Passo a passo para o dia em que o autor autorizar o primeiro envio ao GitHub. **Até lá nada é enviado:** sem repositório, sem remoto, sem push, sem Pages e sem Actions. Preparado em 22/11/2026.

O que o regulamento exige ([resumo](regulamento.md)): repositório **novo e público**, sem fork e sem histórico importado, com todos os commits depois de 04/11/2026, 21h; vale o último commit enviado até 30/11/2026, 23h59 (Brasília); depois disso, nenhum commit até a final.

Os comandos abaixo são do Git Bash, na pasta do projeto. Troque `USUARIO` pelo usuário do GitHub.

## 1. Antes de enviar

- [ ] **Todas as sessões do Claude paradas** e nenhum editor gravando na pasta.
- [ ] Pendências do relatório de auditoria que bloqueiam a publicação resolvidas.
- [ ] Nada por commitar que deva ir junto: `git status --short` só mostra o que fica de fora.
- [ ] Os arquivos que não entram continuam fora do git. O comando abaixo não pode imprimir nada:

```bash
git ls-files | grep -E '^dados/|rotular_combate|^MAPBIOMAS-EXPORT/|\.env'
```

- [ ] Retrato dos fogos gravado de novo, para a reserva ser a mais nova possível, e incluído no último commit:

```bash
node scripts/censipam/guardar_painel.mjs
```

- [ ] Testes e build passando:

```bash
npm test
npm run build
```

- [ ] A demo abre servida num subcaminho, como no GitHub Pages:

```bash
npm run preview -- --base /propaga/ --port 4174
```

Abra `http://localhost:4174/propaga/`, clique num ponto do lavrado e confira a projeção e o console.

Ensaio de 22/11/2026: com o build do dia, a página abriu em `/propaga/`, carregou os eventos do Censipam, simulou um ponto do lavrado (blocos de combustível e de relevo, previsão do Open-Meteo e os seis cenários no Web Worker) e o console ficou sem erro. Todos os arquivos próprios saíram de `/propaga/`. O `vite.config.js` usa `base: './'`, então o nome do repositório não precisa estar no código.

## 2. Opcional: trocar o e-mail dos commits pelo endereço noreply

> **Feito em 24/11/2026**, por decisão do autor: os 121 commits de então passaram a levar o endereço noreply do GitHub, com as datas, os nomes, o conteúdo e as mensagens iguais (duas mensagens e doze trechos de documentos que citavam um commit pelo hash passaram a citar o hash novo). Os commits seguintes já nascem com o endereço novo. O passo fica descrito abaixo como registro; não se repete.

Todos os commits levam o e-mail pessoal do autor como autor e como committer. Num repositório público ele fica visível para qualquer pessoa, em cada commit, para sempre. Este passo troca o e-mail pelo endereço privado do GitHub em **todos** os commits e **preserva as datas**, os nomes, as mensagens e o conteúdo.

> **Só roda por ordem do autor, com todas as sessões paradas e antes do primeiro push.** Ele reescreve o histórico inteiro: todos os hashes mudam. Depois do push não se faz mais.

O endereço noreply está em GitHub → Settings → Emails, com a opção "Keep my email addresses private" ligada. Tem a forma `NUMERO+USUARIO@users.noreply.github.com`.

```bash
# 1. cópia de segurança, fora da pasta do projeto
git bundle create ../propaga-antes-da-troca.bundle --all

# 2. retrato do histórico, para comparar depois (fora do projeto)
git log --format='%ad | %cd | %an | %cn | %s%n%b' --date=iso-strict > ../historico-antes.txt
git log --format='%T' > ../arvores-antes.txt

# 3. a troca (a árvore de trabalho precisa estar sem mudanças pendentes)
NOVO="NUMERO+USUARIO@users.noreply.github.com"
FILTER_BRANCH_SQUELCH_WARNING=1 git filter-branch --env-filter "
export GIT_AUTHOR_EMAIL='$NOVO'
export GIT_COMMITTER_EMAIL='$NOVO'
" -- --all

# 4. conferência: um endereço só, e nada mais mudou
git log --format='%ae %ce' | sort | uniq -c
git log --format='%ad | %cd | %an | %cn | %s%n%b' --date=iso-strict | diff - ../historico-antes.txt && echo "datas e mensagens iguais"
git log --format='%T' | diff - ../arvores-antes.txt && echo "conteúdo igual"

# 5. limpeza da referência antiga e e-mail dos próximos commits
git update-ref -d refs/original/refs/heads/main
git config user.email "$NOVO"
```

Ensaiado em 22/11/2026 numa cópia descartável do repositório, com um endereço de exemplo: os 34 commits foram reescritos, e as datas de autor e de committer, os nomes, as mensagens e as árvores ficaram idênticos.

Depois da troca:

- As linhas `Co-Authored-By` das mensagens ficam como estão.
- `docs/pesquisa/satelites-de-fogo.md` cita um commit pelo hash antigo. Ache o novo com `git log --format=%h --grep="Mata seca pelos dias sem chuva"` e corrija o texto num commit.
- Se o push for recusado com o erro `GH007`, é a proteção "Block command line pushes that expose my email" do GitHub: sinal de que ainda há commit com o e-mail pessoal.

## 3. Criar o repositório

Em <https://github.com/new>:

- **Nome:** `propaga`. **Visibilidade:** Public.
- **Sem** README, **sem** `.gitignore` e **sem** licença: o repositório nasce vazio, porque tudo vem do histórico local.
- Não usar "Import a repository" nem "Fork".
- Descrição sugerida: "Para onde o fogo vai em 3, 6 e 12 horas em Roraima, e quem está no caminho. Hack Brasil 2026."

## 4. Remoto e primeiro push

```bash
git remote add origin https://github.com/USUARIO/propaga.git
git push -u origin main
```

Confira no GitHub: o número de commits igual ao de `git log --oneline | wc -l`, o primeiro commit de 21/11/2026, o autor certo em cada commit e o README renderizado na página inicial.

## 5. GitHub Pages

A demo é o conteúdo de `dist/`, publicado por um workflow do GitHub Actions. O workflow não grava nada no repositório: ele envia o build como artefato. Por isso serve também ao período de congelamento, ao contrário de um ramo `gh-pages`, que criaria commits.

1. No repositório: Settings → Pages → Build and deployment → Source: **GitHub Actions**.
2. Crie o arquivo `.github/workflows/pages.yml` com o conteúdo abaixo, faça o commit e o push.

```yaml
name: Publicar a demo no GitHub Pages

on:
  push:
    branches: [main]
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: pages
  cancel-in-progress: true

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version: 22
          cache: npm
      - run: npm ci
      - run: npm test
      - run: npm run build
      - uses: actions/configure-pages@v6
      - uses: actions/upload-pages-artifact@v5
        with:
          path: dist

  deploy:
    needs: build
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - id: deployment
        uses: actions/deploy-pages@v5
```

```bash
git add .github/workflows/pages.yml
git commit -m "Publicação da demo no GitHub Pages"
git push
```

3. Acompanhe em Actions. Quando o job `deploy` terminar, a demo fica em `https://USUARIO.github.io/propaga/`.

Notas:

- As versões das actions foram conferidas em 27/11/2026 na última versão publicada de cada uma (checkout v7, setup-node v7, configure-pages v6, upload-pages-artifact v5 e deploy-pages v5). O arquivo em uso é `.github/workflows/pages.yml`.
- O workflow roda a cada push em `main`. Se um teste falhar, a demo anterior continua no ar.
- **Feito em 27/11/2026**, por ordem do autor: repositório `leodiasilva/propaga` com os 139 commits, Pages em modo GitHub Actions e este workflow no commit seguinte.

## 6. Testar como o júri vai abrir

Em **janela anônima**, num navegador sem extensões:

- [ ] `https://USUARIO.github.io/propaga/` abre sem login e sem aviso.
- [ ] O cabeçalho mostra a contagem de eventos de fogo e a hora do Censipam.
- [ ] Clicar num evento projeta 3, 6 e 12 h, com o pior caso listrado, e a régua do tempo anima.
- [ ] Clicar num ponto do lavrado e noutro na borda da mata dá resultados diferentes.
- [ ] As abas Projeção, No caminho e Confiança abrem, sem barra de rolagem num notebook; "Como funciona" abre e fecha.
- [ ] A lista "Fogos de agora" aparece com o lugar de cada fogo; um clique simula; "Todos os fogos" volta, e o botão de casa do mapa mostra Roraima inteira.
- [ ] O relevo sombreado e as vicinais aparecem, só dentro de Roraima; o logo aparece no topo e na aba do navegador.
- [ ] "Copiar aviso" copia o resumo do fogo aberto; o alto-falante da régua liga e desliga o som.
- [ ] Em Incêndios passados, o evento 6497033 abre com a imagem de satélite por baixo; o play toca devagar e o botão acelera.
- [ ] A camada "Focos de calor (INPE)" liga e mostra os focos.
- [ ] Console (F12) sem erro e aba de rede sem 404.
- [ ] O canto do mapa mostra os créditos, inclusive "OpenFreeMap © OpenMapTiles Data from OpenStreetMap".

No **celular**, pela rede móvel e não pelo Wi-Fi de casa:

- [ ] A página abre em poucos segundos e o mapa responde ao toque.
- [ ] Tocar num evento abre a ficha; a alça sobe e desce a ficha.
- [ ] O texto cabe na tela, sem rolagem lateral.

Repita num segundo aparelho, de outra pessoa se possível.

## 7. Depois de a demo estar no ar

Cada item é um commit pequeno, enviado antes de 30/11, 23h59:

- [ ] Link da demo e do vídeo na tabela do topo do `README.md`.
- [ ] Link da demo no campo "Website" do repositório (About).
- [ ] Situação atualizada em `docs/competicao/cronograma.md` e os itens de "Repositório" marcados em `docs/competicao/regulamento.md`.
- [ ] Submissão no painel do time, com o link do repositório, o da demo e o do vídeo.

## 8. Congelamento

A partir de 30/11/2026, 23h59, e até a final de 12/12:

- Nenhum `git push`.
- Nada de editar arquivo pela interface do GitHub nem de aceitar pull request, inclusive os automáticos de atualização de dependência: os dois criam commits.
- Rodar de novo o workflow (Actions → Run workflow) é permitido: ele republica o mesmo commit e não altera o repositório. É o que fazer se a demo sair do ar.
- O repositório fica público pelo menos até 15/12/2026.

## Se algo der errado

| Sintoma | O que olhar |
|---|---|
| O job `build` falha em `npm test` ou `npm run build` | Rodar os dois localmente no mesmo commit; a versão do Node no workflow (22) |
| O job `deploy` falha com erro de permissão | Settings → Pages → Source precisa estar em "GitHub Actions" |
| A página abre em branco ou com 404 nos arquivos | Abrir pelo endereço com a barra no fim (`/propaga/`); conferir que `vite.config.js` continua com `base: './'` |
| O mapa abre sem eventos de fogo | É o serviço do Censipam fora do ar: a tela avisa e usa a última cópia guardada naquele navegador. O vídeo é a reserva (item 7.3 do regulamento) |
| A demo caiu depois do congelamento | Rodar de novo o último workflow que passou; não fazer commit |
