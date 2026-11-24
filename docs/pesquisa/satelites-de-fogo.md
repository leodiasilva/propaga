# Satélites de fogo ativo para validar e melhorar o Propaga

Pesquisa e teste de 22/11/2026. Pergunta: quais satélites e produtos públicos de fogo ativo ajudam a validar a projeção de 6 e 12 h e a acurácia do motor em Roraima? Só valem fontes abertas e sem conta (o FIRMS exige chave e ficou de fora).

## 1. Comparação

Resolução no nadir. Horas em UTC; Roraima fica em UTC-4, e a hora solar local é cerca de 4 h antes do UTC.

| Satélite e sensor | Resolução | Passagens em Roraima | Latência | Acesso sem conta | O que acrescenta |
|---|---|---|---|---|---|
| **GOES-19 (GOES-East), ABI, produto FDC** | 2 km (mais perto de 2,2 km em RR) | Imagem do disco inteiro a cada 10 min, dia e noite | Cerca de 1 min depois do fim da varredura (nome do arquivo: fim às 15h09, criado às 15h10) | Sim: bucket público `noaa-goes19` na AWS, HTTP anônimo | **Se o fogo continuou ativo entre duas passagens polares.** É o que falta para validar 6 e 12 h (seção 3). Não serve para o perímetro: o pixel tem 4 km² e só vê fogo grande |
| GOES-16, ABI, FDC | 2 km | A cada 10 min, até 07/04/2025 como GOES-East | Igual | Sim: bucket `noaa-goes16` | O mesmo, para os casos de 2023 a abril de 2025 |
| **NOAA-20 e NOAA-21, VIIRS** | 375 m (canal I4) | Cada um passa cerca de 2 vezes por dia, perto de 17h–18h e 5h–6h UTC | De 2 a 6 h no Painel do Fogo; cerca de 3 h no CSV do INPE | Sim: CSV diário do INPE (já usado) | Focos 7 vezes mais finos que o MODIS. São a base dos eventos do Censipam |
| Suomi-NPP, VIIRS | 375 m | Mesma órbita do NOAA-20, cerca de 50 min de diferença | Igual | Sim: CSV do INPE (`NPP-375`) | Terceira passagem VIIRS. Teve anomalias de GPS em 2024 e produção suspensa em 11/2024 (avisos do INPE) |
| MODIS Aqua | 1 km | 2 vezes por dia; em deriva, a passagem da tarde já vai para perto de 15h30 local | Cerca de 3 h | Sim: CSV do INPE (`AQUA_M-T`, `AQUA_M-M`) | **Satélite de referência do INPE.** Mantém a série desde 2002; perto do fim da missão |
| MODIS Terra | 1 km | 2 vezes por dia, em deriva | Igual | Sim: CSV do INPE | Pouco, além do VIIRS |
| METOP-B e C, AVHRR | 1,1 km | 2 vezes por dia (manhã e noite) | Igual | Sim: CSV do INPE | Horários diferentes dos do VIIRS; resolução grosseira |
| Sentinel-3A e 3B, SLSTR (FRP) | 1 km (MWIR); 500 m no SWIR, só de dia | Cerca de 1 vez por dia cada, perto de 10h local, e 1 à noite | NRT em até 3 h | **Não:** EUMETSAT Data Store, com conta gratuita | FRP de outro sensor. Não justifica criar conta |
| Meteosat (MSG-3, SEVIRI) e MTG-I1 (FCI) | 3 a 4,8 km | A cada 10–15 min | Minutos | Conta EUMETSAT | **Não cobre bem Roraima:** a 0° de longitude, vê RR a mais de 65° de ângulo de visada. O INPE usou o MSG-03 até 2025 |
| Landsat 8 e 9, OLI e TIRS | 30 m (térmico 100 m) | A cada 8 dias com os dois, perto de 10h local | 1 a 2 dias | Sim: STAC do Microsoft Planetary Computer (token anônimo) | **Cicatriz fina** para conferir a extensão final; não dá o avanço em horas |
| Sentinel-2A, 2B e 2C, MSI | 10 a 20 m | A cada 3 a 5 dias | Horas a 1 dia | Sim: STAC Earth Search e bucket público na AWS | Melhor cicatriz aberta; base do Monitor do Fogo do MapBiomas. Nuvem frequente em RR |
| FireSat (Earth Fire Alliance) | cerca de 50 m (meta) | 3 satélites desde 07/2026; meta de cerca de 50 até 2030 | Minutos (meta) | **Ainda não:** dado só para os primeiros parceiros no fim de 2026; acesso público previsto para 2027 | Próximo passo, quando abrir |
| OroraTech (FOREST) | cerca de 200 m | Várias vezes por dia | Minutos | **Não:** comercial | Nada para este projeto |

