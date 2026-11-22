# Fontes de dados

Só dados **públicos ou sintéticos**. Nenhum dado de incidente real de órgão público (regra do regulamento e do projeto). Confirme os termos de acesso de cada fonte antes de usá-la e preencha a coluna de termos.

| Uso | Fonte | Termos de uso e atribuição | Situação |
|---|---|---|---|
| Limite estadual de Roraima (`public/dados/roraima.geojson`) | IBGE, API de malhas (`/api/v3/malhas/estados/14`, qualidade intermediária) | dado público do IBGE; citar a fonte | em uso |
| Mapa-base | OpenFreeMap (estilo Positron), com dados OpenStreetMap | sem chave; atribuição exibida no mapa; confirmar limites de uso | em uso |
| Eventos de fogo, frentes de fogo e alertas de possível novo evento | Censipam, Painel do Fogo: serviço WFS em `panorama.sipam.gov.br/geoserver/painel_do_fogo/ows` | público, sem chave, com acesso liberado para navegador (CORS); o FAQ do painel documenta o serviço; confirmar a licença de reuso | em uso (fonte principal de fogo ativo) |
| Focos de calor | NASA FIRMS | exige chave de API | não usado: o INPE atende sem chave |
| Focos de calor (camada opcional, desligada por padrão) | INPE, Programa Queimadas: CSV diário em `dataserver-coids.inpe.br/queimadas/queimadas/focos/csv/diario/Brasil/` | dado público, sem chave, com acesso liberado para navegador (CORS); citar a fonte; confirmar a licença de reuso | em uso |
| Vento, temperatura e umidade do ar por hora (13 horas) | Open-Meteo, API de previsão | gratuito para uso não comercial, sem chave, CC BY 4.0; confirmar o limite de chamadas | em uso |
| Cobertura do solo fora do Brasil, convertida em classes de combustível | ESA WorldCover 2021 v200, 10 m | CC BY 4.0; atribuição "© ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium" | em uso |
| Cobertura e uso da terra no Brasil, convertida em classes de combustível | MapBiomas, coleção 11, ano 2025, 30 m. Exportado pelo dono no Google Earth Engine (toolkit oficial) para `MAPBIOMAS-EXPORT/`, fora do git | citar "Projeto MapBiomas, Coleção 11 da Série Anual de Mapas de Cobertura e Uso da Terra do Brasil"; confirmar a licença (o acesso direto aos arquivos devolve erro 403) | em uso desde 21/11 |
| Corte raso datado: alertas do DETER e mapeamento anual do PRODES (desde 2018) | INPE, pelo serviço WFS público do TerraBrasilis (`deter-amz:deter_amz` e `prodes-legal-amz:yearly_deforestation`) | dados públicos do INPE; citar a fonte | em uso desde 21/11 |
| Relevo e declividade | TOPODATA (INPE), 30 m, no Brazil Data Cube: `data.inpe.br/bdc/data/topodata/` | CC BY 4.0; GeoTIFF otimizado, aberto ao navegador; só cobre o Brasil | em uso desde 21/11 ([pesquisa](../pesquisa/fontes-de-referencia.md)) |
| Ocorrências de incêndio combatidas pelas brigadas federais (tempos de resposta, área, vegetação) | Ibama, SISFOGO ROI (`dadosabertos.ibama.gov.br/dataset/sisfogo-roi`) | CC Atribuição; o campo `NOME RESPONSAVEL` é pessoal e é descartado | avaliado em 21/11: validação da escala e narrativa, fora do código ([pesquisa](../pesquisa/ibama-sisfogo.md)) |
| Queimas prescritas e controladas por brigada e por ano | Ibama, Prevfogo: serviços ArcGIS em `sisfogo.ibama.gov.br/server/rest/services/` | público; totais anuais, sem posição de cada queima | avaliado em 21/11: só contexto ([pesquisa](../pesquisa/ibama-sisfogo.md)) |
| Terras indígenas e unidades de conservação (`public/dados/territorio/`) | Funai, ICMBio e MMA/CNUC, pelo serviço WFS do Painel do Fogo (Censipam) | dados públicos; citar as fontes | em uso desde 21/11 |
| Localidades e rodovias, inclusive vicinais (`public/dados/territorio/`) | SIGGARR (FEMARH); localidades com fonte IBGE e FAB | portal público com download; confirmar a licença com a FEMARH | em uso desde 21/11 |
| Dias seguidos sem chuva e Risco de Fogo, diários | INPE, Programa Queimadas: NetCDF em `dataserver-coids.inpe.br/queimadas/queimadas/riscofogo_meteorologia/observado/`, recortado para Roraima por `scripts/baixar_risco_fogo.py`, fora do git | dado público do INPE; citar a fonte | em uso desde 22/11 na calibração e na escolha do limiar da mata (baixados de 08/2023 a 03/2026; o servidor parou de responder em 21/11) |
| Chuva diária dos últimos 30 dias, para os dias sem chuva no navegador | Open-Meteo, API de previsão (`past_days`) | os mesmos termos da previsão | em uso desde 22/11 |
| População por célula de 200 m e 1 km | IBGE, Grade Estatística do Censo 2022 (`geoftp.ibge.gov.br/recortes_para_fins_estatisticos/grade_estatistica/censo_2022/`) | uso livre com citação | em uso desde 22/11 ([pesquisa](../pesquisa/infraestrutura-no-caminho.md)) |
| Escolas (nome e coordenada) | IBGE, CNEFE 2022, espécie "estabelecimento de ensino" (`ftp.ibge.gov.br/Cadastro_Nacional_de_Enderecos_para_Fins_Estatisticos/`) | uso livre com citação; substitui o Catálogo de Escolas do INEP, que bloqueia acesso automatizado | em uso desde 22/11 |
| Unidades de saúde (nome e tipo) | Ministério da Saúde, CNES, API de dados abertos (`apidadosabertos.saude.gov.br/cnes/estabelecimentos?codigo_uf=14`) | dado aberto; só estabelecimentos de atendimento ao público | em uso desde 22/11 |
| Linhas de transmissão | EPE, Webmap EPE, "Linhas de Transmissão - Base Existente" (base ANEEL e ONS) | dado público; o SIGEL da ANEEL estava fora do ar em 22/11 | em uso desde 22/11 |
| Focos de calor de todos os satélites, com dias sem chuva e Risco de Fogo no ponto | INPE, BDQueimadas, WFS do TerraBrasilis (`terrabrasilis.dpi.inpe.br/queimadas/geoserver/ows`, camadas `dados_abertos:focos_<ano>_br_todosats`) | público, sem chave, CORS aberto; citar a fonte | baixado em 22/11 para a calibração (443 mil focos em RR, 2023 a 2026) |
| Fogo ativo a cada 10 min | GOES-East, ABI L2 Fire/Hot Spot (FDCF), 2 km; buckets públicos da NOAA na AWS (`noaa-goes16` até 06/04/2025, `noaa-goes19` depois) | público, sem conta | em uso desde 22/11 na validação de 6 e 12 h ([pesquisa](../pesquisa/satelites-de-fogo.md)) |
| Cicatrizes mensais de fogo | MapBiomas, Monitor do Fogo (Sentinel-2, 30 m, 2020 a 10/2026), exportado pelo Earth Engine (`scripts/gee/exportar_fogo_mensal.js`) | citar o MapBiomas | testado em 22/11 na calibração (última queima); não adotado |
| NDVI | MODIS MOD13Q1 v6.1 (250 m, 16 dias), pelo WTSS do Brazil Data Cube (INPE), sem chave | dado aberto da NASA | testado em 22/11 (cura do capim); não adotado |
| Vento, temperatura e umidade observados em Boa Vista | METAR de SBBV pelo IEM Mesonet (`mesonet.agron.iastate.edu/cgi-bin/request/asos.py?station=SBBV`) | público, sem chave, CORS aberto; citar "Iowa Environmental Mesonet" | avaliado em 22/11: viés do vento de cerca de -2,5 nós na seca ([pesquisa](../pesquisa/estacoes-roraima.md)) |
| Evento passado real para a validação | a definir | a confirmar | previsto |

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
- **Outras camadas do mesmo servidor, ainda não usadas:** terras indígenas (Funai), unidades de conservação, quilombos, assentamentos, rodovias federais, áreas urbanizadas, brigadas, tabela de detecções por passagem de satélite e eventos extintos desde 2020.
- **Alternativa avaliada:** o INPE também publica eventos de fogo (`eventos/ativos/eventos_ativos.gpkg`), com tipo do evento e evolução diária, mas em GeoPackage de 17 MB e com um dia de atraso.

