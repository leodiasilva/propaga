# ADR 0005: usar pontos de combate do CBMRR só para rotular casos da calibração

**Data:** 21/11/2026 · **Situação:** não adotada em 21/11/2026: o dono decidiu seguir sem os dados de combate nesta competição. Fica como registro e como próximo passo do produto · Altera a regra 2 do `CLAUDE.md` deste projeto

## Contexto

A calibração (ADR 0004) compara a simulação com o avanço do fogo visto por satélite. Um evento que parou porque foi combatido aparece igual a um que parou sozinho, e o motor é punido por prever um avanço que só não aconteceu porque alguém apagou. O dono propôs usar os pontos de combate registrados nos sistemas do CBMRR para identificar esses casos.

A regra 2 do `CLAUDE.md` proibia qualquer dado do CBMRR, com base num resumo do regulamento que dizia "nada de dados de incidentes reais de órgãos". O texto oficial, lido em 21/11/2026, não diz isso:

- **Item 6.9:** "As demos não podem expor dados pessoais reais de terceiros."
- **Item 6.5:** "O time declara que tem o direito de usar tudo o que submete."
- **Item 11.3:** o time garante que o projeto não viola direitos de terceiros.
- **Item 6.2:** código anterior não público não pode ser copiado.

O regulamento restringe dado pessoal na demo, código privado anterior e uso sem direito. Não proíbe dado real de incidente nem dado de órgão público.

## Decisão proposta

Usar os pontos de combate com estas condições, todas obrigatórias:

1. **Autorização do CBMRR** para este uso, registrada por escrito pelo dono. É o que sustenta os itens 6.5 e 11.3.
2. **Extração mínima, feita pelo dono.** O Claude não lê banco de produção nem dumps (regras da casa). O arquivo traz só: latitude, longitude, data e hora de início, data e hora de fim. Sem nome, matrícula, guarnição, relato ou número de ocorrência.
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

## Respostas do dono (21/11/2026)

- **Spark** é um sistema do CBMRR. Vale para ele o mesmo que para o IGNIS: dado só nas condições acima, código nunca.
- **A camada pública de notificações de combate do Painel do Fogo não existe** no serviço do Censipam. Não há fonte pública para esse dado; o único caminho é a extração autorizada.
