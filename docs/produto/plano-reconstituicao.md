# Reconstituição de incêndios passados: plano de implementação

> **Para quem executa:** use superpowers:executing-plans (ou subagent-driven-development) e siga as tarefas na ordem. Os passos usam caixas `- [ ]`.

**Meta:** reconstituir no mapa, hora a hora, como um incêndio passado andou dentro da cicatriz (ou da área de influência) real, com o vento e a umidade da época, e medir o acerto.

**Arquitetura:** funções puras em `src/reconstituicao/` (rodam no Node e no navegador, com o mesmo código) reaproveitam o motor `simular`. Scripts em `scripts/reconstituicao/` montam o catálogo e rodam um evento no Node. A tela entra depois, como modo novo, em arquivos novos.

**Tecnologia:** JavaScript puro, Vitest, MapLibre GL 6 (já no projeto); Python 3 com rasterio só para a triagem do Sentinel-2.

**Desenho:** `docs/produto/reconstituicao.md` (aprovado em 22/11/2026). Em dúvida, ele vale.

## Restrições globais

- Só dados abertos; nada do CBMRR, do IGNIS ou de outro sistema da casa. Nunca entram `dados/` nem `scripts/calibracao/rotular_combate.mjs`.
- **Não editar** `src/motor/`, `src/cenarios.js`, `scripts/calibracao/` nem `scripts/acompanhamento/` (são da frente do motor); importar deles é permitido. Precisando de mudança ali, pedir à orquestradora.
- `src/main.js` e `src/ui/` só a partir de segunda 23/11 de manhã, e `main.js` só no seletor de modo.
- Commits pequenos, em português, com `git add` por caminho explícito (nunca `-A`, `.` ou `commit -a`) e a linha `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`. CHANGELOG só na hora do commit. Sem push.
- Banco em UTC; operação em `America/Boa_Vista` (UTC-4). Tempos nas funções são milissegundos desde 1970 (UTC); duração do motor em minutos.
- Ajustes do motor: os de `src/motor/calibracao.json`, sem alterar.
- `docs/dados/fontes.md`: acrescentar só as linhas da reconstituição. Teste: `npm test`; build: `npm run build`. O projeto não tem lint.

## Foco da revisão

Cada linha tem o teste na tarefa dona.

1. Evento com menos de 3 observações depois de juntar passagens próximas: fora do catálogo (T7); `rodarEvento` falha com mensagem clara (T8).
2. Perímetro que não cabe na janela, ou fora do Brasil (sem relevo): aviso, nunca quebra (T8).
3. Perímetros acumulados que encolhem, geometria nula ou MultiPolygon: valem "a primeira observação que contém a célula" e geometria nula é ignorada (T1, T3).
4. Clima com horas faltando (`null`) ou resposta de erro: falha explícita, nunca `NaN` silencioso (T6).
5. Domínio vazio, ou ignição fora do domínio (cicatriz que não cobre a primeira observação): a ignição usa as células da primeira observação dentro do domínio; se não sobrar nenhuma, erro claro (T2, T4).

## Estrutura de arquivos

| Arquivo | Responsabilidade |
|---|---|
| `src/reconstituicao/observacoes.js` | passagens do Censipam viram observações (juntando as próximas) |
| `src/reconstituicao/dominio.js` | por onde o fogo pode andar e de que fonte |
| `src/reconstituicao/observado.js` | em que observação cada célula apareceu |
| `src/reconstituicao/clima_passado.js` | clima horário de uma data passada |
| `src/reconstituicao/corrida.js` | roda o motor: a cada passagem e contínua |
| `src/reconstituicao/medidas.js` | erro de hora, ordem, velocidade, alcance |
| `src/reconstituicao/catalogo.js` | busca por ID e por data no catálogo |
| `scripts/reconstituicao/montar_catalogo.mjs` | gera `public/dados/reconstituicao/catalogo.json` |
| `scripts/reconstituicao/lib.mjs`, `rodar_evento.mjs` | janela e execução de um evento no Node |
| `scripts/reconstituicao/triagem_sentinel.py` | escolhe os eventos de vitrine pela cicatriz de imagem |

---

## Fase 1: núcleo (22 e 23/11)

