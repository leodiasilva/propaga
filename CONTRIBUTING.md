# Como contribuir

O Propaga é um simulador experimental de propagação de incêndios em Roraima. Este guia mostra como rodar, testar e propor uma mudança.

Ele é um resumo. As regras completas estão no [AGENTS.md](AGENTS.md), e o que cada parte da demo tem de fazer está em [specs/](specs/README.md).

## Antes de começar

- **Erro ou ideia:** abra uma [issue](https://github.com/leodiasilva/propaga/issues/new/choose) e escolha o modelo.
- **Falha de segurança:** não abra issue. Siga o [SECURITY.md](SECURITY.md).
- **Convivência:** toda participação segue o [Código de Conduta](CODE_OF_CONDUCT.md).
- **Dado pessoal:** não cole nome, telefone, e-mail nem endereço de ninguém em issue, pull request, código ou teste.

## Rodar

Você precisa do Node 22 ou mais recente. Quem usa o nvm pode rodar `nvm use`: o arquivo `.nvmrc` já diz a versão.

```bash
npm install
npm run dev      # abre a demo em http://localhost:5173
```

A demo é um site estático. Não pede conta, chave nem servidor.

Os scripts em Python e em Node da pasta `scripts/` só servem para gerar os dados de novo ou repetir a calibração (o ajuste do motor com incêndios reais). A demo não depende deles.

## Testar

```bash
npm test         # roda todos os testes uma vez (Vitest)
npm run build    # monta o site em dist/
npm run preview  # serve o dist/ em http://localhost:4173
```

- O teste mora ao lado do arquivo que ele testa: `nome.js` e `nome.test.js`.
- Os testes não usam a rede. Quando o código busca um dado, o teste entrega um `fetch` falso.
- `npm test` e `npm run build` rodam sozinhos em todo push e em todo pull request ([ci.yml](.github/workflows/ci.yml)). A demo só é publicada a partir do `main`, e só se os dois passarem ([pages.yml](.github/workflows/pages.yml)).

Há uma conferência opcional do site publicado, que precisa de uma chave do Firecrawl: `npm run conferir:rastreio`. Sem a chave, o comando só explica como rodar. O modelo da chave está em `.env.example`.

## Propor uma mudança

1. Conte a ideia numa issue antes de escrever muito código. Assim ninguém trabalha em algo que não cabe no projeto.
2. Crie um branch a partir do `main`.
3. Se a mudança altera o que a demo faz, comece pela spec: ajuste o arquivo de `specs/` que cobre a área, depois o teste, depois o código.
4. Faça commits pequenos, com mensagem em português que diga o que mudou para quem usa.
5. Atualize o [CHANGELOG](CHANGELOG.md) no mesmo commit da mudança.
6. Rode `npm test` e `npm run build`.
7. Abra o pull request e preencha o modelo.

## O que toda mudança respeita

- **Só dados abertos ou sintéticos.** Fonte nova entra em [docs/dados/fontes.md](docs/dados/fontes.md), com licença e atribuição.
- **Nenhum segredo no repositório:** chave, senha, token ou endereço de servidor.
- **Nada de código de sistema privado.** Código aberto de terceiros entra só com atribuição.
- **A demo funciona sem servidor** e não cai quando uma fonte de dados falha: ela avisa na tela e usa a reserva.
- **JavaScript puro em módulos ES**, sem framework. A única dependência de execução é o MapLibre GL; outra só entra com motivo forte. Nomes, comentários e mensagens em português.
- **Conta separada de tela.** A lógica fica em função pura, com teste. O que toca a página ou o mapa fica fino.
- **O motor não se ajusta à mão.** `src/motor/calibracao.json` é saída dos scripts de `scripts/calibracao/`. Mudar o motor muda os números da validação.
- **Número publicado tem origem** num arquivo ou script do repositório.

O formato dos arquivos (dois espaços, UTF-8, fim de linha LF) está no `.editorconfig`. A maioria dos editores aplica sozinha.

## Como a tela fala

O Propaga é apoio à decisão, não previsão exata. Por isso o vocabulário é fixo:

| Termo | O que quer dizer |
|---|---|
| cenário de referência | a projeção com o tempo previsto e os ajustes medidos nos incêndios reais |
| cenários adversos | tudo o que algum dos seis cenários alcança; o fogo ainda pode passar deles |
| dentro do dobro | o avanço simulado ficou entre a metade e o dobro do avanço real |
| alcance possível | até onde o fogo pode chegar em 6 e 12 horas; só a faixa de 3 horas é projeção |

O significado completo de cada termo está no [README](README.md#palavras-usadas-aqui). Os termos que o projeto deixou de usar, e o motivo, estão no [AGENTS.md](AGENTS.md#o-que-a-tela-pode-e-não-pode-dizer).

A tela descreve e não manda. Ela informa o que o fogo pode alcançar. Não diz para onde ir, por onde fugir nem onde pôr equipe.

## Onde registrar

- Decisão de stack, de medida ou de fonte de dados: [docs/arquitetura.md](docs/arquitetura.md), com o motivo. Decisão grande ganha um registro em [docs/produto/decisoes/](docs/produto/decisoes/).
- O que foi testado e não entrou: [docs/pesquisa/nao-adotados.md](docs/pesquisa/nao-adotados.md).

## Licença

O código é distribuído sob a [licença MIT](LICENSE). Ao contribuir, você concorda que a sua contribuição sai sob a mesma licença.
