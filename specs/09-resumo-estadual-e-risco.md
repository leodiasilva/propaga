# 09. Resumo estadual e Risco de Fogo do INPE

## Objetivo

Dar, na abertura da tela, a situação de Roraima em poucos números, e oferecer como contexto opcional o Risco de Fogo que o INPE calcula. Nenhuma das duas partes roda simulação nem muda a projeção.

## Requisitos

### Parte 1: resumo de Roraima na ficha inicial

1. O resumo fica no topo da ficha inicial, acima de "Fogos de agora", e usa só o que a página já carrega: os eventos e alertas do Painel do Fogo (Censipam) e as camadas de `public/dados/territorio/`.
2. Mostra: eventos de fogo ativos, eventos em observação, a área somada de todos os eventos e os alertas de possível novo evento.
3. Mostra quantos eventos ativos têm o centro dentro ou a até 5 km de terra indígena, de unidade de conservação e de localidade. A medida é pelo centro do evento, não pelo perímetro, e o texto diz isso ("com o centro dentro ou a até 5 km").
4. Camada de território que não carregou não entra na frase: a tela não diz "nenhum" sobre o que não pôde conferir.
5. "Para conferir primeiro" aponta no máximo dois eventos ativos, cada um com o critério dito: maior área e mais perto de localidade. Não há "prioridade de combate" nem ordem para agir.
6. Com os fogos vindos da cópia do navegador ou do retrato publicado com o site, o título troca "agora" pela data e hora dos registros (a mesma do aviso do topo) e a nota diz o que aconteceu, de quando são os registros e de que fonte: "Os dados ao vivo estão indisponíveis. O mapa mostra os registros de [data e hora], da fonte Painel do Fogo (Censipam)", seguido de onde eles estavam guardados (neste navegador ou junto com o site).
7. Sem evento e sem alerta, o resumo não aparece (a lista já diz que não há fogo).
8. Na largura de celular (até 760 px) ficam só o título e uma linha curta de números.
9. Se o resumo falhar, a lista de fogos segue sem ele.

### Parte 2: camada opcional "Risco de Fogo do dia (INPE)"

10. A camada fica no painel "Camadas", desligada por padrão; nada é baixado enquanto estiver desligada.
11. O dado é o Risco de Fogo observado do Programa Queimadas (INPE), de um dia fixo, recortado para Roraima por `scripts/preparar_risco_fogo.py` e publicado em `public/dados/risco_fogo/` (imagem e JSON com a data). O navegador não lê o servidor do INPE: o arquivo de lá é um NetCDF de cerca de 11 MB.
12. A tela mostra, ao ligar: o crédito "Risco de Fogo: Programa Queimadas, INPE", a data do dado e há quantos dias foi, que não é modelo do Propaga, que não entra na projeção e que não se atualiza sozinho.
13. A legenda traz as cinco classes do INPE (Mínimo, Baixo, Médio, Alto, Crítico) com as faixas da Tabela 3.5 do método do INPE (versão 11, 2019). As cores são escolha do Propaga.
14. Se o arquivo faltar, vier fora do formato ou o mapa recusar a camada, a caixa desmarca, a nota avisa e o resto da tela segue igual.
15. A fonte, a licença e o modo de gerar estão em `docs/dados/fontes.md` e em `public/dados/LEIAME.md`.

## Fora do escopo

- Simular todos os eventos para ordenar o resumo.
- Medir a distância pelo perímetro do evento ou pela frente de fogo.
- Risco de Fogo previsto (os GeoTIFF de hoje e dos três dias seguintes) e atualização automática diária da camada.
- Usar o Risco de Fogo dentro do motor ou da validação da tela.

## Critérios de aceite

- `npm test` passa, com `src/ui/resumo_estadual.test.js` cobrindo lista vazia, cópia e retrato, e `src/ui/risco_fogo.test.js` cobrindo o arquivo publicado, a falha de carga e a caixa desligada.
- `npm run build` passa.
- Em 375 px de largura o resumo ocupa cerca de 70 px de altura e a página não ganha rolagem horizontal.
- Ao ligar a camada, a nota mostra a data do arquivo publicado e a legenda aparece; ao desligar, a imagem e a legenda somem.

## Onde está

- Parte 1: `src/ui/resumo_estadual.js` e `src/ui/resumo_estadual.test.js`; ganchos em `src/main.js` (`desenharResumoEstadual`, chamada em `atualizarListaDeFogos`) e em `index.html` (`#resumo-estadual`); estilo no fim de `src/estilo.css`.
- Parte 2: `src/ui/risco_fogo.js` e `src/ui/risco_fogo.test.js`; `scripts/preparar_risco_fogo.py`; `public/dados/risco_fogo/`; ganchos em `src/main.js` (`criarCamadaDoRisco`, junto das chaves das camadas) e em `index.html` (`#risco-fogo`, `#risco-fogo-info`, `#risco-fogo-legenda`).
