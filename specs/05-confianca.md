# Spec 05: confiança

**Situação:** entregue.

## Objetivo

Quem usa a projeção sabe quanto confiar nela: o que foi medido contra incêndios reais, onde o modelo erra e como refazer os números.

## Requisitos

### Na tela

- **R1.** A aba "Confiança" abre com três números: a parcela dentro do dobro até 3 horas, quanto os cenários adversos alcançaram e o exagero de 6 a 12 horas.
- **R2.** A mesma aba diz o que o modelo não vê: o vento de cada lugar, o fogo entre edificações e o carbono da floresta.
- **R3.** O detalhe do teste fica a um clique.
- **R4.** Os números da tela vêm de `src/motor/calibracao.json`, não de texto escrito à mão.

### Método

- **R5.** A validação compara o avanço simulado com o avanço observado por satélite em pares de observações seguidas do mesmo incêndio, tirados do Painel do Fogo (junho de 2023 a novembro de 2026).
- **R6.** O ajuste usa só pares anteriores a julho de 2025. Os posteriores ficam para o teste, e nenhum incêndio aparece dos dois lados.
- **R7.** A calibração ajusta só a velocidade de cada vegetação.
- **R8.** A medida principal é "dentro do dobro": o avanço simulado entre a metade e o dobro do observado. O "erro perigoso" (simulado abaixo da metade do observado) é publicado junto.

### O que tem de estar dito

- **R9.** O README e a tela publicam os limites conhecidos junto com os números, entre eles: uma previsão constante supera o motor na medida principal; a direção não se mostrou melhor que um círculo no teste em incêndios futuros; a velocidade da floresta parou no teto do ajuste; de 6 a 12 horas a projeção exagera; o conjunto de teste foi consultado várias vezes.
- **R10.** Nenhum texto usa "acerto", "precisão", "cenário provável" ou "pior caso" para descrever o resultado.
- **R11.** A avaliação em incêndios futuros tem a regra registrada em commit antes de medir, e o resultado é publicado como saiu.

### Reprodução

- **R12.** `node scripts/reproducao/conferir_numeros.mjs` refaz as linhas de até 3 horas da tabela do README a partir de `docs/reproducao/pares_de_teste.csv` e sai com erro se não baterem com `src/motor/calibracao.json`.
- **R13.** A mesma conferência roda dentro de `npm test` (`src/reproducao.test.js`) e, com ele, antes de cada publicação.
- **R14.** O que não sai dessa tabela (6 a 12 horas, intervalo de 95%, alcance dos cenários adversos) está dito como tal em [docs/reproducao/](../docs/reproducao/LEIAME.md).

## Fora do escopo

- Validar a direção e a forma da mancha: a medida principal mede só a distância do avanço.
- Validar os pontos de partida de eventos sem frente recente.
- Afirmar que o motor prevê melhor que uma regra simples.

## Critérios de aceite

- A aba Confiança mostra os três números e a lista do que o modelo não vê.
- `node scripts/reproducao/conferir_numeros.mjs` termina sem erro.
- Alterar um número da validação em `src/motor/calibracao.json` faz `npm test` falhar.
- Os números do README batem com `src/motor/calibracao.json` e com [calibracao.md](../docs/pesquisa/calibracao.md).

## Onde está

| O quê | Arquivo |
|---|---|
| Números em uso | `src/motor/calibracao.json` |
| Textos da validação na tela | `src/validacao.js` |
| Calibração e avaliação | `scripts/calibracao/` |
| Avaliação em incêndios futuros | `scripts/acompanhamento/` |
| Reprodução | `scripts/reproducao/`, `docs/reproducao/` |

Decisões: [ADR 0004](../docs/produto/decisoes/0004-calibracao-com-eventos-reais.md) (calibração com eventos reais), [ADR 0008](../docs/produto/decisoes/0008-revisao-da-validacao-e-limites-de-uso.md) (revisão da validação). Método: [calibracao.md](../docs/pesquisa/calibracao.md), [acompanhamento-ao-vivo.md](../docs/pesquisa/acompanhamento-ao-vivo.md).
