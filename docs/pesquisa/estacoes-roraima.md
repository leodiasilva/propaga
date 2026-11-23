# Estações de superfície em Roraima

Pesquisa de 22/11/2026 para (a) medir o erro da previsão de vento e de umidade do Open-Meteo no estado e (b) talvez corrigir a previsão perto do fogo. Todas as chamadas abaixo foram feitas de verdade, sem cadastro, sem criar conta e sem aceitar termos. O teste de CORS foi feito enviando `Origin: https://exemplo.github.io` e lendo o cabeçalho `Access-Control-Allow-Origin` da resposta.

## Resumo

| Fonte | Mede vento e umidade em RR? | Aberta? | Do navegador? | Utilidade |
|---|---|---|---|---|
| **METAR de SBBV** (aviationweather.gov e IEM Mesonet) | sim, vento, direção, temperatura, ponto de orvalho | sim, sem chave | IEM sim; aviationweather não | **alta** (única fonte real de vento observado) |
| INMET (`apitempo.inmet.gov.br`) | só 1 estação (A135 Boa Vista), sem dados hoje | sim | sim | baixa (confirma o relato do autor) |
| CEMADEN | só chuva | sim, por endereço não documentado | não | baixa |
| ANA telemetria | só chuva, nível e vazão | sim | sim | baixa |
| PurpleAir | PM2,5, temperatura e umidade; sem vento | exige chave | sim | não avaliável sem chave; média/baixa |
| REDEMET | vento (METAR), mesma origem que SBBV | exige chave | sim | baixa (redundante) |
| Weather Underground, OpenAQ | sem acesso aberto | chave | n/d | baixa |

## 1. METAR do aeroporto de Boa Vista (SBBV)

**Achado principal.** SBBV (WMO 82022, lat 2,846, lon -60,69, 80 m) é a única estação com vento observado, aberta e com histórico longo. Há dois caminhos de acesso, com perfis opostos.

### 1a. aviationweather.gov (NOAA, tempo quase real)

| Item | Resultado |
|---|---|
| Estações em RR | 1 (SBBV). Na caixa em volta de RR só aparecem SBBV, SYLT (Lethem, Guiana, 3,37 N 59,79 W), SVSE (Santa Elena, Venezuela, 4,56 N 61,14 W) e SYKM (Kamarang, Guiana); as três últimas ficam fora do estado, mas servem de apoio na fronteira |
| Variáveis | direção e velocidade do vento (nós), rajada quando houver, temperatura, ponto de orvalho, QNH, nuvens, visibilidade. A umidade relativa sai de temperatura e ponto de orvalho |
| Frequência | horária (METAR às :00, com algum SPECI) |
| Histórico | só os últimos dias: `hours=360` devolveu 359 linhas (15 dias); `hours=720` devolveu 399; `hours=2160` dá erro 400. Não serve para validação longa |
| Acesso | aberto, sem chave |
| CORS | **não**: a resposta não traz `Access-Control-Allow-Origin` (nem no OPTIONS). Do navegador exige proxy |
| URL de teste | `https://aviationweather.gov/api/data/metar?ids=SBBV&format=json&hours=24` |
| Estações em caixa | `https://aviationweather.gov/api/data/metar?bbox=-1,-65,6,-58&format=json&hours=6` (ordem: lat sul, lon oeste, lat norte, lon leste) |

Exemplo de resposta (22/11/2026, 15h UTC):

```json
{"icaoId":"SBBV","obsTime":1795359600,"temp":35,"dewp":21,"wdir":100,"wspd":13,"rawOb":"METAR SBBV 221500Z 10013KT 9999 SCT030 35/21 Q1012","lat":2.846,"lon":-60.69,"elev":80,"name":"Boa Vista Arpt, RR, BR"}
```

TAF de SBBV também sai (`.../api/data/taf?ids=SBBV&format=raw`), mas é previsão de aeródromo, sem uso aqui.

### 1b. IEM Mesonet (Universidade do Estado de Iowa, arquivo do METAR)

| Item | Resultado |
|---|---|
| Estações em RR | 1 (SBBV; é a única do Brasil nessa rede dentro da caixa de RR) |
| Variáveis | `sknt` (vento em nós), `drct`, `gust`, `tmpc`, `relh` (UR já calculada), `dwpf`, `mslp` etc. |
| Frequência | horária, cerca de 9.000 observações por ano |
| Histórico | **de 01/01/2020 a hoje foram 62.205 linhas** (2.439.060 bytes, uma chamada); 99,6% com vento e UR. Não testei antes de 2020 |
| Acesso | aberto, sem chave |
| CORS | **sim**, `Access-Control-Allow-Origin: *` |
| URL de teste | `https://mesonet.agron.iastate.edu/cgi-bin/request/asos.py?station=SBBV&data=sknt&data=drct&data=relh&data=tmpc&year1=2020&month1=1&day1=1&year2=2026&month2=11&day2=23&tz=Etc/UTC&format=onlycomma&missing=M&report_type=3&report_type=4` |

