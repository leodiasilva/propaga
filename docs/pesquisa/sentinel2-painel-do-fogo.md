# Sentinel-2 no Painel do Fogo: o que as camadas são e onde ajudam o Propaga

Investigação de 22/11/2026. Pergunta do autor: as camadas "Sentinel 2 - Fogo Ativo" e "Sentinel 2 - Composição cor-verdadeira" do Painel do Fogo do Censipam ajudam o Propaga? O teste foi feito no GeoServer do Censipam, sem chave, com 121 eventos reais de Roraima. O script da medição é `scripts/censipam/sentinel2_painel.py`, com as capturas de conferência em `dados/trabalho/sentinel2_painel/`; as imagens georreferenciadas são guardadas por `scripts/censipam/capturar_sentinel2.py` em `dados/brutos/sentinel2_painel/` (as duas pastas ficam fora do git).

## Resposta curta

1. **As camadas são uma fotografia recente, não um arquivo.** Cada uma é um mosaico só com a imagem mais nova de cada órbita do Sentinel-2. Não dá para pedir data passada: o parâmetro `TIME` é ignorado. Para o evento 6484309 (16 a 22/02/2026) a camada devolve a imagem de 20/11/2026.
2. **Em fogo recente de lavrado, a imagem é melhor do que tudo o que o Propaga tem hoje.** A 20 m, a camada "Fogo Ativo" mostra a área queimada em marrom escuro e a frente acesa como uma linha laranja. No evento 7223179, dez horas depois da primeira detecção, a imagem mostra cerca de 240 ha queimados dentro de um perímetro do Censipam de 444 ha.
3. **Serve como imagem para quem decide e como conferência; não serve como fonte de dado.** Chega com atraso de pelo menos 8 horas, uma vez a cada 1 a 5 dias, sempre perto de 10h30 em Boa Vista, com nuvem, e é uma imagem de 8 bits já realçada, sem as bandas para calcular índice.
4. **A reconstituição continua precisando da triagem própria** (cena do Sentinel-2 de antes e de depois) para os eventos passados da vitrine. A camada do Censipam ajuda nos eventos de novembro de 2026, e por isso as imagens de 17 a 21/11 foram guardadas em disco em 22/11 (ver "Capturas guardadas").

## O que as camadas são

O painel pede as duas ao próprio GeoServer do Censipam, por WMS, sem chave. Não há serviço de terceiro (Sentinel Hub, Copernicus ou Planetary Computer) na frente: o Censipam baixa as cenas, monta o mosaico e publica.

| | Fogo ativo | Cor verdadeira |
|---|---|---|
| Nome no painel | Sentinel 2 - Fogo Ativo | Sentinel 2 - Composição cor-verdadeira |
| Camada | `painel_do_fogo:sentinel_swir` | `painel_do_fogo:sentinel_tci` |
| Endereço | `https://panorama.sipam.gov.br/geoserver/painel_do_fogo/wms` (o painel usa `/geoserver/wms`) | o mesmo |
| Tipo | Imagem, por WMS e WCS. Mosaico de arquivos (`ImageMosaic`), 3 bandas de 8 bits já realçadas. Não está no WMTS: cada pedido é desenhado na hora | o mesmo |
| Composição | R = B11, G = B8A, B = B4 (FAQ do painel): falsa cor com infravermelho de ondas curtas. **É imagem, não detecção vetorial** | R, G e B naturais |
| Para que o Censipam indica | Cicatriz e fogo ativo (frente de fogo) | Tipo de vegetação e pluma de fumaça |
| Resolução | 20 m (0,000181°) | 10 m (0,00009°) |
| Cobertura | Brasil inteiro e a faixa de fronteira (até 7,2° N) | a mesma |
| Projeção | Aceita `EPSG:3857` (ladrilhos de mapa na web) e `EPSG:4326` | o mesmo |
| Tempo | **Só a imagem mais recente.** Sem dimensão de tempo; `TIME` é ignorado (resposta idêntica byte a byte); os arquivos do mosaico não têm data no nome | o mesmo |
| Data de cada pedaço | Camada vetorial `painel_do_fogo:sentinel2_footprint` ("grade de datas"), por WFS: polígonos por órbita relativa, cada um com `dt_passagem` em GMT-3 (43 polígonos em 22/11). `sentinel2_footprint_ontem` traz só as passagens do último dia processado | a mesma |
| Atualização | Diária, segundo o FAQ (pergunta 30); o painel recarrega a camada a cada 3 h | o mesmo |
| Atraso medido | Em 22/11 às 21h57 UTC, a passagem mais nova no serviço era a de 21/11. A da órbita 10, esperada para 22/11 por volta de 14h17 UTC, não tinha entrado depois de 7 h 40 min. O nome da camada "ontem" indica processamento no dia seguinte | o mesmo |
| Revisita | 5 dias por órbita (FAQ); com as órbitas vizinhas, de 1 a 5 dias conforme o lugar. Passagem em Roraima entre 13h57 e 14h47 UTC (9h57 a 10h47 em Boa Vista) | a mesma |
| Nuvem e falhas | Sem máscara: a nuvem aparece na imagem (branca na cor verdadeira, branco-azulada no SWIR) e a sombra dela fica escura. Na costura entre órbitas pode haver uma faixa estreita sem imagem | o mesmo |
| Chave, token, referer | Não exige. Respondeu igual sem `Origin` e sem `Referer` | o mesmo |
| CORS | `Access-Control-Allow-Origin: *` em `GetMap` e no WFS da grade, testado com `Origin` de outro endereço | o mesmo |
| Velocidade | Um ladrilho JPEG de 256 px em 0,5 s; 16 em paralelo em 1,2 s | parecida |
| Licença | O serviço declara `Fees: NONE` e `AccessConstraints: NONE`. O FAQ orienta o uso do WMS em SIG e não traz termo de uso. O dado de origem é Copernicus Sentinel, livre com atribuição ("Contains modified Copernicus Sentinel data 2026") | a mesma |

