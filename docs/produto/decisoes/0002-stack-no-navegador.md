# ADR 0002: tudo no navegador, sem servidor, licença MIT

**Data:** 21/11/2026 · **Situação:** aceita

## Contexto

O regulamento exige uma demo no ar durante toda a avaliação, acessível sem login, e o repositório fica congelado de 30/11 até a final de 12/12. Havia duas opções: motor em Python com API, ou tudo no navegador.

## Decisão

- **Motor de simulação em JavaScript, rodando no navegador.** Não há backend.
- **Vite** para o build, **MapLibre GL** para o mapa e **Vitest** para os testes.
- **GitHub Pages** hospeda a demo; **GitHub Actions** roda os testes e faz o deploy.
- **Licença MIT.**

## Como os dados chegam atualizados

| Dado | Como chega |
|---|---|
| Vento e umidade (Open-Meteo) | O navegador chama a API na hora da simulação; não exige chave |
| Focos de calor (FIRMS, INPE) | Rotina agendada no GitHub Actions baixa os focos de Roraima e publica um JSON no Pages. A chave do FIRMS fica em secret |
| Uso do solo (MapBiomas) e relevo | Arquivos estáticos preparados uma vez por script |

**A rotina agendada nunca faz commit.** Ela publica o arquivo como artefato do deploy do Pages. Um commit automático depois de 30/11 violaria o congelamento do repositório.

A tela mostra o horário dos dados. Se uma fonte falhar, a demo usa o último arquivo publicado e avisa que os dados estão desatualizados.

## Atualização de 21/11/2026

Os focos não precisam da rotina no GitHub Actions. O INPE publica o CSV diário sem chave e com acesso liberado para navegador, então o app o lê direto. O FIRMS, que exigiria chave e a rotina agendada, não é usado. O GitHub Actions fica só para os testes e o deploy.

## Consequências

- Não há servidor para cair durante a avaliação.
- A resolução da grade é limitada pelo que o navegador calcula em poucos segundos.
- Scripts de preparação de dados podem ser em qualquer linguagem, pois rodam fora da demo.
- Falta confirmar se o Open-Meteo e o FIRMS aceitam o uso previsto (termos e CORS); ver `docs/dados/fontes.md`.