Exemplo:

```
station,valid,sknt,relh,tmpc
SBBV,2020-01-01 00:00,9.00,58.08,28.00
SBBV,2026-11-22 15:00,13.00,44.27,35.00
```

Limitações: o vento do METAR é medido a 10 m, em pista aberta, e vem em nós inteiros; velocidade 0 a 3 nós é pouco confiável; um único ponto cobre o estado todo, e a savana de Boa Vista é bem diferente de Rorainópolis ou do sul florestado. Para o erro do modelo, vale como amostra da savana, não do estado.

### Primeira medida do erro do Open-Meteo em SBBV

Cálculo feito de passagem para mostrar o valor da fonte, não é validação final. Comparei a série horária da API `historical-forecast-api.open-meteo.com` (01/01/2025 a 20/11/2026, vento em nós, ponto de grade 2,847 N 60,699 W) com o METAR do IEM:

| Janela | Pares | Vento: viés / erro médio absoluto / RMSE | Umidade relativa: viés / MAE / RMSE |
|---|---|---|---|
| ano todo | 16.525 | -1,88 / 2,63 / 3,44 kt (obs. médio 6,8) | +2,5 / 6,2 / 8,4 pontos |
| dez a mar (estação seca, a que importa para o fogo) | 5.053 | **-2,49** / 3,06 / 3,99 kt (obs. médio 9,2) | +1,9 / 5,5 / 7,7 pontos |

Leitura: o Open-Meteo **subestima o vento em SBBV em cerca de 2 a 2,5 nós (cerca de 25%)** na estação seca e acerta a umidade com pouco viés. Atenção: a API `historical-forecast` junta as primeiras horas de cada rodada do modelo, então é o melhor caso; o erro das projeções de 6 e 12 h será maior. Mesmo assim o viés de vento já é relevante para uma taxa de propagação que depende do vento.

## 2. INMET (estações automáticas)

| Item | Resultado |
|---|---|
| Estações em RR | **1** na lista `T` (automáticas): A135 BOA VISTA, em operação desde 25/08/2010, lat 2,817 lon -60,691. A lista nacional tem 667 estações |
| Variáveis | completas (vento, rajada, UR, temperatura, chuva, radiação) |
| Frequência | horária |
| Histórico | `GET /estacao/{ini}/{fim}/A135` devolveu **204 sem conteúdo** para 20 a 22/11/2026 e `/estacao/dados/2026-11-20/2300` também veio vazio: confirma que os dados não chegam |
| Acesso | aberto, sem chave (exigiu um `User-Agent` de navegador; sem ele a primeira chamada voltou vazia) |
| CORS | sim, o servidor repete a origem enviada em `Access-Control-Allow-Origin` |
| URL de teste | `https://apitempo.inmet.gov.br/estacoes/T` e `https://apitempo.inmet.gov.br/estacao/2026-11-20/2026-11-22/A135` |
| Utilidade | **baixa** hoje; reavaliar se a A135 voltar. Os dados históricos do BDMEP e os arquivos anuais do INMET podem ter RR até a data em que parou, mas não testei |

## 3. CEMADEN

| Item | Resultado |
|---|---|
| Estações em RR | **13** pluviômetros automáticos: Amajari (3), Caracaraí (2), Pacaraima (3), Boa Vista (5: Paraviana, Caranã, Olímpico, Pricumã, Calunga) e Uiramutã (1, sem dado desde 19/10/2026). Não há estação agrometeorológica nem hidrológica do CEMADEN listada para RR |
| Variáveis | **só chuva** (acumulados de 1, 3, 6, 12, 24, 48, 72 e 96 h). Nada de vento nem umidade |
| Frequência | cerca de 10 min |
| Histórico | não consegui verificar: o endpoint oficial de histórico exige token |
| Acesso | a API oficial (`sws.cemaden.gov.br/PED/rest/...`) devolve `{"Alerta": "O parâmetro token não pode ser vazio!"}`; o token exige cadastro. O endereço que alimenta o mapa interativo responde sem token |
| CORS | **não** (sem `Access-Control-Allow-Origin` no endereço aberto; a API oficial só libera `https://ped.cemaden.gov.br`) |
| URL de teste | `https://resources.cemaden.gov.br/graficos/interativo/getJson2.php?uf=RR` (endereço não documentado, pode mudar sem aviso) |

