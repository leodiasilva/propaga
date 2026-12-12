# Spec 06: funcionamento sem servidor

**Situação:** entregue.

## Objetivo

A demo abre por um link público, sem login e sem instalar nada, no computador ou no celular, e continua útil quando uma fonte de dados de terceiros falha.

## Requisitos

### Publicação

- **R1.** A demo é um site estático, sem login e sem chave de API no código. Nenhuma função de projeção depende de servidor. O único serviço à parte é o de envio do aviso, opcional: ligado na demo desde 12/12/2026, e sem ele a tela fica com os botões que abrem o aplicativo da pessoa ([spec 10](10-envio-do-aviso.md)).
- **R2.** A publicação no GitHub Pages roda `npm ci`, `npm test` e `npm run build`, nessa ordem, e não publica se um deles falhar.
- **R3.** Os caminhos são relativos (`base: './'`), para a demo funcionar em qualquer subcaminho.
- **R4.** Os dados de Roraima (combustível, relevo, território, infraestrutura) são preparados antes e servidos como arquivos estáticos em `public/dados/`.

### Quando uma fonte falha

- **R5.** A ordem dos fogos de agora é: a rede; depois a cópia guardada no navegador ou o retrato publicado com o site, o mais novo dos dois.
- **R6.** Quem abre a demo pela primeira vez com o Censipam fora do ar vê os fogos do retrato, com a data à vista.
- **R7.** Sempre que os fogos vêm de cópia ou de retrato, a tela avisa e mostra a hora.
- **R8.** A simulação num ponto clicado e os casos de destaque dos incêndios passados funcionam sem o Censipam.
- **R9.** Falha de camada opcional (imagem de satélite, focos do INPE) acontece em silêncio ou com aviso, sem derrubar a tela.
- **R10.** Erro de fonte aparece em texto que a pessoa entende, sem tela em branco.

### Tela

- **R11.** A demo funciona na largura de celular.
- **R12.** O uso do solo, o relevo, as estradas e os fogos aparecem recortados pelo contorno de Roraima.
- **R13.** A animação respeita o pedido de menos movimento do sistema.

## Fora do escopo

- Funcionar sem internet nenhuma: o mapa-base e a previsão do tempo dependem da rede.
- Conta de usuário, histórico por pessoa ou alerta automático por mensagem. O envio da [spec 10](10-envio-do-aviso.md) só acontece quando a pessoa pede.
- Guardar qualquer dado de quem usa, além da cópia local dos fogos no próprio navegador.

## Critérios de aceite

- Abrir o link da demo em janela anônima: a tela carrega sem pedir login.
- Bloquear o domínio do Censipam e recarregar: os fogos do retrato aparecem, com a data.
- Abrir na largura de celular: lista, mapa e ficha são usáveis.
- `npm run build` gera `dist/`, e `npm run preview` serve a mesma demo.

## Onde está

| O quê | Arquivo |
|---|---|
| Publicação | `.github/workflows/pages.yml`, `vite.config.js` |
| Reserva dos fogos | `src/censipam.js`, `public/dados/painel_reserva.json`, `scripts/censipam/guardar_painel.mjs` |
| Mensagens de erro | `src/ui/erros.js` |
| Recorte pelo estado | `src/regiao.js` |
| Dados estáticos | `public/dados/` ([LEIAME](../public/dados/LEIAME.md)) |

Decisões: [ADR 0002](../docs/produto/decisoes/0002-stack-no-navegador.md) (tudo no navegador), [ADR 0007](../docs/produto/decisoes/0007-vitrine-com-dados-guardados.md) (dados guardados no site).