## Focos e previsão: lidos direto pelo navegador

- **Focos:** o navegador baixa o CSV diário do INPE de hoje e de ontem (dias em GMT, cerca de 2,7 MB cada) e fica só com os focos de Roraima. O arquivo traz vários satélites (NOAA-20, NOAA-21, GOES-19, AQUA, TERRA, METOP), com a hora de cada detecção.
- **Previsão:** a cada simulação o navegador pede ao Open-Meteo a hora atual e as 12 seguintes para o ponto escolhido.
- **Umidade do capim:** calculada da temperatura e da umidade do ar pela relação de McArthur (1966), `9,58 − 0,205·T + 0,138·UR`. Provisória: conferir no artigo e calibrar para o lavrado.
- **O que a previsão não dá:** a cura do capim (fixa em 95%, estação seca) e a umidade da serrapilheira (o usuário escolhe mata úmida ou seca).

## Combustível: como é gerado

O script `scripts/preparar_combustivel.py` (requer `rasterio`, `numpy` e `pillow`) lê o GeoTIFF do MapBiomas em `MAPBIOMAS-EXPORT/` e nove blocos do WorldCover direto do repositório público. Onde o MapBiomas tem dado (o Brasil), vale o MapBiomas; no resto, o WorldCover. Ele grava a grade em `public/dados/combustivel/`: 324 blocos PNG de 500 × 500 células, um `meta.json` e uma imagem colorida para o mapa. Ao todo são 3,3 MB.