Exemplo:

```json
{"idestacao":9743,"uf":"RR","cidade":"BOA VISTA","nomeestacao":"Calunga","ultimovalor":0,"datahoraUltimovalor":"22/11/26 15:30","acc1hr":"-","acc24hr":"-","tipoestacao":1,"status":0}
```

O JSON não traz latitude e longitude (precisaria do cadastro de estações, que exige token). Utilidade: **baixa**. Chuva só ajuda a dizer se choveu nas últimas horas perto do fogo, e para isso o Open-Meteo e o INMET/ANA já servem.

## 4. ANA, telemetria hidrológica

| Item | Resultado |
|---|---|
| Estações em RR | **23** ativas na lista de telemetria (5.477 no Brasil): 17 da rede RHN (Boa Vista, Fazenda Recreio, Mocidade, Passarão, Cajupiranga, Marac, Uaicás, Normândia, Surumu, Uiramutã, Mucajaí, Caracaraí, Anauá, Rorainópolis...) e 6 de PCH do setor elétrico (Alto Jatapu, Caroebe) |
| Variáveis | chuva, nível e vazão. **Sem vento nem umidade** |
| Frequência | 15 min |
| Histórico | a chamada devolve os dias pedidos; testei 20 a 22/11 em 14620000 (235 linhas). Histórico longo não testado |
| Acesso | **aberto, sem chave** pelo serviço antigo `telemetriaws1.ana.gov.br`. O serviço novo (`ana.gov.br/hidrowebservice`) responde 401 |
| CORS | sim, `Access-Control-Allow-Origin: *` |
| URL de teste | lista: `https://telemetriaws1.ana.gov.br/ServiceANA.asmx/ListaEstacoesTelemetricas?statusEstacoes=0&origem=`; dados: `https://telemetriaws1.ana.gov.br/ServiceANA.asmx/DadosHidrometeorologicos?codEstacao=14620000&dataInicio=2026-11-20&dataFim=2026-11-22` |

Resposta em XML (o parser precisa de `DOMParser`). Exemplo de linha: `CodEstacao 14620000, DataHora 2026-11-22 11:30:00, Vazao 340.80, Nivel 13.00, Chuva 0.00`. Utilidade: **baixa** para vento e umidade; **média** só se o Propaga um dia usar a chuva observada para a umidade do combustível (hoje isso vem da seca do INPE).

## 5. PurpleAir

| Item | Resultado |
|---|---|
| Sensores em RR | **não consegui contar**: toda consulta sem chave devolve `ApiKeyMissingError` (`https://api.purpleair.com/v1/sensors?...` e `https://map.purpleair.com/v1/sensors?...`) |
| Variáveis | PM1, PM2,5, PM10, temperatura, umidade relativa, pressão. Sem vento |
| Frequência | 2 min (o sensor); a API entrega médias de 10 min a 1 dia |
| Histórico | pela API com chave, e cada ponto de histórico consome pontos da conta |
| Acesso | **exige chave de leitura**, emitida de graça no site da PurpleAir (`develop.purpleair.com`) depois de cadastro; novos usuários recebem uma cota inicial de pontos. O mapa em `map.purpleair.com` é só interface web, sem JSON público |
| CORS | sim, `Access-Control-Allow-Origin: *`, inclusive no erro. Mas colocar a chave no navegador a expõe em repositório público e em GitHub Pages |
| URL de teste | `https://api.purpleair.com/v1/sensors?fields=name,latitude,longitude,pm2.5_10minute,temperature,humidity&nwlat=6&nwlng=-65&selat=-1&selng=-58` (com cabeçalho `X-API-Key`) |

Como o autor pode pedir: criar conta em `develop.purpleair.com`, gerar uma chave de leitura (READ) e passar o valor por canal seguro. Não criei conta.

**A fumaça serve de indício de fogo?** Sim, mas como indício fraco e atrasado: o PM2,5 sobe depois que a fumaça chega, depende do vento e confunde fumaça de fogo distante com fogo vizinho; em Roraima a densidade de sensores é provavelmente baixa (não verificável sem chave) e concentrada em Boa Vista, onde pouco se queima. O Painel do Fogo e o INPE já dão o foco. Temperatura e umidade de sensor amador ficam enviesadas pela caixa ao sol. **Utilidade: baixa para o MVP**, fora do prazo de 30/11, e a chave inviabiliza chamada direta do navegador num repositório público (precisaria de proxy, ou de coletar os dados e publicar como arquivo, que é código de infraestrutura a mais).

## 6. Outras fontes