Detalhes que custaram tempo:

- **Data da imagem em um ponto.** `cql_filter=INTERSECTS(geom,POINT(lat lon))` no WFS 2.0.0 (latitude primeiro); no WFS 1.0.0 a ordem é `lon lat`. O filtro `bbox` devolve órbitas a mais, porque compara só o retângulo de cada polígono.
- **WCS não ajuda.** A cobertura publicada é a mesma composição de 8 bits. Não há reflectância para calcular NBR.
- **Outras camadas de imagem do painel** (programa Brasil MAIS) dependem de login e de uma chave que aparece na configuração do painel. Não foram usadas nem registradas aqui.

## Teste em eventos reais (22/11/2026)

### Onze eventos, um a um

Capturas em `dados/trabalho/sentinel2_painel/<id>_painel.png` (SWIR à esquerda, cor verdadeira à direita, perímetro do Censipam em ciano). A imagem é a de 20/11/2026 às 14h27 UTC (10h27 em Boa Vista), órbita 53, ou 14h37, órbita 96.

| Evento | Fogo (UTC) | Imagem em relação ao fogo | Nuvem no perímetro | O que se vê |
|---|---|---|---|---|
| 6484309 (2.042 ha) | 16 a 22/02 | 271 dias depois do fim | 25% | Nada do fogo de fevereiro: capim rebrotado e nuvem |
| 7223179 (924 ha), lavrado | 20/11 04h38 a 21/11 17h | 10 h depois do início | 0% | **Cicatriz nítida e frente acesa contínua** no lado norte. Cerca de 240 ha queimados nos 444 ha do perímetro daquela hora (54%) |
| 7219051 (365 ha), lavrado | 19/11 04h55 a 16h56 | 22 h depois do fim | 0% | **Cicatriz nítida.** Um braço queimado sai do perímetro para o sul, e o lóbulo oeste do perímetro não queimou |
| 7220994 (1.289 ha), lavrado | 19/11 16h56 a 22/11 | 22 h depois do início | 15% | Cicatriz e frente visíveis entre as nuvens; a sombra de nuvem confunde |
| 7225966 (592 ha), lavrado | 21/11 05h15 a 22/11 | 15 h **antes** do início | 12% | Uma frente acesa de um fogo vizinho aparece na borda oeste, junto da área que o painel só marcaria no dia seguinte |
| 7219065 (944 ha), lavrado | 19/11 a 21/11 | 1,4 dia depois do início | 0% | Cicatriz visível, com trechos de frente acesa na borda e um pedaço queimado fora do perímetro. O entorno tem cicatrizes mais antigas da mesma cor. Há uma faixa sem imagem na costura entre duas órbitas |
| 7216909 (825 ha) | 18/11 a 21/11 | 1,9 dia depois do início | 0% | Pela medida, pontos de frente acesa e cicatriz sem contraste (captura não conferida a olho) |
| 7211817 (537 ha), mata | 17/11 a 22/11 | 3,4 dias depois do início | 18% | Várias manchas acesas dentro da mata, parte sob nuvem; sem cicatriz |
| 7186671 (2.048 ha), mata | 09/11 a 21/11 | 11 dias depois do início | 15% | Dois focos acesos e fumaça. **Na mata não aparece cicatriz** |
| 7175036 (1.447 ha), mata e transição | 06/11 a 19/11 | 1,4 dia depois do fim | 1% | Sem cicatriz que se separe do entorno |
| 7183589 (1.580 ha) | 08/11 a 19/11 | 21 h depois do fim | 99% | Só nuvem |

### Triagem de todos os eventos de Roraima

Os 121 eventos ativos ou em observação de Roraima em 22/11 (todos com 100 ha ou mais), cada um com as duas camadas no recorte do evento. "Sem nuvem" é menos de 20% do perímetro coberto; a nuvem é medida pela cor verdadeira (pixel claro e sem cor). "Frente acesa" é a contagem de pixels com o B11 muito acima do B8A dentro do perímetro. São medidas de triagem, tiradas de imagem de 8 bits.

| | Todos (121) | 300 ha ou mais (34) | Ativos (56) |
|---|---|---|---|
| Imagem durante o fogo (do início até 12 h depois da última detecção) | 39 | 21 | 20 |
| Imagem de antes de o fogo começar | 42 | 5 | 36 |
| Imagem mais de 12 h depois da última detecção | 40 | 8 | 0 |
| Perímetro sem nuvem | 86 (71%) | 23 | 42 |
| Imagem durante ou depois do fogo, e sem nuvem | 55 (45%) | 19 | 15 |
| Frente acesa visível | 13 | 9 | 6 |