## 2. O NOAA-20 e o satélite de referência do INPE

**O que está confirmado:**

- **A referência hoje continua sendo o Aqua (MODIS, passagem da tarde, `AQUA_M-T`).** A FAQ do Programa Queimadas diz que o Aqua é a referência desde 2002 e que, quando ele deixar de operar, a referência passará a ser o "NPP-SUOMI". Uma reportagem de 16/11/2026 ainda usa os números do "satélite de referência (Aqua Tarde)". Os avisos do INPE de julho e agosto de 2026 registram dias em que o Aqua não imageou parte da América do Sul e o Brasil ficou sem dado de referência.
- **O fim do Aqua está perto.** A NASA chegou a prever o desligamento dos instrumentos para agosto de 2026; a página da missão hoje fala no início do outono de 2027 (setembro a novembro).
- **O NOAA-20 é o candidato mais forte, mas o INPE ainda não anunciou.** A FAQ fala no Suomi-NPP, e não no NOAA-20. Só que o Suomi-NPP é o mais velho dos três VIIRS (lançado em 2011) e teve anomalias de GPS em maio, julho e novembro de 2024; em 11/2024 o INPE suspendeu a produção dos focos dele. O NOAA-20 tem o mesmo sensor, na mesma órbita, desde 2017, e o INPE já o processa. Isso é coerente com o que o pesquisador disse ao autor, mas não achamos texto público do INPE com a troca para o NOAA-20. Fica como "provável, não confirmado".

**O CSV diário que a demo usa** (`focos_diario_br_AAAAMMDD.csv`) traz todos os satélites, cada foco com o nome no campo `satelite`: `NOAA-20`, `NOAA-21`, `NPP-375`, `AQUA_M-T`, `TERRA_M-M`, `METOP-B`, `METOP-C` e `GOES-19`, entre outros. O exemplo real nos testes (`src/focos.test.js`) já tem `GOES-19`, `METOP-B` e `NOAA-21`. O servidor do INPE estava fora do ar nesta pesquisa (conexão recusada às 11h40 de 22/11), então a contagem de um dia por satélite fica para conferir.

| No CSV | Sensor | Pixel | Hora em RR (UTC) | FRP |
|---|---|---|---|---|
| `NOAA-20`, `NOAA-21`, `NPP-375` | VIIRS | 375 m | perto de 5h–6h e 17h–18h | sim, em MW, por pixel de 375 m |
| `AQUA_M-T`, `AQUA_M-M`, `TERRA_M-T`, `TERRA_M-M` | MODIS | 1 km | Aqua: tarde e madrugada, em deriva; Terra: manhã e noite | sim, por pixel de 1 km |
| `GOES-19` (antes `GOES-16`) | ABI | 2 km | a cada 10 min | sim, por pixel de 2 km |
| `METOP-B`, `METOP-C` | AVHRR | 1,1 km | manhã e noite | não costuma vir |

O FRP de pixels de tamanhos diferentes não é comparável direto: o mesmo fogo dá FRP parecido no total, mas o VIIRS o divide em mais pixels.

