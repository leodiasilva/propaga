# ADR 0004: calibrar e validar o motor com eventos reais

**Data:** 21/11/2026 · **Situação:** proposta, aguarda aprovação do dono

## Contexto

O motor do Propaga usa coeficientes da literatura australiana e canadense, nenhum medido no lavrado. O dono propôs usar o histórico real de fogo em Roraima para medir o acerto e ajustar o modelo, rodando o processamento pesado localmente, com aprendizado de máquina onde couber.

A pesquisa de 21/11 mostrou que os dados para isso existem e estão abertos:

| Dado | Fonte | Volume ou alcance |
|---|---|---|
| Perímetro de cada evento a cada passagem de satélite | Censipam, `mv_indicadores_queimadas` e o arquivo de 2020 a 2023 | Cerca de 119 mil registros na região de Roraima; 6.190 eventos extintos |
| Clima horário de qualquer data passada | Open-Meteo, API de arquivo (reanálise ERA5) | Vento, temperatura, umidade e chuva, por ponto |
| Combustível | MapBiomas 2025 (local) e WorldCover | Grade de 111 m |
| Relevo | TOPODATA (INPE) | 30 m, só no Brasil |
| Imagem de alta resolução | Sentinel-2 no Brazil Data Cube, três satélites, bandas de 10 e 20 m | Cicatriz por diferença de NBR, quando há céu limpo |
| Área queimada diária desde 2012, com o dia de queima de cada pixel | ALARMES (LASA/UFRJ) | Só por formulário de requisição |
| Cicatrizes mensais | Monitor do Fogo (MapBiomas) | Só pelo Google Earth Engine |

## Decisão proposta

### 1. Montar um conjunto de casos reais

Cada caso é um par de passagens de satélite do mesmo evento: o perímetro na hora A, o perímetro na hora B (de 1 a 12 horas depois), o clima horário entre as duas, o combustível e o relevo. Entram só casos em que o evento cresceu. O conjunto fica fora do git; o script que o monta fica no repositório.

### 2. Comparar como o satélite vê

O perímetro do Censipam é um buffer de 400 m em torno de cada foco, e não a área queimada. Por isso a comparação aplica o mesmo buffer à área simulada antes de medir a sobreposição. Sem isso o modelo seria punido por uma diferença que é do método de observação.

Métricas: índice de Sørensen entre o crescimento simulado e o observado, razão entre as áreas e erro de avanço na direção principal.

### 3. Rodar o mesmo motor, sem reescrever

O motor é JavaScript puro e roda no Node. A calibração usa exatamente o código da demo, em paralelo nos núcleos do computador. Não há uma segunda implementação que possa divergir.

### 4. Ajustar poucos parâmetros, com separação entre treino e teste

Parâmetros ajustados: um multiplicador de velocidade por classe de combustível, a cura do capim, a razão comprimento/largura da elipse e o fator que leva o vento de 10 m ao vento que age no fogo. O ajuste usa otimização sem derivada (evolução diferencial ou CMA-ES).

Os casos de 2020 a 2024 treinam; os de 2025 e 2026 só testam. O número que vai para a tela e para o vídeo é o do teste. Os parâmetros calibrados viram um arquivo JSON versionado, lido pelo motor.

### 5. Comparar modelos de umidade com dados, não com opinião

O índice de umidade dos combustíveis finos do sistema canadense (FFMC), o mesmo que o ALARMES adota, tem memória de chuva; a fórmula de McArthur que usamos não tem. Implementamos os dois e a calibração mostra qual acerta mais em Roraima. Os índices de seca do mesmo sistema (DMC e DC) substituem a escolha manual "mata úmida ou seca".

### 6. Imagem de alta resolução para casos de vitrine

Para alguns eventos com céu limpo antes e depois, calcular a cicatriz no Sentinel-2 (diferença de NBR, 20 m) e mostrar a projeção sobre ela. É a prova visual para o vídeo.

## O que fica de fora, e por quê

- **Rede neural que prevê a propagação direto dos dados.** Em 9 dias não dá para treinar, validar e explicar. Um modelo físico calibrado tem poucos parâmetros, cada um com significado, e roda no navegador. Um júri técnico confia mais nisso.
- **Usar o token interno do site do ALARMES.** O mapa deles funciona com um token de sessão; os dados são cedidos por formulário, com termo de uso. Usamos só o que for cedido.
- **Corrigir o resíduo do modelo com outro modelo** (por exemplo, floresta aleatória sobre o erro). Fica como passo seguinte, só se a calibração simples estiver pronta e medida.

## Riscos

- **Observação grosseira.** O foco tem incerteza de 375 m a 1 km e as passagens são poucas por dia. A calibração ajusta bem a velocidade média, mas não detalhes finos.
- **Viés de quem cresce.** Usar só pares em que o evento cresceu ensina o modelo a sempre crescer. Os pares sem crescimento entram no teste, para medir esse erro.
- **Fogo combatido.** Parte dos eventos foi contida por brigada; o modelo não sabe disso e vai superestimar. Não há dado público que marque esses casos.
- **Prazo.** A calibração concorre com publicar a demo, mostrar o impacto e gravar o vídeo. Limite: se até a noite de segunda (23/11) não houver um número de acerto medido, a frente para e o motor segue com os coeficientes da literatura.

## Consequências

- O Propaga passa a ter um acerto medido em centenas de eventos reais de Roraima, e não um único caso escolhido.
- A tela e o vídeo mostram esse número, com o tamanho da amostra e o limite do método.
- Os scripts de calibração entram no repositório; os dados brutos, não.

## O que depende do dono

1. Aprovar esta ADR.
2. Pedir ao ALARMES a área queimada diária de Roraima, pelo [formulário de requisição](https://alarmes.lasa.ufrj.br/requisicao-de-dados/). O pedido é nominal e exige citar a fonte.
3. Opcional: exportar no Earth Engine as cicatrizes mensais do Monitor do Fogo para Roraima.