### Tarefa 1: observações

**Arquivos:** criar `src/reconstituicao/observacoes.js` e `observacoes.test.js`.

**Interfaces:**
- Produz: `passagensDoGeoJSON(geojson) -> Passagem[]` e `agruparObservacoes(passagens) -> Observacao[]`, com `Passagem = {tempo: number, areaHa: number, focos: number, geometria: object}` e `Observacao` do mesmo formato.

- [ ] **Passo 1: testes.** `agruparObservacoes junta passagens a menos de 30 min e fica a de maior área`: entradas em 0, 20 e 100 min com áreas 10, 12 e 20 e focos 3, 2 e 1 dão 2 observações; a primeira tem a geometria da passagem de 12 ha e `focos === 5`. `ordena por tempo`: entrada fora de ordem sai em ordem. `passagensDoGeoJSON ignora feições sem geometria` e converte `dt_passagem` para milissegundos.
- [ ] **Passo 2: rodar** `npx vitest run src/reconstituicao/observacoes.test.js`; esperado: falha (módulo não existe).
- [ ] **Passo 3: implementar** as duas funções. A regra de junção é a de `scripts/calibracao/montar_casos.mjs` (limite de 30 min), com a soma dos focos sempre feita.
- [ ] **Passo 4: rodar** o mesmo teste; esperado: passa. Commitar: `git add src/reconstituicao/observacoes.js src/reconstituicao/observacoes.test.js`.

### Tarefa 2: domínio

**Arquivos:** criar `src/reconstituicao/dominio.js` e `dominio.test.js`.

**Interfaces:**
- Consome: `celulasDasGeometrias` (`src/rasterizar.js`), `CLASSE` (`src/motor/parametros.js`), `Observacao` da T1.
- Produz: `FONTES = {AREA_INFLUENCIA, SENTINEL2, MAPBIOMAS}`, cada uma com `{id, rotulo}`; `dominioDoEvento({observacoes, janela, cicatriz = null, fonteDaCicatriz = null, folgaCelulas = 4}) -> {celulas: Set<number>, fonte}` (índice da célula = `lin * n + col`); `aplicarDominio(classes: Uint8Array, dominio, n) -> Uint8Array` (cópia).

- [ ] **Passo 1: testes**, com janela `{oeste: 0, norte: 10, celulaGraus: 1, n: 10}` e a última observação um quadrado de lon 2 a 5 e lat 6 a 9 (9 células). Sem cicatriz: `celulas.size === 9` e fonte `area-de-influencia`. Com cicatriz de lon 3 a 5, lat 6 a 9: `size === 6`, fonte da cicatriz. Com um pedaço da cicatriz a mais de 4 células da observação: fica fora (`size` continua 6). `aplicarDominio` põe `CLASSE.NAO_QUEIMA` fora do domínio, mantém dentro e não altera o vetor original. Domínio vazio: `dominioDoEvento` lança `Error('Domínio vazio')`.
- [ ] **Passo 2: rodar**; esperado: falha.
- [ ] **Passo 3: implementar.** Cicatriz recortada pela última observação dilatada em `folgaCelulas` (disco, como `dilatar` de `scripts/calibracao/lib.mjs`, reescrito aqui). A fonte é a da cicatriz quando houver, senão `AREA_INFLUENCIA`.
- [ ] **Passo 4: rodar**; esperado: passa. Commitar os dois arquivos.

### Tarefa 3: observado

**Arquivos:** criar `src/reconstituicao/observado.js` e `observado.test.js`.

**Interfaces:**
- Consome: T1, T2, `celulasDasGeometrias`.
- Produz: `observacaoDeCadaCelula(observacoes, janela, dominio) -> Int16Array(n*n)` (índice da primeira observação cujo perímetro contém a célula, só dentro do domínio; `-1` nas demais); `intervaloDaObservacao(observacoes, k) -> {de: number, ate: number}` (`de` é o tempo da observação anterior; para `k = 0`, `de = ate`).