| Fonte | Resultado | Utilidade |
|---|---|---|
| REDEMET (`api-redemet.decea.mil.br`) | 401 `No API key found in request`; chave gratuita com cadastro; CORS `*`. Mesma origem do METAR de SBBV, mais TAF e radar | baixa (redundante com 1) |
| Weather Underground (`api.weather.com/v2/pws`) | 401 `Missing_API_Key`; chave só para donos de estação; sem lista pública de estações em RR | baixa |
| OpenAQ v3 | 401, exige chave; só PM, sem vento | baixa |
| Open-Meteo `historical-forecast-api` | aberto, CORS `*`; **é o par para comparar com o METAR** (usado na medida acima) | alta, como base da validação |
| SINDA/INPE (PCDs) | o servidor não respondeu nos testes; não há PCD com vento confirmada em RR | não avaliada |
| FEMARH, Defesa Civil RR, Embrapa Roraima | não achei API nem download aberto de estações; ver `fontes-locais-roraima.md` | sem dado |
| Estações na fronteira (SYLT, SVSE, SYKM) | METAR aberto na aviationweather, sem CORS; ficam fora do estado, mas Lethem está a 3,4 N 59,8 W, na savana leste | média, como apoio |

## Recomendação

1. **Validação (a): implementar primeiro, em script de análise, com o METAR de SBBV pelo IEM.** Uma chamada traz 2020 a hoje (62 mil linhas, vento e UR, CORS aberto). Faça o script comparar com a série do `historical-forecast-api` e publique o viés e o erro por mês, por hora do dia e por faixa de vento na tela de validação. O resultado já está indicado acima: vento subestimado em cerca de 2,5 nós na estação seca. Isso também alimenta a incerteza que a interface deve mostrar (regra do projeto).
2. **Correção (b), só se sobrar tempo e só como segunda etapa:** aplicar à previsão um fator de viés de vento por hora do dia, calculado nesse histórico e gravado como constante no repositório (sem chamada em tempo de execução). A correção por observação ao vivo perto do fogo não vale: há uma só estação, ela fica a centenas de km de quase todo incêndio do estado, e o METAR da aviationweather não tem CORS. Se for usar ao vivo, serve apenas como indicador de que o modelo está fraco no dia, e o IEM atende com CORS (observações do dia seguinte aparecem com atraso pequeno; não medi o atraso).
3. **Deixar fora:** CEMADEN, ANA, PurpleAir, REDEMET e Weather Underground, por não medirem vento, por exigirem chave ou por serem redundantes. Reavaliar o INMET A135 se voltar a transmitir.
4. O autor pode, se quiser, pedir uma chave gratuita na PurpleAir para contar sensores em RR, mas não recomendo gastar o prazo nisso.

## Linhas prontas para `docs/dados/fontes.md`

```
| Vento, temperatura e umidade observados em Boa Vista (validação da previsão; histórico de 2020 até hoje) | METAR de SBBV pelo IEM Mesonet (Iowa State University): `mesonet.agron.iastate.edu/cgi-bin/request/asos.py?station=SBBV` | público, sem chave, com acesso liberado para navegador (CORS); citar "Iowa Environmental Mesonet" e a origem NOAA/DECEA; confirmar a licença de reuso | avaliado em 22/11: viés do vento do Open-Meteo de cerca de -2,5 nós na estação seca ([pesquisa](../pesquisa/estacoes-roraima.md)) |
| Vento e temperatura observados do dia (SBBV e fronteira: SYLT, SVSE, SYKM) | NOAA Aviation Weather Center: `aviationweather.gov/api/data/metar` | público, sem chave, sem CORS e com só 15 dias de histórico; citar a fonte | avaliado em 22/11: só com proxy; não usado ([pesquisa](../pesquisa/estacoes-roraima.md)) |
| Chuva observada em RR (23 estações) | ANA, telemetria: `telemetriaws1.ana.gov.br/ServiceANA.asmx` | público, sem chave, CORS aberto; citar a fonte; serviço antigo, a ANA migra para o HidroWeb com chave | avaliado em 22/11: não mede vento nem umidade, fora do MVP ([pesquisa](../pesquisa/estacoes-roraima.md)) |
| Chuva observada em RR (13 pluviômetros) | CEMADEN: `resources.cemaden.gov.br/graficos/interativo/getJson2.php?uf=RR` | endereço não documentado e sem CORS; a API oficial exige token | avaliado em 22/11: descartado ([pesquisa](../pesquisa/estacoes-roraima.md)) |
| Sensores de fumaça e umidade (PM2,5) | PurpleAir, API v1 | exige chave de leitura gratuita com cadastro do autor | não usado: sem chave não foi possível contar os sensores em RR |
```
