# Propaga

Simulador web que projeta a área provável de um incêndio em Roraima nas próximas **3, 6 e 12 horas**, a partir de um foco de calor, e mostra o que está no caminho do fogo.

Projeto do time **Ignis Propaga** no **Hack Brasil 2026**, trilha **Meio ambiente e economia verde**.

## O problema

Roraima tem dois regimes de fogo bem diferentes:

- **Lavrado (savana):** o capim seco queima rápido e o vento decide a direção.
- **Floresta:** o fogo rasteiro avança devagar e depende da umidade da serrapilheira.

O Propaga trata os dois com parâmetros distintos.

## Como funciona

1. O usuário clica no mapa ou escolhe um foco real de satélite.
2. O sistema cruza vento, umidade, relevo e tipo de vegetação.
3. Desenha a mancha projetada, com faixas de incerteza (cenário provável e pior caso), e lista as comunidades, estradas e terras indígenas dentro dela.

É **apoio à decisão** para brigadistas, defesa civil e bombeiros, não uma previsão exata. A comparação com queimadas passadas reais mostra o acerto e o limite do modelo.

## Dados abertos

Cobertura e uso da terra (MapBiomas no Brasil, ESA WorldCover fora), eventos de fogo (Censipam, Painel do Fogo), focos de calor (INPE, Programa Queimadas), previsão do tempo (Open-Meteo) e, em breve, relevo (SRTM ou Copernicus). Os detalhes e os termos de uso estão em [docs/dados/fontes.md](docs/dados/fontes.md).

## Documentação

| Documento | Conteúdo |
|---|---|
| [docs/produto/visao.md](docs/produto/visao.md) | Ideia, público, enquadramento na trilha e escopo do MVP |
| [docs/arquitetura.md](docs/arquitetura.md) | Fluxo dos dados, simulador, interface e validação |
| [docs/dados/fontes.md](docs/dados/fontes.md) | Fontes de dados abertos e termos de uso |
| [docs/pesquisa/](docs/pesquisa/) | Simuladores de referência e artigos científicos que embasam o modelo |
| [docs/competicao/regulamento.md](docs/competicao/regulamento.md) | Regras do Hack Brasil, checklist de inscrição e submissão, riscos |
| [docs/competicao/cronograma.md](docs/competicao/cronograma.md) | Plano dia a dia até a submissão |
| [docs/competicao/roteiro-video.md](docs/competicao/roteiro-video.md) | Roteiro do vídeo de 3 minutos |
| [docs/produto/decisoes/](docs/produto/decisoes/) | Decisões registradas (ADR) |
| [CHANGELOG.md](CHANGELOG.md) | Histórico de mudanças |

## Como rodar

Requer Node 22 ou mais recente.

```bash
npm install
npm run dev      # abre em http://localhost:5173
npm test         # testes
npm run build    # gera a pasta dist/
```

O app roda inteiro no navegador, sem servidor.

## Estado

Em desenvolvimento: um clique no mapa já projeta a mancha de 3, 6 e 12 horas, respeitando rios e matas, com a previsão real de vento e umidade. O mapa mostra os eventos de fogo do Painel do Fogo do Censipam, e a simulação parte da frente de fogo de cada um. Os próximos passos são o relevo, a validação e as faixas de incerteza. Demo pública: *a publicar*. Vídeo: *a publicar*.

## Licença

[MIT](LICENSE). Limite estadual: IBGE. Cobertura e uso da terra: Projeto MapBiomas, Coleção 11 da Série Anual de Mapas de Cobertura e Uso da Terra do Brasil (2025); fora do Brasil, © ESA WorldCover project 2021 (CC BY 4.0), contém dados Copernicus Sentinel modificados. Eventos de fogo: Censipam, Painel do Fogo. Focos de calor: INPE, Programa Queimadas. Previsão do tempo: Open-Meteo. Mapa-base: OpenFreeMap, com dados © OpenStreetMap.