- [ ] **Passo 1: testes.** Três perímetros crescentes em quadrados aninhados: a célula do centro vale 0, a da primeira coroa 1, a da segunda 2, e fora do domínio `-1`. Perímetro que encolhe numa observação (a 2 contém menos que a 1): a célula mantém o índice da primeira que a continha. Observação com `geometria: null`: ignorada sem erro. `intervaloDaObservacao(obs, 2)` devolve `{de: obs[1].tempo, ate: obs[2].tempo}`.
- [ ] **Passo 2: rodar**; falha.
- [ ] **Passo 3: implementar** percorrendo as observações em ordem e preenchendo só células ainda `-1`.
- [ ] **Passo 4: rodar**; passa. Commitar.

### Tarefa 4: corrida

**Arquivos:** criar `src/reconstituicao/corrida.js` e `corrida.test.js`.

**Interfaces:**
- Consome: `simular`, `areaQueimadaHa` (`src/motor/propagacao.js`), `CLASSE`, T1 a T3, `climasAPartirDe` da T6.
- Produz:
  - `corridaPorPassagem({observacoes, janela, classes, elevacao, climas, dominio, ajustes}) -> Segmento[]` com `Segmento = {k, de, ate, chegada: Float64Array, frente: number[], novas: number[]}`: para cada `k >= 1`, a ignição é a frente de `k-1` (células de `k-1` ainda fora de `k-2`; se vazia, todas as de `k-1`) dentro do domínio, o resto de `k-1` vira `NAO_QUEIMA` (como em `prepararCaso` de `scripts/calibracao/lib.mjs`), o motor roda por `ate - de` minutos com `climasAPartirDe(climas, de)` e `novas` são as células observadas em `k`.
  - `corridaContinua({observacoes, janela, classes, elevacao, climas, dominio, ajustes}) -> {chegada: Float64Array, extras: {k: number, celulas: number[]}[]}`: uma corrida desde a primeira observação (minutos desde `observacoes[0].tempo`); componentes do domínio que ela não alcança (vizinhança de 4) recebem uma ignição extra na célula de menor índice de observação, com o clima a partir do tempo dessa observação e a chegada somada a ele; o resultado final é o mínimo entre as corridas.
  - `reescalarNoTempo({chegada, observacoes, observada, dominio}) -> Float64Array`: tempo real (minutos desde a primeira observação) por mapeamento linear por partes e crescente, que faz a fração do domínio queimada no tempo do motor coincidir com a fração observada em cada observação.

- [ ] **Passo 1: testes**, em grade sintética de 30×30 com combustível uniforme de lavrado, clima fixo (vento 10 km/h, umidade do capim 8%, cura 95) e `ajustes` vazios. (a) `corridaPorPassagem` com três observações em disco crescente: `novas` não vazio e `chegada` finita em pelo menos metade das `novas`; nenhuma célula fora do domínio ganha `chegada` finita. (b) `corridaContinua` com domínio de duas manchas separadas por uma faixa de `NAO_QUEIMA`: `extras.length === 1` e toda célula do domínio fica com `chegada` finita. (c) `reescalarNoTempo`: com observações em 0, 60 e 120 min e domínio que o motor queima em 10, 30 e 50 min nos mesmos pontos de fração, a saída é crescente e a célula de fração 1 sai em 120. (d) ignição fora do domínio: a ignição usa as células de `observacoes[0]` dentro do domínio; se não houver, lança `Error('Ignição fora do domínio')`.
- [ ] **Passo 2: rodar**; falha.
- [ ] **Passo 3: implementar.** A lista de `climas` precisa começar na hora cheia anterior ao tempo inicial de cada corrida.
- [ ] **Passo 4: rodar**; passa. Commitar.

### Tarefa 5: medidas

**Arquivos:** criar `src/reconstituicao/medidas.js` e `medidas.test.js`.

**Interfaces:**
- Consome: T3 e T4.
- Produz: `erroDeHora({segmentos, observacoes}) -> {medianaHoras: number|null, n: number}` (para cada célula em `novas` com `chegada` finita: distância, em horas, de `de + chegada*60000` ao intervalo `(de, ate]`, zero dentro); `tauB(x: number[], y: number[]) -> number` (Kendall tau-b, `NaN` se sem variação); `razaoDeVelocidade({segmentos, celula}) -> {mediana: number|null, n: number}` (área simulada nova até `ate - de` dividida pela observada nova, por segmento com área observada maior que zero); `alcance({segmentos}) -> number` (fração das `novas` com `chegada <= ate - de`); `medir({segmentos, observacoes, celula}) -> {erroDeHoraMedianaHoras, acertoDaOrdem, razaoDeVelocidade, alcance, observacoes: number}`.

