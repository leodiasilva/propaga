# AGENTS.md

Instruções para agentes de programação (e para pessoas) que forem trabalhar neste repositório. O [README](README.md) explica o projeto para quem lê; este arquivo diz como mexer nele sem quebrar o que ele promete.

## O que é

O Propaga é um simulador experimental de propagação de incêndios florestais em Roraima. Projeta o avanço do fogo em 3 horas, mostra o alcance possível em 6 e 12 horas e lista o que está no caminho. Roda inteiro no navegador, sem servidor, só com dados públicos.

É **apoio à decisão**, não previsão exata. Serve para priorizar o que avisar e proteger. Não serve para posicionar equipes nem para escolher rota de fuga.

## Comandos

Requer Node 22 ou mais recente.

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # Vitest, roda uma vez
npm run build    # site estático em dist/
npm run preview  # serve o dist/ em http://localhost:4173
npm run conferir:rastreio  # confere o site publicado com o Firecrawl (pede FIRECRAWL_API_KEY)
node scripts/reproducao/conferir_numeros.mjs   # refaz os números de até 3 h do README
```

Os scripts em Python (`scripts/requirements.txt`) e em Node de `scripts/` só são necessários para gerar os dados de novo ou repetir a calibração. A demo não depende deles.

## Mapa do repositório

| Caminho | O que tem |
|---|---|
| `index.html` | A página única da demo |
| `src/main.js` | Liga o mapa, as camadas, a ficha e os modos |
| `src/motor/` | O motor: parâmetros, taxa de propagação e hora de chegada. `calibracao.json` guarda os ajustes em uso e os números da validação |
| `src/cenarios.js`, `src/simulador.worker.js` | Os seis cenários, rodados num Web Worker |
| `src/censipam.js`, `src/focos.js`, `src/clima.js`, `src/secura_inpe.js` | Leitura ao vivo das fontes públicas |
| `src/impacto.js` | O que está no caminho do fogo |
| `src/reconstituicao/` | O modo Incêndios passados |
| `src/aceiro.js`, `src/localizacao.js`, `src/envio_regras.js` | Módulos da final: aceiros, localização do aparelho e regras do envio |
| `servico-envio/` | Serviço opcional de envio do aviso (Cloudflare Worker), sem chave no repositório |
| `pitch/` | Slides do pitch, com o roteiro e a fonte de cada número |
| `public/privacidade/`, `public/termos/`, `public/para-quem/`, `public/perguntas/` | Páginas estáticas de política, sem JavaScript, com `public/paginas.css`; entram no `public/sitemap.xml` |
| `src/busca_lugar.js`, `src/ui/busca_lugar_tela.js` | Busca de lugar: lista do site primeiro, Nominatim depois |
| `src/ui/processando.js`, `src/ui/recolher.js` | Indicador de processamento no mapa e botões de informação que recolhem as explicações |
| `scripts/site/` | Conferência do site publicado com o Firecrawl |
| `src/ui/` | Textos e desenho da tela, quase tudo em funções puras |
| `public/dados/` | Dados preparados antes e servidos como arquivos estáticos |
| `scripts/` | Preparação dos dados, calibração, acompanhamento e reprodução |
| `docs/` | Visão, decisões (ADR), arquitetura, fontes de dados e pesquisa |
| `specs/` | O que cada parte da demo tem de fazer, com critérios de aceite |

O detalhe por arquivo está em [docs/arquitetura.md](docs/arquitetura.md).

## Regras que não se negociam

1. **Só dados abertos ou sintéticos.** Nada de dado de órgão público que não seja aberto, nada de registro de incidente real, nada de dado pessoal. Toda fonte nova entra em [docs/dados/fontes.md](docs/dados/fontes.md) com licença e atribuição.
2. **Nada de código de sistema privado ou institucional.** Código aberto de terceiros só com atribuição.
3. **Nenhum segredo no repositório:** chave, senha, token, endereço ou usuário de servidor. A demo não usa variável de ambiente nem chave de API, e deve continuar assim. O único endereço de serviço no código é o público do serviço de envio (`src/config_envio.js`), que o navegador de quem usa o site já vê.
4. **A demo funciona sem servidor.** É um site estático no GitHub Pages ([ADR 0002](docs/produto/decisoes/0002-stack-no-navegador.md)), e nenhuma função de projeção pode depender de backend. A única exceção é o serviço opcional de envio do aviso (`servico-envio/`), publicado à parte e ligado na demo desde 12/12/2026: a tela tem de continuar funcionando com ele fora do ar ([ADR 0009](docs/produto/decisoes/0009-final-modulos-novos-e-servico-de-envio.md)).
5. **A demo não pode cair por causa de terceiros.** Toda leitura ao vivo tem reserva (cópia do navegador ou retrato publicado) e falha com aviso na tela, nunca com tela em branco.

## O que a tela pode e não pode dizer

O repositório passou por auditorias em 29/11/2026 que cortaram tudo o que afirmava mais do que as medidas sustentam ([ADR 0008](docs/produto/decisoes/0008-revisao-da-validacao-e-limites-de-uso.md)). Mantenha assim:

- Diga **cenário de referência** e **cenários adversos**. Não diga "cenário provável" nem "pior caso": os testes não mostram que o primeiro seja o mais provável, e o fogo pode passar dos segundos.
- Diga **dentro do dobro**. Não diga "acerto" nem "precisão".
- **Só a faixa de 3 horas é projeção.** As de 6 e 12 horas são **alcance possível**.
- A tela **descreve e não manda**: informa o que o fogo pode alcançar, não diz o que a equipe deve fazer.
- Toda projeção mostra a incerteza e o aviso de uso. Não remova nem esconda.
- **Número publicado tem origem.** Os números da validação saem de `src/motor/calibracao.json` e de `docs/reproducao/`. Não escreva número novo no README ou na tela sem o script que o gera, e não arredonde para cima.
- Os limites conhecidos (README, seção "Como foi conferido") fazem parte do produto. Um ajuste que melhora um número e esconde um limite não entra.

## Como escrever código aqui

- **JavaScript puro em módulos ES**, sem framework e sem TypeScript. Dependência de execução só o MapLibre GL; pense duas vezes antes de acrescentar outra.
- **Nomes, comentários, mensagens de commit e documentação em português.**
- **Conta separada de tela.** A lógica fica em função pura, com o teste ao lado (`nome.js` e `nome.test.js`). O que toca o DOM ou o mapa fica fino.
- **Mudou comportamento, mudou teste.** `npm test` e `npm run build` passam antes de qualquer commit; o workflow de publicação roda os dois e não publica se falharem.
- **Não mexa nos ajustes do motor à mão.** `src/motor/calibracao.json` é saída de `scripts/calibracao/`. Mudar o motor muda a validação: rode a calibração de novo e atualize os números, ou não mude.
- Caminhos de dados sempre com `import.meta.env.BASE_URL`, porque a demo roda num subcaminho do Pages.
- Os testes não usam a rede.

## Páginas de política e textos da tela

- **As páginas de política dizem só o que o código faz.** Mudou o que sai do aparelho, o que fica guardado ou como o aviso é enviado, mude no mesmo commit a página de privacidade, as perguntas frequentes e o texto junto do campo. `src/paginas.test.js` confere o sitemap, os metadados e as palavras proibidas.
- **Linguagem simples** em tudo o que a pessoa lê, com as regras e os exemplos de [docs/produto/linguagem-simples.md](docs/produto/linguagem-simples.md).
- **Pouco texto à vista.** Explicação longa vai para um botão de informação (`details.info`). Os números, o primeiro no caminho e o aviso de segurança não se recolhem.
- **Página nova entra no sitemap** e no `public/llms.txt`.

## Como registrar o trabalho

- **Commits pequenos, com mensagem em português** que diga o que mudou para quem usa.
- **Decisão de stack, de medida ou de fonte de dados** vai para [docs/arquitetura.md](docs/arquitetura.md), com o motivo. Decisão grande ganha uma ADR em `docs/produto/decisoes/`. ADR antiga não se reescreve: ela registra o que se sabia na data.
- **O que foi testado e não entrou** vai para [docs/pesquisa/nao-adotados.md](docs/pesquisa/nao-adotados.md), com o motivo da recusa.
- **O [CHANGELOG](CHANGELOG.md) é atualizado no mesmo commit** da mudança.
- **Mudança de comportamento começa pela spec:** ajuste o arquivo de `specs/` que cobre a área, depois o teste, depois o código.

## Antes de dar por pronto

1. `npm test` passou.
2. `npm run build` passou e `npm run preview` abre a demo.
3. A demo foi aberta em janela anônima, no computador e na largura de celular.
4. Com a rede das fontes desligada, a tela ainda abre e avisa de onde vêm os fogos.
5. README, spec e CHANGELOG dizem o mesmo que o código faz.

## Onde ler mais

- [specs/](specs/README.md): requisitos e critérios de aceite por área
- [docs/produto/visao.md](docs/produto/visao.md): a ideia e o escopo original
- [docs/produto/decisoes/](docs/produto/decisoes/): as decisões e os motivos
- [docs/pesquisa/calibracao.md](docs/pesquisa/calibracao.md): como o motor foi ajustado e testado
- [CLAUDE.md](CLAUDE.md): as regras dadas ao agente durante a competição
