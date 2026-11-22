# Sentinel-2 no Painel do Fogo: o que as camadas são e onde ajudam o Propaga

Investigação de 22/11/2026. Pergunta do dono: as camadas "Sentinel 2 - Fogo Ativo" e "Sentinel 2 - Composição cor-verdadeira" do Painel do Fogo do Censipam ajudam o Propaga? O teste foi feito no GeoServer do Censipam, sem chave, com 121 eventos reais de Roraima. O script da medição é `scripts/censipam/sentinel2_painel.py`; as capturas ficam em `dados/trabalho/sentinel2_painel/` (fora do git).

## Resposta curta

1. **As camadas são uma fotografia recente, não um arquivo.** Cada uma é um mosaico só com a imagem mais nova de cada órbita do Sentinel-2. Não dá para pedir data passada: o parâmetro `TIME` é ignorado. Para o evento 6484309 (16 a 22/02/2026) a camada devolve a imagem de 20/11/2026.
2. **Em fogo recente de lavrado, a imagem é melhor do que tudo o que o Propaga tem hoje.** A 20 m, a camada "Fogo Ativo" mostra a área queimada em marrom escuro e a frente acesa como uma linha laranja. No evento 7223179, dez horas depois da primeira detecção, a imagem mostra cerca de 240 ha queimados dentro de um perímetro do Censipam de 444 ha.
3. **Serve como imagem para quem decide e como conferência; não serve como fonte de dado.** Chega com atraso de pelo menos 8 horas, uma vez a cada 1 a 5 dias, sempre perto de 10h30 em Boa Vista, com nuvem, e é uma imagem de 8 bits já realçada, sem as bandas para calcular índice.
4. **A reconstituição continua precisando da triagem própria** (cena do Sentinel-2 de antes e de depois) para os eventos passados da vitrine. A camada do Censipam ajuda nos eventos de novembro de 2026, se a captura for guardada agora.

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
- **Guardar as capturas dos eventos acompanhados: sim.** A camada não guarda histórico. O que não for capturado nesta semana some do serviço a cada passagem nova (a cena original continua disponível no Copernicus e no Earth Search).

## Recomendação

### Entra antes de 27/11

| O quê | Onde mudaria | Esforço | Motivo |
|---|---|---|---|
| **Capturar agora e de novo em 26/11 os eventos candidatos à vitrine de novembro** (7223179, 7219051, 7220994) | Nenhum arquivo do repositório: `python scripts/censipam/sentinel2_painel.py --eventos <ids>` | 15 min por rodada | A próxima passagem da órbita 53 é em 25/11 e entra no serviço em 26/11: mostra a cicatriz final. É a conferência visual que a Fase 0 da reconstituição pede, sem processar cena |
| **Rodar a captura uma vez por dia junto do acompanhamento ao vivo** | Rotina do dono; opcionalmente uma chamada em `scripts/acompanhamento/registrar.mjs` | 15 min | Guarda a imagem de cada evento acompanhado enquanto ela existe. Vira material para o vídeo e para a validação visual |
| **Camada "Imagem de satélite recente (Sentinel-2, Censipam)" no painel de camadas, desligada por padrão** | `src/main.js` (fonte `raster` com o WMS em `EPSG:3857`, por baixo dos eventos), `src/censipam.js` (função que lê a data da imagem na grade de datas, com teste), `index.html` (o interruptor), "Sobre os dados" e `docs/dados/fontes.md` | 2 a 3 h | Dá a quem decide o terreno, o queimado real e a frente das 10h30, a 20 m. Sem chave, com CORS aberto, no mesmo servidor de que a demo já depende. **Decisão do dono**, por ser escopo novo perto do corte |
| **A mesma camada no modo "Incêndios passados", só quando a imagem é posterior ao início do evento** | `src/ui/passado.js` | 1 h, depois do item anterior | Mostra a cicatriz sob a animação nos eventos de novembro. Em evento antigo o interruptor não aparece |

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

## O que depende de decisão do dono

1. Incluir a camada de imagem na demo antes de 27/11 (3 a 4 horas com o modo de incêndios passados), ou deixar para depois.
2. Usar capturas do Sentinel-2 do Censipam no repositório público ou no vídeo. O dado é Copernicus, livre com atribuição, e o serviço não declara restrição; não há termo de uso escrito. A opção sem risco é mostrar a camada ao vivo, com o crédito, e não guardar a imagem no repositório.
3. Levar o 7223179 e o 7219051 para a vitrine da reconstituição (decisão da frente de reconstituição, com o dono).

## Como repetir

```
python scripts/censipam/sentinel2_painel.py                    # triagem de todos os eventos de Roraima
python scripts/censipam/sentinel2_painel.py --capturas 8       # mais as capturas dos 8 maiores
python scripts/censipam/sentinel2_painel.py --eventos 7223179,7219051   # eventos escolhidos, mesmo extintos
```

Precisa de Python com `numpy` e `Pillow`. Grava em `dados/trabalho/sentinel2_painel/`: `resumo.json` ou `resumo_escolhidos.json`, e por evento capturado `<id>_swir.png`, `<id>_tci.png` e `<id>_painel.png`.

## Fontes

- Censipam, GeoServer do Painel do Fogo: `GetCapabilities` de WMS, WFS e WCS do workspace `painel_do_fogo`, e `DescribeCoverage` das duas coberturas, lidos em 22/11/2026.
- Censipam, [FAQ do Painel do Fogo](https://panorama.sipam.gov.br/painel-do-fogo/perguntas_frequentes.html), pergunta 30 e tabela de camadas (composição R(11) G(8A) B(4), revisita de 5 dias).
- Configuração de camadas do próprio painel (`https://panorama.sipam.gov.br/painel-do-fogo/`), lida no navegador em 22/11/2026.
- Copernicus, [aviso legal dos dados Sentinel](https://sentinels.copernicus.eu/documents/247904/690755/Sentinel_Data_Legal_Notice): uso livre, com atribuição.