- [ ] **Passo 1: testes com números exatos.** `tauB([1,2,3,4],[1,2,3,4]) === 1`; `tauB([1,2,3,4],[4,3,2,1]) === -1`; `tauB([1,1,2,2],[1,2,1,2])` é `0`. `tauB` com empates de `[1,1,2]` contra `[1,2,3]` é `Math.sqrt(2/3)` (dois pares concordantes entre três, um empatado em x). `erroDeHora` com célula simulada às 90 min dentro do intervalo `(60, 120]` dá 0; às 150 min dá 0,5 h. `alcance` de dois segmentos com 2 de 4 células alcançadas dá 0,5.
- [ ] **Passo 2: rodar**; falha.
- [ ] **Passo 3: implementar.** `medir` usa as células com `chegada` finita no cálculo do erro e da ordem; as demais só entram em `alcance`.
- [ ] **Passo 4: rodar**; passa. Commitar.

### Tarefa 6: clima do passado

**Arquivos:** criar `src/reconstituicao/clima_passado.js` e `clima_passado.test.js`.

**Interfaces:**
- Consome: `umidadeDoCapim`, `mataPelaChuva`, `API` equivalente de `src/clima.js`.
- Produz: `urlDoClimaPassado({lat, lon, inicio: number, fim: number, agora = Date.now()}) -> string` (API de arquivo `archive-api.open-meteo.com/v1/archive` se `fim` tem mais de 7 dias; senão `api.open-meteo.com/v1/forecast` com `past_days`; sempre `timezone=GMT`, `wind_speed_unit=kmh`); `climasDoPassado(resposta, base) -> Clima[]` com `Clima = {tempo: number, horaLocal: number, ventoKmh, ventoDe, temperatura, umidadeRelativa, umidadeCapim, ...base}` e `horaLocal = (horaUTC + 20) % 24`; falha com `Error` se qualquer hora tiver `null`; `climasAPartirDe(climas, tempo: number) -> Clima[]` (a partir da hora cheia anterior a `tempo`); `urlDaChuvaAntesDe({lat, lon, data: number}) -> string` e `buscarClimaPassado`, `buscarChuvaAntesDe` que usam `fetch`.

- [ ] **Passo 1: testes.** Fim há 30 dias: URL com `archive-api`; fim ontem: URL com `forecast` e `past_days`. `climasDoPassado` com hora `"2026-02-16T18:00"` dá `horaLocal === 14` e `tempo === Date.UTC(2026,1,16,18)`. Resposta com `wind_speed_10m` contendo `null`: lança erro. `climasAPartirDe` com tempo às 18h40 começa na entrada das 18h.
- [ ] **Passo 2: rodar**; falha.
- [ ] **Passo 3: implementar.** Variáveis horárias: `wind_speed_10m,wind_direction_10m,relative_humidity_2m,temperature_2m`.
- [ ] **Passo 4: rodar**; passa. Commitar.

### Tarefa 7: catálogo

**Arquivos:** criar `src/reconstituicao/catalogo.js`, `catalogo.test.js` e `scripts/reconstituicao/montar_catalogo.mjs`; gerar `public/dados/reconstituicao/catalogo.json`.

**Interfaces:**
- Consome: T1, `centroDasGeometrias`, `dentroDaCaixa` e `CAIXA_RORAIMA` (`src/regiao.js`).
- Produz: arquivo `{campos: ['id','inicio','fim','observacoes','areaHa','lon','lat'], eventos: number[][]}` (tempos em minutos desde 1970; só eventos com 3 ou mais observações e centro em Roraima); `eventoPorId(catalogo, id) -> Evento|null`; `eventosNaData(catalogo, 'AAAA-MM-DD') -> Evento[]` (dia em Boa Vista, UTC-4, ordenado por `areaHa` decrescente), com `Evento = {id, inicio, fim, observacoes, areaHa, lon, lat}` (tempos em ms).

