# ADR 0005: registros de combate na calibração

**Data:** 21/11/2026 · **Situação:** não adotada. O Propaga não usa registro de combate nem outro dado institucional: só dados abertos ou sintéticos. Texto reduzido em 23/11/2026; a versão completa está no histórico do repositório.

## Contexto

A calibração ([ADR 0004](0004-calibracao-com-eventos-reais.md)) compara a simulação com o avanço do fogo visto por satélite. Um evento que parou porque foi combatido aparece igual a um que parou sozinho, e o motor é punido por prever um avanço que só não aconteceu porque alguém apagou. A proposta era rotular os casos de calibração como combatidos ou não, a partir dos pontos de combate registrados pelos bombeiros.

O regulamento não veda dado real de incidente: o item 6.9 restringe dado pessoal na demo, o 6.2, código anterior não público, e os itens 6.5 e 11.3 exigem que o time tenha o direito de usar o que submete. Mesmo assim, a regra do projeto é mais estrita: nenhum dado de órgão público que não seja aberto.

## Decisão

Não adotar. A calibração segue sem rótulo de combate, e a regra 2 do `CLAUDE.md` não muda.

## O que foi verificado antes de fechar

Em 22/11/2026 o autor fez um teste exploratório, com os registros de combate fora do repositório, para saber se valia a pena insistir na ideia. Os critérios foram escritos antes de rodar: pelo menos 80 casos combatidos com avanço observado no capim, e uma diferença de erro de fator 1,5 entre casos combatidos e não combatidos do mesmo evento.

**Os dois critérios falharam:** 15 casos na configuração fixada antes, e, no cenário mais generoso, uma diferença de fator 1,2 que não se distingue de zero. A maior parte dos combates não coincide com nenhum evento do satélite: são fogos pequenos.

Nada desse teste entrou no projeto: nenhum dado, nenhum ajuste do motor e nenhum número da validação dependem dele. O script do teste, que lê os registros de um arquivo local e não traz dado nenhum, foi escrito durante o evento e fica no histórico (commit `f47e8dc`); saiu da árvore em 23/11, quando a ideia foi fechada.

## Consequências

- O ajuste da calibração descreve "o fogo como o satélite o vê, com combate incluído", e a documentação diz isso ([calibracao.md](../../pesquisa/calibracao.md)).
- Se um dia os registros de combate forem publicados como dado aberto, a ideia pode ser reavaliada numa ADR nova, só com posição e hora das ações, sem nenhum dado pessoal.