**O que mudou na demo:** cada foco leva o sensor e a resolução (`sensorDoSatelite` em `src/focos.js`). O mapa desenha os focos VIIRS de 375 m por cima dos outros; a janela do foco mostra, por exemplo, "NOAA-21 (VIIRS, 375 m)"; e o resumo da camada diz quantos focos vieram do VIIRS. Não filtramos os outros satélites: o GOES e o MODIS mostram focos que o VIIRS não viu, por hora ou por nuvem.

## 3. Validação de 6 e 12 h com o GOES

Rodada em 22/11/2026. A pergunta: nos pares de passagens do Censipam de 6 a 12 h, o fogo continuou ativo até a segunda passagem? Se continuou, o par mede velocidade e serve para validar a projeção longa.

### Método

1. **Dias.** Em cada mês com casos longos, os 2 dias com mais casos de 6 a 12 h: 70 dias, de 09/2023 a 11/2026, com 2.348 casos (`scripts/goes/baixar_fdc.py`).
2. **Imagens.** A primeira imagem FDCF de cada hora, de 1 h antes do início a 1 h depois do fim de cada caso: 1.737 horas, 1.732 com imagem. GOES-16 até 06/04/2025, GOES-19 depois. Cada arquivo do disco inteiro (1,7 a 3 MB) é lido na memória e recortado para Roraima; foram lidos cerca de 3,4 GB e guardados 37 MB, em `dados/brutos/goes/` (fora do git).
3. **Série por caso** (`scripts/goes/series_goes.py`). São os pixels do GOES com o centro a até 3 km do perímetro final do evento. Em cada hora, conta os pixels com fogo (máscara 10 a 14 e 30 a 34, sem os de baixa probabilidade), a potência e a nuvem.
4. **Grupos** (`scripts/calibracao/goes_atividade.mjs`, com teste):
   - *ativo até o fim:* fogo em alguma imagem das 2 h antes da segunda passagem;
   - *apagou ou parou:* o GOES viu fogo, mas não no fim, com céu limpo;
   - *fim encoberto:* sem fogo no fim e mais de metade dos pixels com nuvem;
   - *GOES não viu:* nenhuma detecção.
5. **Acerto** (`scripts/calibracao/validar_longos.mjs`): o motor do commit e38f4e1, com os ajustes de `src/motor/calibracao.json` sem mudança (variante B, mata a 15%, a mesma configuração dos 62% da tela). Mede o provável e o pior caso (os seis cenários). Nos casos que pararam, roda também uma segunda simulação, só pelo tempo em que o GOES ainda via fogo: do início até meia hora depois da última detecção, no mínimo 1 h.

### Resultados

Contagem: 350 ativos até o fim, 625 pararam antes, 25 com o fim encoberto e 1.348 que o GOES não viu. Em 57% dos casos o fogo foi pequeno demais para o pixel de 2 km. Nos que o GOES viu, a potência máxima mediana foi de 81 MW.

Casos em que o evento cresceu. Razão = avanço simulado ÷ avanço observado. Para comparar, os pares de até 3 h do teste dão 62% dentro do dobro e razão de 1,21.

**Sobre a amostra, e por que os números diferem dos da tela:** esta validação usa 70 dias sorteados, dois por mês, de 09/2023 a 11/2026, com casos de treino e de teste. São 2.348 pares longos, 1.679 com crescimento. A tela, o README e `src/motor/calibracao.json` usam outra base: todos os pares de 6 a 12 h do período de teste (de 07/2025 em diante), 1.870 com crescimento, medidos por `scripts/calibracao/decaimento.mjs`. Com o motor desta seção, sem o enfraquecimento, aquela base dá 7,5% dentro do dobro e razão de 6,65; esta dá 6% e 6,8. Os números são próximos, mas as amostras são diferentes. Desde 22/11, o motor tem o enfraquecimento de meia-vida de 4 h, e a base de teste passou a 27,3% e 2,87 (`docs/pesquisa/calibracao.md`).

