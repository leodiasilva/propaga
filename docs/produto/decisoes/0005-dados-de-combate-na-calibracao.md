# ADR 0005: usar pontos de combate do CBMRR só para rotular casos da calibração

**Data:** 21/11/2026 · **Situação:** não adotada em 21/11/2026: o autor decidiu seguir sem os dados de combate nesta competição. Em 22/11/2026 o autor extraiu os registros de combate e o teste de valor deu **negativo** (seção "Resultado do teste"); a decisão se mantém · Altera a regra 2 do `CLAUDE.md` deste projeto (alteração não aplicada)

## Contexto

A calibração (ADR 0004) compara a simulação com o avanço do fogo visto por satélite. Um evento que parou porque foi combatido aparece igual a um que parou sozinho, e o motor é punido por prever um avanço que só não aconteceu porque alguém apagou. O autor propôs usar os pontos de combate registrados nos sistemas do CBMRR para identificar esses casos.

A regra 2 do `CLAUDE.md` proibia qualquer dado do CBMRR, com base num resumo do regulamento que dizia "nada de dados de incidentes reais de órgãos". O texto oficial, lido em 21/11/2026, não diz isso:

- **Item 6.9:** "As demos não podem expor dados pessoais reais de terceiros."
- **Item 6.5:** "O time declara que tem o direito de usar tudo o que submete."
- **Item 11.3:** o time garante que o projeto não viola direitos de terceiros.
- **Item 6.2:** código anterior não público não pode ser copiado.

O regulamento restringe dado pessoal na demo, código privado anterior e uso sem direito. Não proíbe dado real de incidente nem dado de órgão público.

## Decisão proposta

Usar os pontos de combate com estas condições, todas obrigatórias:

1. **Autorização do CBMRR** para este uso, registrada por escrito pelo autor. É o que sustenta os itens 6.5 e 11.3.
2. **Extração mínima, feita pelo autor.** O Claude não lê banco de produção nem dumps (regras da casa). O arquivo traz só: latitude, longitude, data e hora de início, data e hora de fim. Sem nome, matrícula, guarnição, relato ou número de ocorrência.
3. **Fora do git e fora da demo.** O arquivo fica em `dados/brutos/`, que o git ignora. Nenhum ponto de combate aparece no repositório, na tela ou no vídeo.
4. **Um único uso:** marcar cada caso de calibração como combatido ou não, cruzando posição e horário com os eventos do Censipam.
5. **Transparência:** o README e o vídeo dizem que casos com combate registrado foram tratados à parte na calibração, e com base em que dado.

O que continua proibido: qualquer código do IGNIS ou de outro sistema da casa (item 6.2), e qualquer dado pessoal.

## Nova redação da regra 2 do `CLAUDE.md`

> **Dado de órgão público só com autorização e sem dado pessoal.** Dados abertos entram com a licença registrada em `docs/dados/fontes.md`. Dado do CBMRR só nas condições da ADR 0005: autorizado, mínimo, fora do git e fora da demo. Nunca ler banco de produção nem dump.

## Consequências

- A calibração pode separar fogo livre de fogo combatido, o que reduz o viés de superestimar.
- O repositório público passa a conter um resultado que depende de um dado que o júri não vê. Por isso a transparência do item 5 é obrigatória, e a calibração também é publicada sem esse rótulo, para comparação.
- Se a autorização não vier a tempo, a calibração segue sem o rótulo, usando só as camadas públicas de queima prescrita e de queima licenciada do SIGGARR.

## Respostas do autor (21/11/2026)

- **Spark** é um sistema do CBMRR. Vale para ele o mesmo que para o IGNIS: dado só nas condições acima, código nunca.
- **A camada pública de notificações de combate do Painel do Fogo não existe** no serviço do Censipam. Não há fonte pública para esse dado; o único caminho é a extração autorizada.

## Resultado do teste (22/11/2026)

O autor extraiu os registros de combate do IGNIS (as duas temporadas, 11/2024 a 04/2026), com posição e hora de início, para `dados/brutos/combate/`, que o git ignora. Nada desse arquivo está no repositório. O teste é `scripts/calibracao/rotular_combate.mjs`, com os critérios escritos antes de rodar:

1. pelo menos 80 casos combatidos com avanço observado, no capim (lavrado, pasto e campo úmido), entre os pares de até 3 h;
2. diferença de erro entre casos combatidos e não combatidos **do mesmo evento** de pelo menos 0,40 no log (fator 1,5), com intervalo de confiança de 95% acima de zero.

A comparação dentro do mesmo evento é a que vale: o combate se concentra em eventos grandes e longos, que já erram diferente, e a comparação geral fica inflada.

**Resultado: os dois critérios falharam.**

- **Casos de menos.** Na configuração fixada antes (combate a até 3 km do evento, durando 6 h), só 15 casos combatidos com avanço entraram na conta. Aumentando raio e duração, 54. Com pares de até 12 h, 126.
- **Efeito pequeno.** No cenário mais generoso (5 km, 12 h, pares de até 12 h, 34 eventos pareados), a diferença dentro do evento foi de +0,16 no log, ou fator 1,2, com intervalo de −0,24 a +0,56. A direção é a esperada (o motor superestima mais onde houve combate), mas não se distingue de zero. A diferença geral, inflada pelo tamanho do evento, ficou entre +0,28 e +0,56.
- **Por que há tão poucos casos.** A maior parte dos combates registrados não coincide, no espaço e no tempo, com nenhum evento do Censipam: são fogos pequenos ou que o satélite não registra como evento. O cruzamento em si é real: com as datas de combate deslocadas de 7 e de 14 dias, ele cai para 0 ou 1 caso, e a hora do arquivo está em UTC (o pico de coincidência é em zero).

**Consequências**

- A ADR continua **não adotada** e a regra 2 do `CLAUDE.md` não muda. A calibração segue sem rótulo de combate, e a ressalva de que o ajuste descreve "o fogo como o satélite o vê, com combate incluído" continua valendo ([calibracao.md](../../pesquisa/calibracao.md)).
- O combate explica, no máximo, uma parte pequena do erro do motor no lavrado. O multiplicador de 0,28 do lavrado vem sobretudo do modelo de capim, não do combate.
- O teste fica reproduzível para quem tiver o arquivo: `node scripts/calibracao/rotular_combate.mjs --combate dados/brutos/combate/combate.csv`, com colunas `lat,lon,inicio,fim`.
- **Publicação como dado aberto** pelo CBMRR é decisão à parte e não depende do Propaga. Se acontecer, só as ações de combate (e, se quiser, queima prescrita e aceiro), com posição e hora. As colunas de usuário, foto, instituição e as visitas a propriedades, que expõem moradores, ficam de fora.