- [ ] **Passo 1: testes.** Catálogo de 3 eventos: `eventoPorId` acha e devolve `null` para id inexistente. `eventosNaData('2026-02-17')` inclui um evento de 17/02 às 01h UTC (dia 16, 21h em Boa Vista) **apenas** em `'2026-02-16'`, e um evento que começa em 15/02 e termina em 18/02 aparece em 16 e 17.
- [ ] **Passo 2: rodar**; falha.
- [ ] **Passo 3: implementar** `catalogo.js` e o script, que lê `dados/brutos/censipam/mv_indicadores_queimadas_*.json`, aplica `passagensDoGeoJSON` e `agruparObservacoes`, descarta eventos com menos de 3 observações e grava o JSON compacto. Registrar no resumo do script a quantidade de eventos e o tamanho do arquivo (meta: abaixo de 1,5 MB).
- [ ] **Passo 4: rodar** os testes e `node scripts/reconstituicao/montar_catalogo.mjs`; esperado: arquivo gerado e resumo impresso. Commitar os três arquivos de código e o `catalogo.json` (é derivado de dados abertos do Censipam; linha em `docs/dados/fontes.md`).

### Tarefa 8: um evento real no Node, com as três medidas

**Arquivos:** criar `scripts/reconstituicao/lib.mjs` e `scripts/reconstituicao/rodar_evento.mjs`.

**Interfaces:**
- Consome: T1 a T6; `carregarCombustivel` de `scripts/calibracao/lib.mjs` (só importar); `calibracao.json`.
- Produz: `janelaDoEvento(combustivel, observacoes, n) -> {janela, classes, elevacao}` (recorte da grade global, como `prepararCaso`; escolhe `n` entre 201 e 801, ímpar, pelo tamanho do perímetro final mais folga; devolve `null` com aviso se não couber); `rodarEvento(id, {fonteDasPassagens}) -> {id, fonte, observacoes, medidas, segmentos}`; linha de comando `node scripts/reconstituicao/rodar_evento.mjs <id>` que imprime a tabela por passagem e as medidas, e grava `dados/trabalho/reconstituicao_<id>.json`.

- [ ] **Passo 1: teste** em `scripts/reconstituicao/lib.test.mjs` (rodado por `npx vitest run scripts/reconstituicao`): `janelaDoEvento` devolve `null` e avisa quando o perímetro passa da borda da grade; devolve janela ímpar para um perímetro pequeno. `rodarEvento` com 2 observações lança `Error` com `menos de 3 observações`.
- [ ] **Passo 2: rodar**; falha.
- [ ] **Passo 3: implementar.** Passagens: do arquivo local do mês quando existir, senão do WFS (`id_evento=<id>`, `mv_indicadores_queimadas`). Clima: `buscarClimaPassado` no centro do evento, com a umidade da mata dada pela chuva dos 30 dias antes (`mataPelaChuva`). Sem relevo (fora do Brasil): rodar sem `elevacao` e avisar.
- [ ] **Passo 4: prova.** Rodar com um evento real de 2026 com pelo menos 8 observações (por exemplo o 6484309) e colar na resposta a tabela e as quatro medidas. Rodar `npm test` completo. Commitar `scripts/reconstituicao/`.

### Tarefa 9: triagem do Sentinel-2 (em paralelo, prazo segunda 23/11, 12h)

**Arquivos:** criar `scripts/reconstituicao/triagem_sentinel.py`; saída em `dados/trabalho/triagem_sentinel.json` (fora do git).

**Interfaces:**
- Produz: para cada evento candidato (6 ou mais passagens, 300 a 3.000 ha, 2024 a 2026), cena antes e depois (Element84 `sentinel-2-l2a`, bandas `nir08`, `swir22`, `scl`; reserva: BDC `S2-16D-2`, banda `NBR`), fração de pixels válidos no perímetro, fração do perímetro com diferença de NBR acima de limiares (0,10 e 0,15) e fração da cicatriz dentro do perímetro; lista ordenada dos aprovados com `validos >= 0.7`.