| Grupo | Casos | Dentro do dobro | Razão mediana | Velocidade observada | Pior caso cobre |
|---|---|---|---|---|---|
| Todos os longos | 1.679 | 6% | 6,8 | 0,77 m/min | 99% |
| Ativo até o fim | 265 | 12% | 4,9 | 0,97 m/min | 98% |
| Ativo em pelo menos metade das horas | 101 | 15% | 6,1 | 0,85 m/min | 100% |
| Apagou ou parou, intervalo inteiro | 480 | 5% | 6,3 | 0,81 m/min | 98% |
| **Apagou ou parou, só o tempo ativo** | 480 | **42%** | **1,9** | 2,6 m/min | 92% |
| GOES não viu | 920 | 5% | 7,5 | 0,69 m/min | 99% |
| **Validação longa:** ativos com o intervalo inteiro e parados com o tempo ativo | 745 | **31%** | **2,7** | 1,8 m/min | 94% |

Por classe:

| Classe | Ativo até o fim: dobro / razão | Parados, só o tempo ativo: dobro / razão / velocidade |
|---|---|---|
| Lavrado | 15% / 4,2 | 45% / 1,45 / 4,3 m/min |
| Pasto | 10% / 5,3 | 41% / 2,2 / 2,5 m/min |
| Floresta | 12% / 5,7 | 43% / 2,0 / 2,5 m/min |

Treino e teste dão o mesmo resultado: o grupo "ativo até o fim" fica com 12% dentro do dobro antes de 07/2025 e 15% depois. No grupo de 9 a 12 h, ele chega a 16%, com razão de 3,7. O erro de direção continua quase aleatório, de 90° a 100°.

### O que isso ensinou

1. **A hipótese não se confirmou como estava.** Filtrar os pares em que o GOES vê fogo até o fim não faz o par longo voltar a medir velocidade: o avanço observado continua perto de 1 m/min, e o motor anda cerca de 5 vezes isso. O GOES ativo no fim diz que *há fogo* no evento, não que a frente *andou* o intervalo inteiro. Em mediana, ele vê fogo em só 27% das horas desses casos.
2. **O que devolve a velocidade é o tempo de fogo ativo.** Quando o motor só simula até a última detecção do GOES (3,5 h em mediana, contra 11 h de intervalo), o acerto vai de 5% para 42% dentro do dobro. No lavrado, a velocidade observada volta a 4,3 m/min, perto dos 7,6 dos pares curtos, com razão de 1,45. Quase todos os pares longos atravessam a noite: metade vai da passagem da madrugada à da tarde (1.103 casos começam entre 0h e 6h local), e a outra metade, da tarde à madrugada (1.244 começam entre 12h e 18h). O fogo fica parado ou apagado boa parte desse tempo; o motor o deixa andar devagar, mas sem parar.
3. **A projeção de 12 h do provável tende a exagerar o fogo típico.** Nos pares longos, o provável fica em 6,8 vezes o avanço observado, e o pior caso cobre 99%. Isso não é acerto: a cobertura alta vem do exagero. Para o fogo que continua ativo, a validação longa dá 31% dentro do dobro e razão de 2,7.
4. **Limites:**
   - a amostra é de 70 dias;
   - o GOES não vê 57% dos fogos;
   - o tempo ativo usa uma informação que só existe depois do fato; é diagnóstico, não previsão;
   - o perímetro do Censipam é a área de influência dos focos VIIRS, e não a área queimada.

### Para a tela e próximos passos

- **Número sugerido para a nota de 6 e 12 h:** "Nas projeções longas, testadas em 1.679 avanços de 6 a 12 h, o avanço provável ficou em mediana 6,8 vezes acima do observado, porque o fogo real costuma parar à noite. Simulando só as horas em que o satélite GOES via fogo ativo, 42% ficaram entre a metade e o dobro." O texto não entrou na tela, porque o número da tela mora em `src/motor/calibracao.json`, que este trabalho não podia editar.
- **Próximo passo de modelo, que fica para outra ADR:** um ciclo diário de atividade do fogo, calibrado com o GOES (que hora do dia o fogo de Roraima acende e para), em vez de só a umidade da noite. Os dados já estão em `dados/trabalho/goes_casos.json`.
- **Ampliar a amostra:** `--dias-por-mes 4` dobra os casos, com mais 3 GB lidos.