Leitura:

- **Um em cada três eventos ainda não tinha imagem.** Em 42 dos 121, a imagem mais nova era anterior ao início do fogo. Entre os ativos, dois em cada três (36 de 56). A camada chega depois do fogo, não junto.
- **Quando há imagem, a nuvem atrapalha menos do que se temia nesta época:** 71% dos perímetros sem nuvem em 20/11, início da estação seca. No inverno de Roraima (abril a setembro) o número será pior.
- **A cicatriz só se separa bem no lavrado e nos primeiros dias.** Dos 55 eventos com imagem durante ou depois do fogo e sem nuvem, só 7 tinham a cor de queimado em mais de 5% do perímetro e com o dobro da frequência de fora dele. Na mata o fogo anda por baixo da copa e não muda a cor. Solo exposto, cicatriz antiga e sombra de nuvem têm a mesma cor: no recorte do 7223179 a cor de queimado soma 603 ha, e só 242 estão dentro do perímetro do evento.
- **A frente acesa aparece em 13 eventos**, 9 deles com 300 ha ou mais. É a posição da frente a 20 m, numa hora conhecida.

## Capturas guardadas

Como cada passagem nova apaga a anterior, as imagens passaram a ser guardadas por `scripts/censipam/capturar_sentinel2.py`.