- **Grade:** de 66°O a 57°O e de 6°N a 3°S, com células de 0,001 grau (cerca de 111 m). Cobre Roraima inteira e uma faixa dos vizinhos, então o fogo não para artificialmente na fronteira.
- **Regra da célula:** vale a classe mais frequente entre os 9 pixels amostrados. Exceção: com um terço ou mais de água, a célula vira barreira, para não perder rios mais estreitos que a célula.

| Classe de combustível | MapBiomas (no Brasil) | WorldCover (fora do Brasil) |
|---|---|---|
| Lavrado | Formação campestre, formação savânica | Campo, arbustiva |
| Floresta | Formação florestal, floresta alagável, silvicultura | Cobertura arbórea, mangue |
| Pasto | Pastagem, mosaico de usos, soja, outras lavouras, dendê | Agricultura |
| Campo úmido (por ora queima como lavrado) | Campo alagado e área pantanosa | Área úmida herbácea |
| Não queima | Rio e lago, área urbana, afloramento rochoso, mineração, aquicultura, outras áreas não vegetadas | Água, área construída, solo exposto |

Proporção na grade inteira: 88,3% floresta, 6,4% lavrado, 2,3% não queima, 1,7% campo úmido, 1,3% pasto. O MapBiomas cobre 22% da grade, que é a parte brasileira.

**Limitações conhecidas:**

- A formação savânica (savana com árvores) queima como campo aberto. A literatura sugere reduzir a velocidade onde há árvores; fica para a calibração.
- Lavoura de soja entra como pasto. Em novembro pode estar recém-plantada e mal queimar.
- Estradas, aceiros e igarapés estreitos não aparecem numa célula de 111 m.
- Há uma costura na fronteira: de um lado MapBiomas de 2025, do outro WorldCover de 2021, com legendas diferentes.

Toda fonte usada na demo deve ser citada no README e na tela, quando os termos exigirem atribuição.