- [ ] **Passo 1:** escrever o script a partir do teste de 22/11 (`C:\Users\leodi\AppData\Local\Temp\claude\63bb0f1fa11e4a66\e6583939-e8fe-4487-974b-74cd2a238112\scratchpad\s2_cenas.py`; usa `rasterio`, leitura por trecho de COG e máscara `scl` sem as classes 0, 1, 3, 8, 9, 10 e 11).
- [ ] **Passo 2:** rodar em 60 candidatos; esperado: JSON com a lista e um resumo impresso. Em seguida, gerar uma imagem por aprovado (diferença de NBR sobre o perímetro) e conferir a olho; registrar a lista final e os limiares em `docs/pesquisa/` (arquivo novo `cicatriz-sentinel2.md`) com a fonte e a licença (verificar os termos do Element84 e do BDC e escrever).
- [ ] **Passo 3:** commitar o script e o documento. Resultado vai à orquestradora: lista da vitrine, ou a decisão de seguir só com a área de influência.

**Entrega da Fase 1:** hashes dos commits, saída de `npm test` e a saída do `rodar_evento.mjs` da T8, enviados à orquestradora.

---

## Fase 2: tela (23 e 24/11; a partir de segunda de manhã)

Cada tarefa abaixo vira passos detalhados no início da fase, com a leitura do estado de `src/main.js` e `src/ui/` naquela hora. **Ponto de decisão de terça 24/11:** um evento real de ponta a ponta na tela; se não houver, corta-se a leitura contínua.

- **T10 Modo e busca.** Criar `src/ui/reconstituicao.js` (painel de busca por ID e data, lista de eventos do dia, casos de destaque) e ligar o seletor de modo em `src/main.js` pelo menor caminho. Consome `catalogo.js` e `buscarPassagens(id)` (novo, com cópia local, no padrão de `src/censipam.js`). Teste: `src/ui/reconstituicao.test.js` das funções puras de formatação de data e lista.
- **T11 Reconstituição na tela.** Criar `src/reconstituicao/executar.js` que reúne janela (`carregarJanela`, `carregarAltitude`), clima, domínio, corrida e medidas, e roda os cenários no `simulador.worker.js` existente (reduzir a provável e pior caso se passar de 5 s). Teste de paridade: o mesmo evento fixo dá as mesmas medidas no Node (`rodarEvento`) e em `executar` (fixture em `src/reconstituicao/fixtures/`).
- **T12 Camadas e ficha.** Em `src/ui/reconstituicao.js`: perímetros observados que aparecem na hora da passagem, domínio hachurado com o rótulo da fonte, setas de vento da hora e a ficha com linha do tempo, medidas e aviso "reconstituição, não previsão". Reaproveita `criarAnimacao` e `criarRegua` sem alterá-los. Verificação: captura de tela de um evento real no navegador.

## Fase 3: vitrine (24 e 25/11)

- **T13 Pacote de vitrine.** `scripts/reconstituicao/montar_vitrine.mjs` grava, para cada evento aprovado na T9, `public/dados/reconstituicao/eventos/<id>.json` com as observações, a cicatriz simplificada (GeoJSON), a fonte e as medidas pré-calculadas; `src/reconstituicao/pacote.js` lê o pacote e valida o formato. Teste: o pacote de um evento fixo passa na validação e reproduz as medidas da T8.
- **T14 Leitura contínua.** Ligar `corridaContinua` e `reescalarNoTempo` à animação, com a legenda "a hora vem das passagens de satélite; o motor dá a ordem e a direção".

## Fase 4: entrega (25 e 26/11)

- **T15 Documentação.** `docs/produto/decisoes/0006-reconstituicao-por-passagem.md` (reancoragem a cada passagem, nome "área de influência", recorte pela cicatriz); atualizar `docs/produto/reconstituicao.md`, `docs/arquitetura.md`, `CHANGELOG.md`, `docs/competicao/cronograma.md` e as linhas de fonte em `docs/dados/fontes.md` (catálogo do Censipam, Open-Meteo arquivo, Sentinel-2).
- **T16 Conferência final.** `npm test`, `npm run build`, demo aberta em janela anônima e em outro aparelho; cada critério de pronto do desenho com a prova colada. A decisão de publicar (quarta ou quinta) é do dono.