- **O que guarda:** para cada evento de Roraima, o recorte do perímetro com folga de 2 km (ou 30% do tamanho, o que for maior), nas duas camadas, em GeoTIFF na resolução nativa (WCS, EPSG:4674, compressão DEFLATE): `swir.tif` a 20 m e `tci.tif` a 10 m.
- **Onde:** `dados/brutos/sentinel2_painel/<id_evento>/<AAAAMMDDTHHMMZ>/` (fora do git), com a hora da passagem em UTC no nome da pasta. Ao lado, `captura.json` (evento, caixa, órbita, `dt_passagem`, hora da captura, outras passagens que entram no recorte) e, na pasta do evento, `perimetro.geojson`.
- **Quais eventos:** os ativos e em observação (`mv_evento_filtro`) e, com `--dias N` ou `--desde AAAA-MM-DD`, todos os que tiveram passagem de satélite no período (`mv_indicadores_queimadas`), mesmo os já extintos.
- **Não repete download:** só baixa quando a `dt_passagem` que cobre o centro do evento ainda não está em disco, ou quando o evento cresceu além do recorte guardado. Uma pasta sem `captura.json` é captura incompleta e é refeita.
- **Cuidado com o serviço:** uma requisição por vez, pausa de 1 s entre elas (`--pausa`), só o recorte de cada evento. Em rodada longa a grade de datas é relida a cada 25 capturas, e o resumo avisa se ela mudou no meio.
- **Comando de rotina:** `python scripts/censipam/capturar_sentinel2.py --dias 14`. Só usa a biblioteca padrão do Python. Cada rodada acrescenta uma linha em `dados/brutos/sentinel2_painel/rodadas.ndjson`.
- **Agendada desde 23/11:** o registrador horário do acompanhamento (`scripts/acompanhamento/registrar.mjs`) chama este comando a cada 3 horas, como processo à parte, sem cair junto se o Censipam falhar. Como religar depois de reiniciar a máquina: [acompanhamento ao vivo](acompanhamento-ao-vivo.md#como-religar-depois-de-reiniciar-a-máquina).

### Captura imediata de 22/11/2026

Rodada de `--desde 2026-11-08`, das 22h08 às 22h55 UTC, sem nenhuma falha e sem troca do mosaico no meio.

| | |
|---|---|
| Eventos de Roraima com passagem desde 08/11 | 442 listados; 441 com imagem guardada (1 sem perímetro no serviço) |
| Situação dos eventos | 56 ativos, 65 em observação, 320 extintos |
| Imagens guardadas | **882 GeoTIFF** (441 de cada camada), cerca de 330 MB em disco |
| Passagens guardadas | 20/11 às 14h27 UTC, órbita 53 (416 eventos); 20/11 às 14h37, órbita 96 (23); 21/11 às 14h47, órbita 139 (2) |
| Imagem durante o fogo (do início até 12 h depois da última detecção) | 39 eventos |
| Imagem mais de 12 h depois da última detecção | 360 eventos: 64 até 2 dias depois, 32 de 2 a 5 dias, 264 com mais de 5 dias |
| Imagem de antes do início | 42 eventos (é a imagem "de antes" para quando a passagem seguinte chegar) |
| Custo da rodada | 1.220 requisições, 334 MB, 47 minutos (cerca de 6 s por evento, com a pausa de 1 s) |

Também está guardado o 6484309 (fevereiro), só como contraprova de que a imagem não é a do evento.

### Custo de uma rodada sem novidade

Medido em 22/11, logo depois da captura:

| Comando | Requisições | Banda | Tempo |
|---|---|---|---|
| `python scripts/censipam/capturar_sentinel2.py --dias 14` | 3 (grade de datas, eventos do painel, lista de passagens) | 1,04 MB | 7 s |
| `python scripts/censipam/capturar_sentinel2.py` | 2 (grade de datas, eventos do painel) | 0,59 MB | 4 s |

O comando com `--dias 14` é o recomendado para a rotina: um evento extinto antes de a passagem seguinte entrar (o 7219051 se extingue em 24/11, e a passagem de 25/11 entra em 26/11) só é revisitado por ele. De hora em hora, são cerca de 25 MB por dia pedidos ao Censipam; como o mosaico muda uma vez por dia, **de 3 em 3 horas basta** (8 MB por dia). Quando entra uma passagem nova, a rodada baixa de novo os eventos que ela cobre: no pior caso, o custo da captura imediata.

## Para que serve, por frente

### Reconstituição de incêndios passados

- **Cicatriz pronta no lugar da triagem própria: não.** Sem data passada, a camada não cobre nenhum evento da vitrine anterior a novembro de 2026. Mesmo nos eventos recentes ela entrega cor, e não uma cicatriz classificada; sem a imagem de antes, o limiar de cor pega solo e cicatriz velha.
- **Imagem de fundo sob a animação: só nos eventos recentes.** Vale para o evento em que a data da imagem (grade de datas) cai depois do início do fogo. Em evento antigo, o fundo mostraria o terreno de hoje e induziria a erro.
- **Conferência visual da vitrine: sim, e é o uso mais valioso agora.** Os eventos 7223179 e 7219051 têm cicatriz limpa e são candidatos fortes à vitrine. No 7223179, a imagem das 14h27 UTC de 20/11 é uma observação intermediária de alta resolução: dá para conferir a área reconstituída naquela hora contra o queimado real.
- **O que a triagem própria pode aproveitar:** no lavrado a cicatriz é nítida na composição B11-B8A-B4 enquanto é fresca (10 h a 1 dia depois). A triagem deve preferir a primeira cena limpa depois do fim do fogo, e eventos com passagem durante o fogo. Hoje `triagem_sentinel.py` aceita cenas até 25 dias depois.

### Projeção

- **Frente de fogo mais fina que a do VIIRS para a ignição: não.** A frente está lá, a 20 m, mas a imagem chega no mínimo 8 horas depois da passagem, só existe uma vez a cada 1 a 5 dias, e é imagem, não geometria. O VIIRS do Censipam chega em 2 a 6 horas, até 8 vezes por dia. Quando a imagem do Sentinel-2 chega, a frente já está em outro lugar.
- **Camada de imagem recente para quem decide: sim.** É o que a camada faz bem. Quem olha a projeção vê o terreno a 10 m, o que já queimou (a área de influência do Censipam é quase o dobro do queimado no 7223179) e onde a frente estava às 10h30. A data da imagem tem de aparecer na tela, com a idade em dias.

### Validação e acompanhamento ao vivo

- **Conferir a frente projetada contra a imagem: sim, à mão; automático, depois.** A imagem dá o que a validação atual não tem: o queimado real numa hora conhecida, em vez da área de influência. O caso 7225966 mostra o uso: a imagem de 20/11 tem a frente entrando na área em que o painel só registrou fogo 15 horas depois. Para virar número, falta extrair a frente e a cicatriz das bandas originais, o que não cabe até 27/11.
- **Guardar as capturas dos eventos acompanhados: sim, e já está feito.** A camada não guarda histórico. O que não for capturado some do serviço a cada passagem nova (a cena original continua disponível no Copernicus e no Earth Search). O script `capturar_sentinel2.py` guarda cada passagem uma vez.

## Recomendação

### Entra antes de 27/11

| O quê | Onde mudaria | Esforço | Motivo |
|---|---|---|---|
| **Guardar as imagens enquanto existem** (feito em 22/11, ver "Capturas guardadas") | Rotina: `python scripts/censipam/capturar_sentinel2.py --dias 14`, chamado pelo registrador do acompanhamento | Ligado ao registrador em 23/11, a cada 3 horas | A camada não guarda histórico. A passagem de 25/11 da órbita 53 entra em 26/11 e traz a cicatriz final dos eventos de 19 a 21/11 |
| **(a) Camada opcional na Projeção: "Imagem de satélite mais recente (Sentinel-2, Censipam)"**, desligada por padrão | `src/main.js`, `src/censipam.js`, `index.html`, "Sobre os dados", `docs/dados/fontes.md` | 2 a 3 h | Dá a quem decide o terreno, o queimado real e a frente das 10h30, a 20 m. **Decisão do autor**, por ser escopo novo perto do corte |
| **(b) Cicatriz e frente dos eventos de novembro para a vitrine da reconstituição**, a partir das capturas | Script novo em `scripts/reconstituicao/` (da frente de reconstituição) e o pacote da vitrine | 2 a 3 h para 3 a 5 eventos, com conferência visual | É a única cicatriz de imagem já em mãos, sem processar cena. Só vale em lavrado e com imagem limpa; as mais nítidas são as de até 2 dias depois do fogo |
| **A mesma camada de (a) no modo "Incêndios passados", só quando a imagem é posterior ao início do evento** | `src/ui/passado.js` | 1 h, depois de (a) | Mostra a cicatriz sob a animação nos eventos de novembro. Em evento antigo o interruptor não aparece |

#### (a) Camada de imagem na Projeção

- **Fonte no MapLibre:** `raster`, com o WMS em ladrilhos de 256 px. O formato `image/vnd.jpeg-png` devolve JPEG onde há imagem (8 KB por ladrilho, contra 120 KB do PNG) e PNG transparente onde falta.

  ```js
  mapa.addSource('sentinel2', {
    type: 'raster',
    tileSize: 256,
    minzoom: 10,
    maxzoom: 14,
    tiles: [
      'https://panorama.sipam.gov.br/geoserver/painel_do_fogo/wms?service=WMS&version=1.1.1&request=GetMap' +
        '&layers=sentinel_swir&styles=&format=image/vnd.jpeg-png&transparent=true' +
        '&srs=EPSG:3857&bbox={bbox-epsg-3857}&width=256&height=256',
    ],
    attribution: 'Imagem Sentinel-2: Copernicus, processada pelo Censipam (Painel do Fogo)',
  })
  ```

- **Zoom mínimo 10.** A camada não está no cache de ladrilhos do Censipam: cada ladrilho é desenhado na hora. Com o estado inteiro na tela ela fica desligada, para não pesar no servidor.
- **Onde fica:** por baixo dos eventos, das frentes e da projeção, com opacidade cheia. Um segundo interruptor troca `sentinel_swir` por `sentinel_tci` (cor verdadeira), para ver fumaça e uso do solo.
- **Data na legenda:** uma função nova em `src/censipam.js` pergunta à grade de datas qual passagem cobre o ponto (o centro do evento escolhido, ou o centro do mapa) e devolve a hora. A legenda mostra, por exemplo, "Imagem de 20/11, 10h27 (há 2 dias)", na hora de Boa Vista. Consulta: `sentinel2_footprint`, WFS 1.0.0, `cql_filter=INTERSECTS(geom,POINT(lon lat))`, `propertyName=orbita_relativa,dt_passagem`; a resposta tem 280 bytes e chega em 0,6 s, com CORS aberto. `dt_passagem` vem em GMT-3.
- **Aviso na tela:** "Foto da manhã do dia indicado. O fogo pode ter andado desde então." Sem imagem no ponto, ou com imagem anterior ao início do evento, a legenda diz isso.
- **Falha:** se o WMS não responder, a camada some e a projeção continua. Teste com a rede cortada para o endereço do Censipam.

#### (b) Cicatriz e frente dos eventos de novembro para a vitrine

- **De onde sai:** de `dados/brutos/sentinel2_painel/<id>/<passagem>/swir.tif` (GeoTIFF, 20 m, EPSG:4674), com o `perimetro.geojson` do evento.
- **Frente acesa:** pixel com R acima de 200 e R menos G acima de 60 (B11 muito acima do B8A). Bateu com a linha laranja em todas as capturas conferidas a olho.
- **Cicatriz fresca de capim:** pixel com `(G − R) / (G + R)` abaixo de 0,03 e `R + G + B` abaixo de 400, sem ser frente, **só dentro da área de influência do evento mais 400 m** (a regra que `docs/produto/reconstituicao.md` já define). O recorte é o que torna o limiar aceitável: fora dele a mesma cor pega solo exposto e cicatriz antiga. Depois, limpar manchas de menos de 1 ha e conferir a olho.
- **Quanto tempo a cicatriz dura na imagem.** Medido nas 442 capturas guardadas, com `scripts/censipam/medir_capturas.py`: a parte dos eventos sem nuvem em que a cor de queimado passa de 5% do perímetro e tem o dobro da frequência de fora.

  | Imagem em relação ao fogo | Eventos sem nuvem | Cicatriz que se separa |
  |---|---|---|
  | Antes do início (controle) | 39 | 0 |
  | Durante o fogo (até 12 h depois da última detecção) | 37 | 4 (11%) |
  | De 12 h a 2 dias depois | 58 | 10 (17%) |
  | De 2 a 5 dias depois | 29 | 8 (28%) |
  | De 5 a 8 dias depois | 78 | 19 (24%) |
  | De 8 a 11 dias depois | 76 | 16 (21%) |
  | Mais de 11 dias depois (até 14) | 77 | 13 (17%) |

  O controle dá zero, então a cor mede fogo, e não ruído; e ela ainda aparece duas semanas depois, nesta época sem chuva. **Mas a contagem é teto, não lista pronta.** Conferi a olho duas capturas antigas: no 7198938 (8 dias depois) a cicatriz está desbotada, de marrom escuro para marrom avermelhado, e é mais larga que o perímetro; no 7179145 (13 dias depois) a cor pega talhões retangulares de lavoura ou pasto, que podem ou não ter queimado. As nítidas são as recentes.
- **Candidatos com a imagem depois do fim do fogo:** 66 eventos. A lista completa, com a área queimada medida, fica em `dados/trabalho/sentinel2_painel/cicatriz_nas_capturas.json`. Os de maior área queimada, por ordem de confiança:

  | Evento | Perímetro | Queimado na imagem | Dentro / fora | Imagem | Conferência |
  |---|---|---|---|---|---|
  | 7219051 | 365 ha | 243 ha | 67% / 19% | 22 h depois do fim | Cicatriz final nítida, conferida a olho |
  | 7216929 | 412 ha | 176 ha | 44% / 12% | 1,8 dia depois | Só pela medida |
  | 7209060 | 1.082 ha | 245 ha | 23% / 4% | 2,9 dias depois | Só pela medida |
  | 7209061 | 158 ha | 122 ha | 77% / 22% | 3,9 dias depois | Só pela medida |
  | 7198938 | 256 ha | 213 ha | 84% / 17% | 7,8 dias depois | Conferida: desbotada e mais larga que o perímetro |
  | 7056438 | 4.028 ha | 358 ha | 10% / 0% | 5,8 dias depois | Só pela medida |
  | 7179145 | 579 ha | 204 ha | 35% / 9% | 12,6 dias depois | Conferida: duvidosa, talhões de lavoura ou pasto |

- **Candidatos com a imagem no meio do fogo** (cicatriz parcial e frente acesa; a final vem com a passagem de 25/11): 7223179 (924 ha, 10 h depois do início, conferido a olho), 7220994 (1.441 ha, com nuvem, conferido) e 7223525 (119 ha, só pela medida).
- **Dois usos diferentes da mesma imagem:**
  - *Imagem depois do fim do fogo* (7219051): vira o domínio da reconstituição, com o rótulo "Cicatriz de satélite (Sentinel-2)".
  - *Imagem no meio do fogo* (7223179): não é o domínio, porque o fogo continuou. Vira uma **observação intermediária**: o queimado real às 14h27 UTC, para comparar com a área reconstituída naquela hora, e a linha da frente desenhada no mapa nesse instante.
- **Limite a declarar na tela:** a cicatriz vem de uma imagem só, de cor realçada, sem a imagem de antes. Para os eventos em que a triagem própria (dNBR com as bandas originais) tiver a mesma cena limpa, ela é a fonte melhor; a captura do Censipam diz de antemão qual data e qual órbita estão limpas.
- **Na mata não há o que extrair** (7186671, 7175036, 7211817).

#### Atribuição que a tela precisa mostrar

- **Junto do mapa** (campo `attribution` da fonte, visível com a camada ligada): "Imagem Sentinel-2: Copernicus, processada pelo Censipam (Painel do Fogo)".
- **Em "Sobre os dados" e em `docs/dados/fontes.md`:** "Contém dados Copernicus Sentinel modificados (2026), processados pelo Censipam e servidos pelo Painel do Fogo (panorama.sipam.gov.br/painel-do-fogo)." O aviso legal do Copernicus pede a frase "Contains modified Copernicus Sentinel data [ano]" quando o dado foi alterado; o crédito ao Censipam segue o que a demo já faz com os eventos.
- **Na vitrine,** ao lado do rótulo da fonte do domínio: "Cicatriz de satélite (Sentinel-2, imagem de DD/MM, via Censipam)".

#### Camada pronta em 22/11: o que falta é ligar na tela

A orquestração decidiu em 22/11 que a camada entra na demo, ao vivo pelo WMS e desligada por padrão. As duas peças que não dependem da tela estão feitas e testadas:

- `src/censipam.js`: `buscarPassagensSentinel(lugar)` devolve as passagens que cobrem um ponto `[lon, lat]` ou uma caixa `[oeste, sul, leste, norte]`, da mais nova para a mais antiga, como `{quando, orbita}` (`quando` em milissegundos). Lista vazia quer dizer "sem imagem ali"; falha de rede lança erro.
- `src/ui/imagem_satelite.js`: `criarImagemDeSatelite({ mapa, antesDe, lugar, aoMudar })` instala a fonte `raster` do WMS, liga e desliga, troca entre falsa cor e cor verdadeira e avisa o estado por `aoMudar`. `textoDaLegenda(estado)` dá a frase pronta e `imagemDoEvento(passagem, { inicio, fim })` dá a condição do modo de incêndios passados.

Conferido num mapa MapLibre de verdade, com uma página de teste que não entrou no repositório:

| Situação | Resultado |
|---|---|
| Camada desligada, inclusive movendo o mapa | Nenhuma requisição ao Censipam |
| Ligada sobre o evento 7223179, zoom 12 | 1 consulta de data e 20 ladrilhos, de 0,4 a 0,95 s cada; cicatriz e frente visíveis |
| Legenda | "Imagem de 20/11, 10h27 (há 2 dias). Foto da manhã: o fogo pode ter andado desde então." |
| Crédito | Aparece no canto do mapa enquanto a camada está ligada |
| Zoom 8 | Nenhum ladrilho pedido; a legenda pede para aproximar |
| Troca para cor verdadeira | A fonte passa a `sentinel_tci`, sem camada duplicada |
| Serviço fora do ar (requisição forçada a falhar) | A camada sai do mapa, o interruptor desmarca e a legenda diz "Imagem de satélite indisponível agora." |

**Ordem das camadas.** Com `antesDe` apontando para `water`, a mesma âncora do uso do solo, a imagem fica por cima do uso do solo e por baixo da água, das estradas, dos nomes, dos eventos e da projeção. Foi a melhor leitura no teste: as rodovias e os nomes continuam por cima da foto.

**O que colar.** Em `index.html`, dentro de `<section id="camadas">`, depois da legenda do uso do solo:

```html
<div id="imagem-satelite-area">
  <label class="chave">
    <input id="imagem-satelite" type="checkbox" />
    Imagem de satélite recente (Sentinel-2, Censipam)
  </label>
  <label class="chave" id="imagem-satelite-cor-area" hidden>
    <input id="imagem-satelite-cor" type="checkbox" />
    Cor verdadeira (fumaça e uso do solo)
  </label>
  <p id="imagem-satelite-legenda" class="nota" role="status" aria-live="polite"></p>
</div>
```

Em `index.html`, na lista de "Sobre os dados":

```html
<li>Imagem de satélite recente: contém dados Copernicus Sentinel modificados (2026), processados pelo Censipam e servidos pelo Painel do Fogo.</li>
```

Em `src/main.js`, o import:

```js
import { COMPOSICAO, criarImagemDeSatelite, imagemDoEvento, textoDaLegenda } from './ui/imagem_satelite.js'
import { buscarPassagensSentinel } from './censipam.js' // junte ao import que já existe
```

Em `src/main.js`, no objeto `el`:

```js
imagemSateliteArea: $('imagem-satelite-area'),
imagemSatelite: $('imagem-satelite'),
imagemSateliteCor: $('imagem-satelite-cor'),
imagemSateliteCorArea: $('imagem-satelite-cor-area'),
imagemSateliteLegenda: $('imagem-satelite-legenda'),
```

Em `src/main.js`, depois de criar o `mapa` (pode ser antes do `load`: o módulo só toca o mapa ao ligar):

```js
// evento aberto em "Incêndios passados": { centro: [lon, lat], inicio: ms, fim: ms }
let eventoPassado = null

const imagemDeSatelite = criarImagemDeSatelite({
  mapa,
  // mesma âncora do uso do solo: a foto fica por cima dele e por baixo da água,
  // das estradas, dos nomes, dos eventos e da projeção
  antesDe: () => (mapa.getLayer('water') ? 'water' : undefined),
  // a data da legenda é a do evento aberto em "Incêndios passados"; fora dele, a do centro do mapa
  lugar: () => (passado.ativo && eventoPassado ? eventoPassado.centro : null),
  aoMudar: (estado) => {
    el.imagemSatelite.checked = estado.ligada
    el.imagemSateliteCorArea.hidden = !estado.ligada
    el.imagemSateliteLegenda.textContent = textoDaLegenda(estado)
  },
})
el.imagemSatelite.addEventListener('change', () =>
  el.imagemSatelite.checked ? imagemDeSatelite.ligar() : imagemDeSatelite.desligar(),
)
el.imagemSateliteCor.addEventListener('change', () =>
  imagemDeSatelite.trocar(el.imagemSateliteCor.checked ? COMPOSICAO.COR : COMPOSICAO.FOGO),
)

// Em "Incêndios passados" a foto só aparece quando é posterior ao início do evento
// e tem até 14 dias depois da última observação: fora disso ela mostra o terreno
// de hoje, e não o do incêndio.
async function conferirImagemDoPassado() {
  if (!passado.ativo || !eventoPassado) {
    el.imagemSateliteArea.hidden = false
    return
  }
  const pedido = eventoPassado
  const passagens = await buscarPassagensSentinel(pedido.centro).catch(() => [])
  if (pedido !== eventoPassado) return
  const serve = imagemDoEvento(passagens[0] ?? null, pedido)
  el.imagemSateliteArea.hidden = !serve
  if (!serve) imagemDeSatelite.desligar()
  else imagemDeSatelite.atualizar()
}
```

Em `src/main.js`, na chamada de `criarModoPassado`, dois acréscimos:

```js
aoAbrirEvento: (evento) => {
  eventoPassado = evento
  conferirImagemDoPassado()
},
aoMudarModo: (ativo) => {
  if (!ativo) eventoPassado = null
  conferirImagemDoPassado()
  // ...o que já existe
},
```

Em `src/ui/passado.js`, receber `aoAbrirEvento` nos parâmetros de `criarModoPassado` e chamá-lo em `mostrarEvento(r)`, logo depois de `ultimo = { ... }`:

```js
aoAbrirEvento?.({ centro: [r.janela.centro.lon, r.janela.centro.lat], inicio, fim: observacoes.at(-1).tempo })
```

`janela.centro` é o `{ lon, lat }` que `src/reconstituicao/janela.js` já devolve; `inicio` e `observacoes.at(-1).tempo` são os instantes da primeira e da última observação, em milissegundos.

**Por que a condição tem um teto de dias.** "Posterior ao início" sozinho não basta: um evento de fevereiro recebe a imagem de novembro, que é posterior ao início dele e não mostra aquele fogo (no 6484309, 271 dias depois). `imagemDoEvento` exige também que a imagem tenha até 14 dias depois da última observação, o prazo até onde a cor de queimado foi medida nas capturas (seção seguinte). `imagemPosteriorA(passagem, inicio)` continua exportada, para quem quiser só a primeira metade da condição.

### Depois do concurso

- **Extrair a frente e a cicatriz das bandas originais do Sentinel-2** (Earth Search, B12, B11 e B8A, com cena de antes) nos eventos com passagem durante o fogo, e medir a projeção contra elas. É a validação de perímetro que o Censipam diz não ter (FAQ, pergunta 24). Nesta amostra, 39 de 121 eventos tiveram passagem durante o fogo.
- **Catálogo de passagens do Sentinel-2 por evento**, para a reconstituição marcar quais eventos têm observação de alta resolução no meio do fogo.
- **Perguntar ao Censipam** (paineldofogo@sipam.gov.br) se há termo de uso para redistribuir capturas e se existe plano de dimensão de tempo no mosaico.

### Não serve

- **Fonte de cicatriz para eventos passados:** a camada não tem data passada.
- **Cicatriz automática por cor, numa imagem só:** confunde solo exposto, cicatriz antiga e sombra de nuvem, e na mata não há o que ver.
- **Frente do Sentinel-2 como ignição da projeção:** atraso de 8 horas ou mais, revisita de dias e hora fixa da manhã, antes do pico do fogo.
- **Cor verdadeira para ver o queimado:** o contraste é bem menor que o do SWIR. Serve para fumaça e uso do solo.
- **WCS para calcular índice:** só publica a composição de 8 bits.

## Limites

- **Revisita:** de 1 a 5 dias. Em 22/11, um em cada três eventos de Roraima ainda não tinha imagem posterior ao início.
- **Hora da passagem:** perto de 10h30 em Boa Vista. O fogo de lavrado costuma crescer à tarde; a imagem pega a frente da manhã.
- **Nuvem e sombra:** sem máscara. 29% dos perímetros tinham 20% ou mais de nuvem em plena estação seca.
- **Atraso:** a imagem entra no serviço no dia seguinte à passagem, pelo que foi medido.
- **Sem histórico:** cada passagem nova apaga a anterior.
- **Mais um ponto de falha no dia da avaliação:** é o mesmo servidor dos eventos, então não cria dependência nova de terceiro, mas a camada tem de falhar em silêncio e ficar desligada por padrão. Ela não está no cache de ladrilhos do Censipam; cada visitante faz o servidor desenhar a imagem.
- **Medidas deste documento:** um único dia (imagens de 20 e 21/11), eventos de 100 ha ou mais, cor de 8 bits. A contagem de queimado e de frente é triagem; o que vale é a captura.

## O que depende de decisão do autor

1. ~~Incluir a camada de imagem na demo antes de 27/11.~~ Decidido em 22/11 pela orquestração: entra, ao vivo pelo WMS e desligada por padrão. O módulo está pronto; falta ligar na tela (trecho em "Camada pronta em 22/11").
2. ~~Usar capturas do Sentinel-2 do Censipam no repositório público ou no vídeo.~~ Decidido em 22/11: as capturas ficam fora do repositório e fora do vídeo como arquivo; a demo mostra a camada ao vivo, com o crédito. **Continua com o autor:** perguntar ao Censipam (paineldofogo@sipam.gov.br) se há termo de uso.
3. Levar o 7223179 e o 7219051 para a vitrine da reconstituição: vão como candidatos, e a frente da reconstituição decide pela regra da ADR 0006.

## Como repetir

```
python scripts/censipam/sentinel2_painel.py                    # triagem de todos os eventos de Roraima
python scripts/censipam/sentinel2_painel.py --capturas 8       # mais as capturas dos 8 maiores
python scripts/censipam/sentinel2_painel.py --eventos 7223179,7219051   # eventos escolhidos, mesmo extintos
python scripts/censipam/capturar_sentinel2.py --dias 14        # guarda os GeoTIFF que ainda não estão em disco
python scripts/censipam/medir_capturas.py                      # em quais capturas a cicatriz se separa do entorno
```

O script de triagem precisa de Python com `numpy` e `Pillow`; o de captura, só da biblioteca padrão; o de medida, de `numpy` e `rasterio`. Grava em `dados/trabalho/sentinel2_painel/`: `resumo.json` ou `resumo_escolhidos.json`, e por evento capturado `<id>_swir.png`, `<id>_tci.png` e `<id>_painel.png`.

## Fontes

- Censipam, GeoServer do Painel do Fogo: `GetCapabilities` de WMS, WFS e WCS do workspace `painel_do_fogo`, e `DescribeCoverage` das duas coberturas, lidos em 22/11/2026.
- Censipam, [FAQ do Painel do Fogo](https://panorama.sipam.gov.br/painel-do-fogo/perguntas_frequentes.html), pergunta 30 e tabela de camadas (composição R(11) G(8A) B(4), revisita de 5 dias).
- Configuração de camadas do próprio painel (`https://panorama.sipam.gov.br/painel-do-fogo/`), lida no navegador em 22/11/2026.
- Copernicus, [aviso legal dos dados Sentinel](https://sentinels.copernicus.eu/documents/247904/690755/Sentinel_Data_Legal_Notice): uso livre, com atribuição.
