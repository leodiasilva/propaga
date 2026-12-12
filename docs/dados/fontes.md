# Fontes de dados

Só dados **abertos ou sintéticos**. Nenhum dado de incidente de órgão público e nenhum dado pessoal entra no repositório nem na demo (regra do projeto, mais estreita que o regulamento). As licenças foram conferidas em 22/11/2026; o que não pôde ser lido está dito em cada linha e reunido em [Pendências de licença](#pendências-de-licença).

O código do Propaga é MIT. **Os dados têm a licença da fonte**, não a do código: ver a seção seguinte.

## O que é publicado com a demo (`public/dados/`)

São os únicos dados de terceiros redistribuídos pelo repositório. Todos são derivados (recortados, reamostrados ou reclassificados) pelos scripts de `scripts/`.

| Arquivos | Fonte | Licença | Atribuição exigida | Crédito na tela ("Como funciona", em "De onde vêm os dados") |
|---|---|---|---|---|
| `combustivel/` (324 blocos PNG, `meta.json`, `visao.png`) | MapBiomas, coleção 11, 2025 (Brasil); ESA WorldCover 2021 v200 (fora do Brasil); DETER e PRODES, INPE (classe "derrubada recente") | MapBiomas: uso público, aberto e gratuito mediante referência. WorldCover: CC BY 4.0. DETER e PRODES: **CC BY-SA 4.0**, que obriga a compartilhar o derivado pela mesma licença. **Por isso a grade de combustível é distribuída sob CC BY-SA 4.0** | "Projeto MapBiomas, Coleção 11 da Série Anual de Mapas de Cobertura e Uso da Terra do Brasil", com data de acesso e link; "© ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium"; "PRODES e DETER, INPE/TerraBrasilis" | sim, com o texto completo do WorldCover e a licença CC BY-SA da grade (conferido em 27/11/2026) |
| `reconstituicao/catalogo.json` (5.727 eventos, até 26/11/2026: ID, datas, número de passagens, área e centro) | Censipam, Painel do Fogo, camada `mv_indicadores_queimadas`, resumida por `scripts/reconstituicao/montar_catalogo.mjs` | a mesma do Painel do Fogo (ver [Pendências de licença](#pendências-de-licença)) | citar o Censipam | "Eventos e frentes de fogo: Painel do Fogo, Censipam" |
| `painel_reserva.json` (retrato dos eventos, frentes e alertas de Roraima num instante; cerca de 800 KB) | Censipam, Painel do Fogo, as mesmas três camadas que a tela lê ao vivo, gravadas por `scripts/censipam/guardar_painel.mjs` | a mesma do Painel do Fogo | citar o Censipam | a tela diz "Censipam fora do ar: fogos guardados em" e a data |
| `relevo/` (blocos PNG de altitude, `meta.json`) | TOPODATA (INPE), 30 m, derivado do SRTM (NASA/USGS, domínio público), no Brazil Data Cube | CC BY 4.0, anotada na pesquisa de 21/11 a partir do catálogo do Brazil Data Cube; em 22/11 o catálogo não abriu para releitura | "TOPODATA, INPE" | sim |
| `infraestrutura/populacao.json` | IBGE, Grade Estatística do Censo Demográfico 2022 | uso livre com citação da fonte; só contagens agregadas por célula | "IBGE, Grade Estatística do Censo Demográfico 2022" | sim |
| `infraestrutura/escolas.geojson` (nome e tipo) | IBGE, CNEFE 2022, espécie "estabelecimento de ensino" | uso livre com citação da fonte | "IBGE, CNEFE 2022" | sim |
| `infraestrutura/saude.geojson` (nome e tipo) | Ministério da Saúde, CNES, API de dados abertos | dado aberto do Executivo federal: livre utilização, creditando a fonte (Decreto 8.777/2016, art. 4º); a API não declara licença própria | "CNES, Ministério da Saúde" | sim |
| `infraestrutura/linhas_transmissao.geojson` | EPE, Webmap EPE, "Linhas de Transmissão - Base Existente" (base ANEEL e ONS) | o Webmap não declara licença; a página de dados abertos da EPE declara CC BY 4.0 para "todo o conteúdo deste site" | "EPE, Webmap EPE" | sim |
| `territorio/terras_indigenas.geojson` e `unidades_conservacao.geojson` | Funai, ICMBio e MMA/CNUC, pelo serviço WFS do Painel do Fogo (Censipam) | dados abertos federais: livre utilização, creditando a fonte (Decreto 8.777/2016); o CNUC está sob Creative Commons Atribuição em `dados.mma.gov.br` | "Funai", "ICMBio", "MMA/CNUC" | sim |
| `territorio/localidades.geojson` e `rodovias.geojson` | SIGGARR (FEMARH-RR); localidades com origem no IBGE e na FAB | **sem licença escrita no portal** (pendência abaixo) | "SIGGARR, FEMARH" | sim |
| `roraima.geojson` | IBGE, API de malhas (`/api/v3/malhas/estados/14`, qualidade intermediária) | uso livre com citação da fonte | "IBGE" | sim, também no rodapé do mapa |

Os arquivos de infraestrutura e de território trazem só nome, tipo e geometria. Não há CPF, CNPJ, telefone, endereço nem nome de responsável. Consultórios e clínicas privadas, que costumam levar o nome do profissional, ficam fora da camada de saúde; escola cujo nome é só o de uma pessoa é publicada com nome genérico ([detalhes](../pesquisa/infraestrutura-no-caminho.md)).

## O que a demo busca ao vivo, direto do navegador

Nada disto é copiado para o repositório.

| Uso | Fonte | Termos de uso e atribuição |
|---|---|---|
| Eventos de fogo, frentes de fogo e alertas de possível novo evento (fonte principal de fogo ativo) | Censipam, Painel do Fogo: serviço WFS em `panorama.sipam.gov.br/geoserver/painel_do_fogo/ows` | público, sem chave, com acesso liberado para navegador (CORS); o FAQ do painel documenta o serviço e orienta o uso em SIG, **sem termos de licença** (pendência abaixo); crédito "Painel do Fogo, Censipam" |
| Imagem de satélite recente (camada opcional, desligada por padrão): mosaico do Sentinel-2 em falsa cor (B11, B8A e B4, 20 m) e em cor verdadeira (10 m), e a data da passagem em cada ponto | Censipam, Painel do Fogo: WMS em `panorama.sipam.gov.br/geoserver/painel_do_fogo/wms`, camadas `sentinel_swir` e `sentinel_tci`; a data vem do WFS, camada `sentinel2_footprint` | público, sem chave, com CORS aberto; o serviço declara `Fees: NONE` e `AccessConstraints: NONE`, **sem termos de licença** (a mesma pendência do Painel do Fogo). O dado de origem é Copernicus Sentinel, de uso livre com atribuição. Crédito no mapa: "Imagem Sentinel-2: Copernicus, processada pelo Censipam (Painel do Fogo)"; em "Como funciona": "Contém dados Copernicus Sentinel modificados (2026), processados pelo Censipam e servidos pelo Painel do Fogo". Só a imagem mais recente de cada órbita ([estudo](../pesquisa/sentinel2-painel-do-fogo.md)) |
| Relevo sombreado do mapa (camada ligada por padrão, só desenho; o cálculo da propagação usa o TOPODATA) | Terrain Tiles (Mapzen e Tilezen), no AWS Open Data: ladrilhos de elevação no formato terrarium, em `s3.amazonaws.com/elevation-tiles-prod/terrarium/`, lidos pelo MapLibre, que calcula a sombra | dado aberto, sem chave; as fontes desta região são de domínio público (SRTM e GMTED2010, do USGS, e ETOPO1, da NOAA). A atribuição pedida está em `github.com/tilezen/joerd/blob/master/docs/attribution.md`, lida em 26/11/2026: citar o Mapzen e as fontes ("SRTM and GMTED2010 terrain data courtesy of the U.S. Geological Survey"; ETOPO1, NOAA). A tela (créditos do mapa e "Como funciona") e o README trazem esse crédito | em uso desde 26/11; se o serviço não responder, o mapa segue sem o sombreado |
| Fogos pequenos e urbanos: focos de calor das últimas 48 h que não viraram evento, agrupados pelo Propaga (`src/fogos_pequenos.js`) | Censipam, Painel do Fogo: WFS, camada `tb_firms`, com os focos do VIIRS (NOAA-20, NOAA-21, S-NPP) e do MODIS (Aqua, Terra) no formato do NASA FIRMS, nas versões definitiva (NRT) e de baixa latência (URT) | os mesmos do Painel do Fogo: público, sem chave, com CORS aberto e **sem termos de licença** (a mesma pendência). Os focos de origem são dados abertos da NASA (FIRMS), que pede a citação da fonte. Crédito: "Focos de calor do VIIRS e do MODIS (NASA FIRMS), pelo Painel do Fogo, Censipam". Não passam pelo filtro de eventos nem pela máscara urbana do Censipam ([estudo](../pesquisa/fogos-pequenos-e-urbanos.md)) |
| Focos de calor (camada opcional, desligada por padrão) | INPE, Programa Queimadas: CSV diário em `dataserver-coids.inpe.br/queimadas/queimadas/focos/csv/diario/Brasil/` | dado público, sem chave, CORS aberto; crédito "Programa Queimadas, INPE"; o texto de licença do portal não pôde ser lido em 22/11 |
| Vento, temperatura e umidade do ar por hora (13 horas) e chuva diária dos últimos 30 dias | Open-Meteo, API de previsão (`past_days` para a chuva) | dados sob CC BY 4.0; a API gratuita é **só para uso não comercial**, até 10.000 chamadas por dia, 5.000 por hora e 600 por minuto; atribuição pedida: link "Weather data by Open-Meteo.com" junto de onde o dado aparece (a tela traz o link em "Como funciona" e o nome nos créditos do mapa) |
| Dias seguidos sem chuva perto do ponto, para a secura da mata | INPE, Programa Queimadas: o número de dias sem chuva de cada foco de calor, pelo WFS do TerraBrasilis (`dados_abertos:focos_mesatual_br_todosats`, e a camada do ano nos primeiros dias do mês), só os focos com o número numa caixa de 0,1 grau em torno do ponto (`src/secura_inpe.js`) | público, sem chave, CORS aberto; citar "Programa Queimadas, INPE", que a tela e o README já citam para os dias sem chuva |
| Incêndios passados: passagens de satélite de um evento, por ID | Censipam, Painel do Fogo: WFS, camada `mv_indicadores_queimadas` com filtro por `id_evento` | os mesmos do Painel do Fogo |
| Incêndios passados: vento, temperatura e umidade do ar da época, e chuva dos 30 dias anteriores | Open-Meteo, API de arquivo (reanálise ERA5) para eventos com mais de 7 dias; API de previsão com `past_days` para os mais recentes | os mesmos do Open-Meteo acima |
| Incêndios passados, doze eventos de vitrine (oito desde 23/11 e, desde 26/11, quatro dos maiores de 2024, 2025 e 2026): as passagens, o vento, a temperatura, a umidade do ar e a chuva dos dois itens acima, guardados em `reconstituicao/pacotes/<id>.json` | os mesmos serviços, gravados em 23/11/2026 por `scripts/reconstituicao/montar_pacotes.mjs` (ADR 0007) | os mesmos do Painel do Fogo e do Open-Meteo (CC BY 4.0, com crédito); evento já terminado, e o pacote só existe para a tela abrir sem os serviços |
| Camada opcional "Risco de Fogo do dia (INPE)": o Risco de Fogo observado de um dia, nas cinco classes do INPE, em `public/dados/risco_fogo/risco_fogo.png` e `risco_fogo.json` (a data do dado, os cantos da imagem e as classes) | INPE, Programa Queimadas: NetCDF diário em `dataserver-coids.inpe.br/queimadas/queimadas/riscofogo_meteorologia/observado/risco_fogo/` (grade de 0,01 grau, variável `rf`), recortado para Roraima e pintado por `scripts/preparar_risco_fogo.py`. Classes pela Tabela 3.5 de "Método do cálculo do Risco de Fogo do Programa do INPE", versão 11 (2019); as cores são do Propaga. O servidor respondeu em 12/12/2026 com CORS aberto, mas o arquivo tem cerca de 11 MB e não é lido pelo navegador | dado público do INPE; citar a fonte. A tela traz "Risco de Fogo: Programa Queimadas, INPE" e a data do dado |
| Busca de lugar ou endereço (só quando a pessoa envia o campo e a lista de localidades do próprio site não acha o nome, ou quando ela toca em "Procurar também no OpenStreetMap"; nunca a cada tecla) | Nominatim, o serviço de busca do OpenStreetMap: `nominatim.openstreetmap.org/search`, com o texto digitado, só no Brasil e dentro da caixa de Roraima, até 5 resultados (`src/busca_lugar.js`) | sem chave; o formato da resposta foi conferido em 12/12/2026 com uma consulta ("Boa Vista"). Dados © OpenStreetMap, licença ODbL 1.0. A [política de uso do Nominatim](https://operations.osmfoundation.org/policies/nominatim/), lida em 12/12/2026, pede no máximo um pedido por segundo, proíbe autocompletar e pede o crédito à vista: a busca só roda no envio do formulário, espera 1 segundo entre pedidos, não repete a busca que acabou de fazer e mostra "© OpenStreetMap" junto dos resultados. Nenhum resultado é guardado nem publicado; se o serviço não responder, a tela avisa e o resto segue igual |
| Mapa-base | OpenFreeMap (estilo Positron), com dados OpenStreetMap | sem chave e sem limite de visualizações na instância pública; dados © OpenStreetMap, licença ODbL 1.0; atribuição obrigatória "OpenFreeMap © OpenMapTiles Data from OpenStreetMap", que o MapLibre põe no canto do mapa (conferido na demo em 22/11) |
| Fontes tipográficas (Atkinson Hyperlegible Next e Barlow Semi Condensed) | Google Fonts, carregadas de `fonts.googleapis.com` | SIL Open Font License 1.1; o navegador do visitante faz um pedido ao servidor do Google |

## O que só a pesquisa e a calibração usam

Baixado por script para `dados/`, que o git ignora. Só os números e as conclusões estão no repositório, em `docs/pesquisa/` e em `src/motor/calibracao.json`.

| Uso | Fonte | Termos de uso e atribuição | Situação |
|---|---|---|---|
| Evolução dos eventos de fogo por passagem de satélite: os 13.826 casos da calibração e da validação | Censipam, Painel do Fogo, pelo mesmo WFS (`scripts/calibracao/baixar_censipam.py`) | os mesmos do Painel do Fogo | em uso desde 21/11 ([calibração](../pesquisa/calibracao.md)) |
| Imagens do Sentinel-2 de cada evento de fogo de Roraima, guardadas enquanto existem no serviço (GeoTIFF, 20 m e 10 m) | Censipam, Painel do Fogo, pelo WCS das coberturas `sentinel_swir` e `sentinel_tci` (`scripts/censipam/capturar_sentinel2.py`) | os mesmos da imagem de satélite recente; as capturas ficam em `dados/brutos/sentinel2_painel/`, **fora do repositório e fora do vídeo como arquivo** (decisão de 22/11) | captura de 22/11: 441 eventos, 882 imagens ([estudo](../pesquisa/sentinel2-painel-do-fogo.md)) |
| Focos de calor brutos de Roraima, para medir quantos fogos ficam fora dos eventos (48 h e a semana de 27/02 a 05/03/2026) | Censipam, Painel do Fogo, camada `tb_firms` do mesmo WFS (`scripts/censipam/fogos_fora_dos_eventos.py`) | os mesmos dos fogos pequenos e urbanos | medido em 22/11 ([estudo](../pesquisa/fogos-pequenos-e-urbanos.md)) |
| Clima passado por hora, para simular cada caso | Open-Meteo, API de arquivo (reanálise ERA5, Copernicus) | CC BY 4.0; uso não comercial na API gratuita | em uso desde 21/11 |
| Dias seguidos sem chuva e Risco de Fogo, diários | INPE, Programa Queimadas: NetCDF em `dataserver-coids.inpe.br/queimadas/queimadas/riscofogo_meteorologia/observado/`, recortado para Roraima por `scripts/baixar_risco_fogo.py` | dado público do INPE; citar a fonte | em uso desde 22/11 na calibração e na escolha do limiar da mata (baixados de 08/2023 a 03/2026; o servidor parou de responder em 21/11). Completado até 25/11/2026 e usado em 26/11 no [reteste da regra dos 4 dias](../pesquisa/calibracao.md#reteste-fora-da-amostra-2611); 44 dias de 2026 não existem no servidor |
| Incêndios individuais com área, duração, velocidade média da frente (km/dia) e cobertura do solo, de 2002 a 02/2024 | Global Fire Atlas, versão 20240409 (Andela e outros, 2019, atualizado para o MODIS coleção 6.1), pontos de ignição do [registro 11400062 do Zenodo](https://zenodo.org/records/11400062), recortados para Roraima por `scripts/calibracao/gfa_roraima.py` | CC BY 4.0 (conferida no registro em 26/11/2026); citar Andela e outros (2019) e o registro | usado em 26/11 como referência independente do Painel do Fogo ([estudo](../pesquisa/global-fire-atlas.md)); diário, não valida 3, 6 nem 12 h |
| Focos de calor de todos os satélites, com dias sem chuva e Risco de Fogo no ponto | INPE, BDQueimadas, WFS do TerraBrasilis (`terrabrasilis.dpi.inpe.br/queimadas/geoserver/ows`, camadas `dados_abertos:focos_<ano>_br_todosats`) | público, sem chave, CORS aberto; citar a fonte | baixado em 22/11 para a calibração (443 mil focos em RR, 2023 a 2026) |
| Corte raso datado: alertas do DETER e mapeamento anual do PRODES (desde 2018) | INPE, pelo serviço WFS público do TerraBrasilis (`deter-amz:deter_amz` e `prodes-legal-amz:yearly_deforestation`) | CC BY-SA 4.0 (página "Citações e licença de uso" do TerraBrasilis) | em uso desde 21/11; entra na grade de combustível publicada |
| Fogo ativo a cada 10 min | GOES-East, ABI L2 Fire/Hot Spot (FDCF), 2 km; buckets públicos da NOAA na AWS (`noaa-goes16` até 06/04/2025, `noaa-goes19` depois) | dado do governo dos EUA, público e sem conta | em uso desde 22/11 na validação de 6 e 12 h ([pesquisa](../pesquisa/satelites-de-fogo.md)) |
| Rios, pela área de drenagem, no estudo de barreiras | ANA, base hidrográfica, pelo WFS do BDQueimadas (INPE) | dado aberto federal; citar a fonte | usado em 22/11 no [estudo de barreiras](../pesquisa/barreiras.md) |
| Estradas com tipo de via e revestimento, no estudo de barreiras | OpenStreetMap, pela API Overpass (`scripts/baixar_estradas_osm.py`) | © OpenStreetMap, ODbL 1.0; nenhuma base derivada do OSM é publicada, só as razões medidas no estudo | usado em 22/11 no estudo de barreiras |
| Cicatrizes mensais de fogo | MapBiomas, Monitor do Fogo (Sentinel-2, 30 m, 2020 a 10/2026), exportado pelo Earth Engine (`scripts/gee/exportar_fogo_mensal.js`) | citar o MapBiomas | testado em 22/11 na calibração (última queima); não adotado |
| Incêndios passados, doze eventos de vitrine: a imagem de depois do fogo, em `reconstituicao/imagens/<id>.jpg` (recorte do Sentinel-2 L2A em falsa cor, B12, B8A e B4, a 20 m, da cena "depois" usada na cicatriz) e `imagens/indice.json` (data da cena e os quatro cantos de cada recorte) | Dados Copernicus Sentinel de 2024, 2025 e 2026, pelo índice STAC Earth Search (Element84), recortados por `scripts/reconstituicao/montar_imagens.py` | os do aviso legal do programa Copernicus (linha abaixo); a tela e o README trazem "Contém dados Copernicus Sentinel modificados (2024 a 2026)" | em uso desde 26/11, por baixo da simulação dos casos de destaque |
| Cicatriz por diferença de NBR (Sentinel-2 L2A, 20 m: bandas B8A e B12 e a camada SCL de nuvem) | Dados Copernicus Sentinel, pelo índice STAC Earth Search (Element84) do catálogo AWS Open Data; teste também no cubo `S2-16D-2` do Brazil Data Cube (INPE), cuja licença no STAC consta como "proprietary" e que não foi adotado | dados do programa Copernicus, de acesso livre, total e aberto: o [aviso legal](https://sentinels.copernicus.eu/documents/247904/690755/Sentinel_Data_Legal_Notice), lido em 26/11/2026, permite reprodução, distribuição, comunicação ao público e adaptação, e pede o aviso "Contains modified Copernicus Sentinel data [ano]" quando o dado foi modificado | triagem em 22/11 para a vitrine da reconstituição (`scripts/reconstituicao/triagem_sentinel.py`, [ADR 0006](../produto/decisoes/0006-reconstituicao-por-passagem.md)) |
| NDVI | MODIS MOD13Q1 v6.1 (250 m, 16 dias), pelo WTSS do Brazil Data Cube (INPE), sem chave | dado aberto da NASA | testado em 22/11 (cura do capim); não adotado |
| Vento, temperatura e umidade observados em Boa Vista | METAR de SBBV pelo IEM Mesonet (`mesonet.agron.iastate.edu/cgi-bin/request/asos.py?station=SBBV`) | público, sem chave, CORS aberto; citar "Iowa Environmental Mesonet" | avaliado em 22/11: viés do vento de cerca de -2,5 nós na seca ([pesquisa](../pesquisa/estacoes-roraima.md)) |
| Ocorrências de incêndio combatidas pelas brigadas federais (tempos de resposta, área, vegetação) | Ibama, SISFOGO ROI (`dadosabertos.ibama.gov.br/dataset/sisfogo-roi`) | CC Atribuição; o campo `NOME RESPONSAVEL` é pessoal e é descartado | avaliado em 21/11: validação da escala e narrativa, fora do código ([pesquisa](../pesquisa/ibama-sisfogo.md)) |
| Queimas prescritas e controladas por brigada e por ano | Ibama, Prevfogo: serviços ArcGIS em `sisfogo.ibama.gov.br/server/rest/services/` | público; totais anuais, sem posição de cada queima | avaliado em 21/11: só contexto ([pesquisa](../pesquisa/ibama-sisfogo.md)) |
| Focos de calor | NASA FIRMS | exige chave de API | não usado: o INPE atende sem chave |

Outras referências que a tela cita: o carbono do lavrado vem da faixa medida por Barbosa e Fearnside (2005), citada como literatura. Bibliotecas: MapLibre GL JS (BSD de 3 cláusulas), Vite e Vitest (MIT).

## Pendências de licença

Nenhuma destas fontes proíbe o uso; o que falta é a permissão escrita. O item 6.5 do regulamento pede que o time declare ter o direito de usar tudo o que submete.

| Fonte | O que falta | Caminho |
|---|---|---|
| SIGGARR (FEMARH-RR): localidades e rodovias em `public/dados/territorio/` | O portal é público e oferece download, mas não declara licença. A FEMARH é órgão estadual, fora do decreto federal de dados abertos | Pedir à FEMARH a confirmação, por escrito, de que o recorte pode ser redistribuído com crédito |
| Censipam, Painel do Fogo: consulta ao vivo e camadas de território | O FAQ documenta e orienta o uso do WFS, sem termos de licença | Perguntar ao contato institucional do painel, indicado na pergunta 27 do FAQ |
| Funai e ICMBio: limites de terras indígenas e de unidades de conservação | Os portais gov.br trazem no rodapé a licença CC BY-ND 3.0 (sem derivações) para o conteúdo do site. A leitura adotada é que as bases geográficas são dados abertos de livre utilização (Decreto 8.777/2016, art. 4º), e não "conteúdo do site" | Se a dúvida pesar, trocar o recorte simplificado pela consulta ao vivo ao WFS, sem redistribuir |
| MapBiomas | O rodapé do site indica uso público mediante referência e CC BY 4.0; as páginas de termos devolveram erro 404 em 22/11 | Conferir no navegador o texto de citação pedido e a licença da coleção 11 |
| IBGE, INPE (Programa Queimadas) e TOPODATA | As páginas de termos não abriram para leitura automática em 22/11 (403 ou página vazia) | Conferir no navegador; o uso com citação da fonte é a prática declarada dos três |
| Open-Meteo | A API gratuita é só para uso não comercial | A demo não tem assinatura nem anúncio. Se o produto virar serviço, contratar o plano pago ou trocar a fonte |

## Eventos de fogo do Censipam

O navegador consulta três camadas do Painel do Fogo dentro da caixa de Roraima e recebe GeoJSON:

| Camada | Conteúdo | Uso no Propaga |
|---|---|---|
| `mv_evento_filtro` | Polígono de cada evento, com status (1 = ativo, com detecção nas últimas 24 h; 2 = em observação), início, última detecção, dias de persistência, número de detecções e área em km² | Camada principal do mapa. A área do evento conta como já queimada |
| `mv_deteccoes_classificadas` | Agrupamentos de detecções de cada evento, com a idade em horas (`intervalo`) e a classe: 3 = poucas horas, 2 = até cerca de 12 h, 1 = até cerca de 24 h, 0 = mais antiga | As de classe 1 a 3 são a frente de fogo: é dela que a simulação parte |
| `mv_alertas_goes_novos_eventos` | Polígonos de possível novo evento vistos pelo GOES, com recorrência e confiança | Camada de atenção; também pode ser simulada |

- **Definições oficiais:** o resumo do FAQ do painel está em [painel-do-fogo-censipam.md](../pesquisa/painel-do-fogo-censipam.md). O status e a frente de 24 h conferem com o FAQ. A numeração das classes da frente (0 a 3) foi deduzida dos dados de 21/11/2026, comparando classe e `intervalo`.
- **Campos de lista** (município, terra indígena, unidade de conservação) chegam corrompidos no JSON (`[Ljava.lang.String;@...`) e são descartados. Para saber o que o evento atinge, é preciso cruzar com as camadas de limites do mesmo servidor.
- **Área de influência:** o polígono do evento é a área de influência das detecções, não a área queimada medida.
- **Cópia local:** a última resposta fica guardada no navegador. Se o servidor falhar, o app mostra essa cópia e avisa a hora.
- **Outras camadas do mesmo servidor, ainda não usadas:** quilombos, assentamentos, rodovias federais, áreas urbanizadas, brigadas e eventos extintos desde 2020.
- **Alternativa avaliada:** o INPE também publica eventos de fogo (`eventos/ativos/eventos_ativos.gpkg`), com tipo do evento e evolução diária, mas em GeoPackage de 17 MB e com um dia de atraso.

## Focos e previsão: lidos direto pelo navegador

- **Focos:** o navegador baixa o CSV diário do INPE de hoje e de ontem (dias em GMT, cerca de 2,7 MB cada) e fica só com os focos de Roraima. O arquivo traz vários satélites (NOAA-20, NOAA-21, GOES-19, AQUA, TERRA, METOP), com a hora de cada detecção.
- **Previsão:** a cada simulação o navegador pede ao Open-Meteo a hora atual e as 12 seguintes para o ponto escolhido, e a chuva diária dos últimos 30 dias.
- **Umidade do capim:** calculada da temperatura e da umidade do ar pela relação de McArthur (1966), `9,58 − 0,205·T + 0,138·UR`. A alternativa pelo déficit de pressão de vapor foi calibrada e errou mais ([calibração](../pesquisa/calibracao.md)).
- **Secura da mata:** pelos dias seguidos sem chuva do INPE, gravados em cada foco de calor, nos focos a até cerca de 11 km do ponto (WFS do TerraBrasilis, camada do mês, desde 26/11); sem foco perto ou sem resposta do INPE, contados na chuva diária do Open-Meteo (dia chuvoso acima de 3 mm). O usuário também pode escolher mata úmida ou seca.
- **O que a previsão não dá:** a cura do capim, fixa em 95% (estação seca).

## Combustível: como é gerado

O script `scripts/preparar_combustivel.py` (requer `rasterio`, `numpy` e `pillow`) lê o GeoTIFF do MapBiomas em `MAPBIOMAS-EXPORT/`, exportado pelo autor no Google Earth Engine com o toolkit oficial e mantido fora do git, e nove blocos do WorldCover direto do repositório público. Onde o MapBiomas tem dado (o Brasil), vale o MapBiomas; no resto, o WorldCover. Por cima, a floresta cortada nos últimos 24 meses (DETER e PRODES, por `scripts/preparar_desmatamento.py`) vira a classe "derrubada recente". Ele grava a grade em `public/dados/combustivel/`: 324 blocos PNG de 500 × 500 células, um `meta.json` e uma imagem colorida para o mapa.

- **Grade:** de 66°O a 57°O e de 6°N a 3°S, com células de 0,001 grau (cerca de 111 m). Cobre Roraima inteira e uma faixa dos vizinhos, então o fogo não para artificialmente na fronteira.
- **Regra da célula:** vale a classe mais frequente entre os 9 pixels amostrados. Exceção: com um terço ou mais de água, a célula vira barreira, para não perder rios mais estreitos que a célula.

| Classe de combustível | MapBiomas (no Brasil) | WorldCover (fora do Brasil) |
|---|---|---|
| Lavrado | Formação campestre, formação savânica | Campo, arbustiva |
| Floresta | Formação florestal, floresta alagável, silvicultura | Cobertura arbórea, mangue |
| Pasto | Pastagem, mosaico de usos, soja, outras lavouras, dendê | Agricultura |
| Campo úmido (por ora queima como lavrado) | Campo alagado e área pantanosa | Área úmida herbácea |
| Não queima | Rio e lago, área urbana, afloramento rochoso, mineração, aquicultura, outras áreas não vegetadas | Água, área construída, solo exposto |

Proporção na grade inteira, antes da derrubada recente: 88,3% floresta, 6,4% lavrado, 2,3% não queima, 1,7% campo úmido, 1,3% pasto. O MapBiomas cobre 22% da grade, que é a parte brasileira.

**Limitações conhecidas:**

- A formação savânica (savana com árvores) queima como campo aberto. A literatura sugere reduzir a velocidade onde há árvores.
- Lavoura de soja entra como pasto. Em novembro pode estar recém-plantada e mal queimar.
- Estradas, aceiros e igarapés estreitos não aparecem numa célula de 111 m.
- Há uma costura na fronteira: de um lado MapBiomas de 2025, do outro WorldCover de 2021, com legendas diferentes.

Toda fonte usada na demo é citada no README e na tela ("Como funciona", em "De onde vêm os dados").

## Como baixar de novo as camadas-base (fora do git)

Alguns scripts leem arquivos de `dados/brutos/`, que não vão ao repositório. Para reproduzir:

| Arquivo | Script | Origem |
|---|---|---|
| `dados/brutos/siggarr/localidades.geojson` e `rodovias.geojson` | `scripts/baixar_camadas_base.py` | portal público do SIGGARR (FEMARH-RR), `https://siggarr.femarh.rr.gov.br/index.php?r=dados&c=<camada>.geojson`, o mesmo arquivo do botão de download de cada camada |
| `dados/brutos/hidrografia/hidrografia_rr.geojson` | `scripts/baixar_camadas_base.py` | base hidrográfica da ANA pelo WFS público do BDQueimadas (INPE), camada `bdqueimadas:hidrografia`, recorte de Roraima |
| `dados/brutos/osm/estradas_rr.json` | `scripts/baixar_estradas_osm.py` | OpenStreetMap (ODbL), pela API Overpass; usado só no estudo de barreiras |
| `dados/brutos/inpe/` (dias sem chuva e Risco de Fogo) | `scripts/baixar_risco_fogo.py` | Programa Queimadas, INPE |
| `dados/brutos/inpe_focos/` (focos de todos os satélites em Roraima) | `scripts/baixar_focos_inpe.py` | BDQueimadas, INPE, pelo WFS do TerraBrasilis |

## Números citados no vídeo e na submissão

| Número | Fonte | Acesso | Observação |
|---|---|---|---|
| 2.090.066 ha queimados em Roraima em 2024, 204% acima da média anual de 1985 a 2024 (688.375 ha), quinto estado em área queimada | MapBiomas, Relatório Anual do Fogo 2024 (RAF 2024, versão de 24/06/2025), tabela de área queimada por estado, p. 53; o texto da p. 51 repete os 204%: https://brasil.mapbiomas.org/wp-content/uploads/sites/4/2025/06/RAF2024_24.06.2025_v2.pdf | 23/11/2026 | Fonte primária, lida no PDF. É o número usado na narração ("três vezes a média histórica") |
| 2.517.096 ha em Roraima em 2024, 66% acima de 2023, a maior área em seis anos | Portal Amazônia, 28/02/2025, que atribui o dado ao Monitor do Fogo do MapBiomas: https://portalamazonia.com/meio-ambiente/roraima-recorde-focos-de-calor-2024/ | 23/11/2026 | Fonte secundária, de outro produto do MapBiomas (mensal, com outro método), e por isso diferente do relatório anual. Não usado na narração |
| 5.358 focos de calor em Roraima em 2024, o maior número desde 1998 | A mesma reportagem, que atribui o dado ao INPE | 23/11/2026 | Não usado na narração; fica como apoio |
