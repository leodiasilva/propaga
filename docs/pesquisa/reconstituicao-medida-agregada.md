# Medida agregada da reconstituição

Rodada em 22/11/2026 por `scripts/reconstituicao/medida_agregada.mjs`: **300 eventos sorteados** do catálogo (5.651 eventos com 3 observações ou mais, em Roraima), **semente 20261122**, sem nenhum critério de qualidade. Os 300 foram reconstituídos; nenhum ficou de fora. A leitura é a de cada passagem (o motor parte do perímetro real e corre até a seguinte), com a área de influência do Censipam como domínio e os ajustes de `src/motor/calibracao.json`.

É a resposta a "vocês só mostraram os casos bons".

## Resultado (mediana e faixa de 25% a 75%)

| Medida | Fogo típico (com meia-vida de 4 h) | Fogo livre (sem meia-vida) |
|---|---|---|
| Erro de hora | 0,0 h (0,0 a 4,1) | 0,1 h (0,0 a 5,0) |
| Ordem de chegada (tau-b) | 0,47 (0,27 a 0,62) | 0,41 (0,22 a 0,59) |
| Velocidade, simulado ÷ real | **0,32×** (0,07 a 0,91) | **0,51×** (0,17 a 1,05) |
| Chegou a tempo (alcance) | 21% (7% a 47%) | 34% (14% a 61%) |

O fogo real ficou **entre o típico e o livre** (velocidade) em apenas **33 de 297 eventos (11%)**.

## O que isto diz

- **O modelo anda mais devagar que o fogo real** na maioria dos eventos, mesmo sem a meia-vida. A mediana de 0,32× (típico) e 0,51× (livre) é coerente com o que a calibração já mostrava nos intervalos longos (`satelites-de-fogo.md`): os ajustes foram calibrados em avanços de até 3 h e o motor não tem o ciclo diário de atividade nem sabe de reforço do fogo.
- **A frase "o incêndio real costuma ficar entre as duas leituras" estava errada** e foi retirada da ficha, da ADR 0006 e do CHANGELOG. No lugar, a ficha mostra este número ao lado das medidas de cada evento.
- O erro de hora mediano perto de zero não é bom sinal por si só: muitos eventos têm poucas células novas alcançadas, e o erro é medido só nas alcançadas. O alcance (21% e 34%) mostra a outra face.
- A ordem de chegada (0,47 e 0,41) mostra que o motor acerta parte da direção, não só o ritmo.

## Limites

- A amostra é do catálogo, que tem eventos de 3 a 200 passagens; eventos curtos pesam tanto quanto os longos.
- O combustível é o MapBiomas 2025 mesmo para eventos de 2023 e 2024.
- A área de influência superestima eventos pequenos; a medida de eventos com cicatriz de imagem (vitrine) deve ser lida à parte.