## Fontes

- NOAA NESDIS, [GOES-19 now operational as GOES East](https://www.nesdis.noaa.gov/news/noaas-goes-19-now-operational-goes-east-providing-critical-new-data-forecasters), e o [aviso do OSPO de 07/04/2025](https://www.ospo.noaa.gov/data/messages/2025/04/MSG_20250407_1510.html).
- NOAA Open Data na AWS: [registry.opendata.aws/noaa-goes](https://registry.opendata.aws/noaa-goes/); buckets [noaa-goes19](https://noaa-goes19.s3.amazonaws.com/?list-type=2&prefix=ABI-L2-FDCF/&delimiter=/) e [noaa-goes16](https://noaa-goes16.s3.amazonaws.com/?list-type=2&prefix=ABI-L2-FDCF/&delimiter=/).
- GOES-R, [Product Definition and User's Guide (PUG), vol. 3 e 5](https://www.goes-r.gov/resources/docs.html): projeção da grade fixa e máscara do FDC.
- INPE, [FAQ do Programa Queimadas](https://data.inpe.br/queimadas/portal/faq/): satélite de referência, tabela de satélites e resoluções.
- INPE, [avisos do Programa Queimadas](https://terrabrasilis.dpi.inpe.br/queimadas/portal/pages/secao_informacoes/avisos/index.html): falhas do Aqua em 2026 e do Suomi-NPP em 2024.
- O Liberal, [focos no Pará em 2026](https://www.oliberal.com/para/focos-de-incendio-no-para-aumentam-142-em-2026-aponta-inpe-1.1194643), 16/11/2026: "satélite de referência (Aqua Tarde)".
- NASA, [missão Aqua](https://aqua.nasa.gov/) e [situação de maio de 2025](https://aqua.gsfc.nasa.gov/sites/default/files/AquaStatus_May2025.pdf).
- EUMETSAT, [Sentinel-3 NRT FRP](https://www.eumetsat.int/S3-NRT-FRP).
- Mongabay, [novos satélites de fogo e a Amazônia](https://news.mongabay.com/2026/07/new-fire-satellites-offer-hope-for-amazon-and-other-biomes-but-local-barriers-remain/), 07/2026 (FireSat).
- Earth Search (Element 84), [STAC do Sentinel-2 e Landsat](https://earth-search.aws.element84.com/v1); Microsoft [Planetary Computer](https://planetarycomputer.microsoft.com/).
- Censipam, [FAQ do Painel do Fogo](https://panorama.sipam.gov.br/painel-do-fogo/perguntas_frequentes.html), perguntas 13, 17, 18 e 20.


## Ideia para depois do concurso: alertas próprios de fogo novo

Discutida com o autor em 22/11. O Censipam publica alertas de possível novo evento a partir do GOES, com a chance de virar evento em 12 h. O Propaga poderia fazer o mesmo com o leitor do FDC (`scripts/goes/`) e um modelo de "chance de virar incêndio" treinado com:
- as detecções do GOES;
- se elas viraram evento do Censipam;
- os dias sem chuva e o Risco de Fogo do INPE, a vegetação e o FRP;
- a distância de trilhas e carreadores, onde o fogo nasce (`docs/pesquisa/barreiras.md`).

Não entra antes da competição, por três motivos:
- precisa de um processo agendado fora do navegador, o que pede ADR por causa da ADR 0002;
- o Censipam já entrega a camada pública e validada;
- o diferencial do Propaga é o que vem depois do alerta.

Até lá, o acompanhamento ao vivo projeta os alertas do Censipam e mede a antecipação a partir deles.
