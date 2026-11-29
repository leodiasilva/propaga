# Fontes de referência: o que cada uma oferece ao Propaga

> **Notas de trabalho.** O levantamento bibliográfico foi feito com assistência de IA: a primeira pessoa ("li", "abri") e as siglas de confirmação indicam o que o agente abriu e leu. O autor revisou as conclusões que entraram no produto, não cada fonte.

Pesquisa de 21/11/2026 em três portais e num artigo indicados pelo autor. Tudo o que está marcado como "testado" foi consultado de verdade nesta data, com resposta conferida.

## 1. O que muda no Propaga, por prioridade

| # | Melhoria | Fonte | Situação do acesso | Efeito |
|---|---|---|---|---|
| 1 | **Relevo e declividade** | TOPODATA (INPE), no Brazil Data Cube | Testado: GeoTIFF otimizado, aberto ao navegador, licença CC BY 4.0 | Fecha o único item do MVP que falta. Regra já levantada: a velocidade dobra a cada 10° de aclive |
| 2 | **Cura do capim medida por satélite** | Série de NDVI por ponto (serviço WTSS do Brazil Data Cube) | Testado: responde em JSON, aberto ao navegador, sem chave | Troca a cura fixa de 95% por um valor do lugar e da época. É o parâmetro de maior efeito no lavrado |
| 3 | **Mata úmida ou seca vinda de dado** | Dias sem chuva (INPE) ou chuva dos últimos dias (Open-Meteo) | INPE: arquivo NetCDF diário, aberto. Open-Meteo: já usado | Troca a escolha manual por uma estimativa |
| 4 | **Validação com cicatriz de fogo** | Monitor do Fogo (MapBiomas), mensal, Sentinel-2 | Só pelo Google Earth Engine: o link direto documentado na página devolve erro 403 | Compara a projeção com a área realmente queimada, e não só com a área de influência do Censipam |
| 5 | **Classe do MapBiomas no ponto** | Serviço WLTS do Brazil Data Cube, coleção `mapbiomas-v11` | Testado: responde por ponto, aberto ao navegador | Mostra a classe oficial de 2025 no ponto de ignição, sem depender da exportação pelo Earth Engine |
| 6 | **Risco de fogo previsto** | INPE, modelo de risco de fogo 2.2 | Aberto: GeoTIFF para hoje e os próximos 3 dias | Camada de contexto: onde o fogo tende a continuar |

## 2. Brazil Data Cube (INPE)

Endereço: [data.inpe.br/bdc](https://data.inpe.br/bdc/). Plataforma do INPE com imagens de satélite organizadas como cubos de dados. Três serviços interessam, todos abertos ao navegador e sem chave:

| Serviço | O que faz | Teste feito |
|---|---|---|
| STAC (`/bdc/stac/v1`) | Catálogo com 80 coleções de imagens e produtos | Listagem completa |
| WTSS (`/bdc/wtss/v4`) | Série temporal de um índice num ponto | NDVI do Sentinel-2 num ponto do lavrado, de junho a outubro de 2026 |
| WLTS (`/bdc/wlts/v1`) | Trajetória de uso do solo num ponto, em várias bases | MapBiomas 11 no mesmo ponto: "Campo Alagado e Área Pantanosa" em 2024 e 2025 |

**Coleções úteis do catálogo:**

| Coleção | Conteúdo | Uso |
|---|---|---|
| `topodata-1` | Relevo do Brasil a 30 m, derivado do SRTM: altitude (ZN), declividade (SN), orientação da vertente (ON), forma do terreno e outras 12 camadas | Declividade e direção da encosta |
| `S2-16D-2` | Cubo do Sentinel-2 a cada 16 dias, com NDVI, até 16/11/2026 | Cura do capim; cicatriz de fogo |
| `mod13q1-6.1`, `myd13q1-6.1` | NDVI do MODIS a cada 16 dias, desde 2000 | Série longa de cura |
| `prec_merge_daily-1` | Chuva diária na América do Sul (MERGE), até ontem | Dias sem chuva |
| `samet_hourly-1` | Temperatura horária | Alternativa ao Open-Meteo |
| `GOES19-L2-CMI-1` | Imagens do GOES-19 | Contexto visual |

**Bases de uso do solo no WLTS:** `mapbiomas-v11`, `terraclass_amazonia`, `lapig_areas_pastagem`, `prodes_amazonia_legal`, `deter_amazonia_legal`, `ibge_cobertura_uso_terra` e outras sete.

**Limitações:**

- O TOPODATA cobre só o Brasil. Do outro lado da fronteira não há dado; lá a declividade fica como zero ou vem do Copernicus.
- O cubo de NDVI tem atraso: a composição mais nova no teste era de 16/10, mais de um mês antes.
- Converter NDVI em grau de cura precisa de uma regra publicada e calibrada. Ainda não temos; é pesquisa a fazer antes de implementar.
- O WLTS responde por ponto, não devolve o mapa inteiro. Não substitui a grade de combustível.

## 3. Programa Queimadas (INPE)

Endereço: [data.inpe.br/queimadas/portal](https://data.inpe.br/queimadas/portal/). O rodapé declara "Dados Abertos para Uso Público".

| Produto | Formato e frequência | Uso no Propaga |
|---|---|---|
| Focos de calor | CSV a cada 10 minutos, diário, mensal e anual | Já usado (camada opcional) |
| Eventos de fogo | KML e GeoPackage, a cada hora. Trazem frentes, estimativa de área queimada, duração e uso do solo. O portal avisa: "produto em fase de validação, maturidade Provisório" | Avaliado e preterido em favor do Censipam; serve de segunda fonte para a classificação incêndio ou queima |
| Número de dias sem chuva | NetCDF diário (`INPE_FireRiskModel_2.2_NDWR_AAAAMMDD.nc`) | Umidade da mata |
| Risco de fogo observado | NetCDF diário | Contexto |
| Risco de fogo previsto | GeoTIFF para hoje e os 3 dias seguintes (`RF.PREV.T0.tif` a `T3.tif`) | Contexto |
| Área queimada AQ1km | GeoTIFF e shapefile mensais, 1 km, até outubro de 2026 | Validação grosseira |
| Cicatrizes a 30 m | Pastas anuais de 2021 a 2025 em `area_queimada/AQ30m/cicatriz/` | Validação fina; ainda não abrimos os arquivos |
| Geoserviços OGC | WMS e WFS com municípios, rodovias, hidrografia, terras indígenas, unidades de conservação, assentamentos | Segunda fonte para "o que está no caminho" |

O NetCDF não é lido direto pelo navegador: exigiria um script de preparação, como o do combustível.

## 4. Monitor do Fogo (MapBiomas)

Endereço: [brasil.mapbiomas.org/.../monitor-do-fogo](https://brasil.mapbiomas.org/iniciativas-e-produtos/fogo/monitor-do-fogo/).

- **O que é:** mapa mensal de cicatrizes de fogo no Brasil, desde 2019, a partir de mosaicos mensais do Sentinel-2. Pixel 1 = queimou naquele mês.
- **Método:** classificação por aprendizado profundo, por bioma. O mosaico usa o menor valor de NBR do mês. Só classifica dentro de um buffer de 5 km em torno dos focos de calor do INPE.
- **Acesso:** plataforma interativa, Google Earth Engine (asset `projects/mapbiomas-public/assets/brazil/fire/monitor/mapbiomas_fire_monthly_burned_v1`) e um link direto no Google Cloud Storage.
- **Teste:** o link direto documentado na própria página devolve erro 403, igual ao da cobertura do solo. Na prática, só o Earth Engine funciona.
- **Publicações na página:** Relatório Anual do Fogo 2024 e 2025, nota técnica sobre fogo em pastagem (2024) e o documento do método (ATBD). Não lidos ainda.

**Exportação feita em 21/11/2026:** o script `scripts/gee/exportar_fogo_mensal.js` foi rodado na conta do autor no Earth Engine e gera um GeoTIFF por ano, de 2020 a 2026, para a pasta `MAPBIOMAS-EXPORT` do Google Drive. Cada pixel guarda em bits os meses em que queimou. A coleção tinha 94 imagens mensais, de janeiro de 2019 a outubro de 2026.

**Uso no Propaga:** é a melhor verdade de campo para a validação, porque mede área queimada, e não área de influência. A resolução mensal limita: serve para conferir a extensão final de um evento, não o avanço em horas. Para o avanço em horas continua valendo a camada de evolução por passagem de satélite do Censipam.

## 5. Artigo: tipificação do uso do fogo com eventos do Painel do Fogo

Mojica, Belloli, Herrmann, Cano e Silva (2026). *Predição e tipificação do uso do fogo na região da Amazônia Legal no Brasil: estudo com base nos eventos detectados pelo Painel do Fogo.* Preprint SciELO, [doi.org/10.1590/SciELOPreprints.14897](https://doi.org/10.1590/SciELOPreprints.14897). Lido o texto completo. É preprint: não passou por revisão por pares.

| Ponto | O que o artigo diz |
|---|---|
| Pergunta | Dá para dizer, só pelos atributos do evento do Painel do Fogo, se o fogo é combate a incêndio, queima prescrita ou queima controlada? |
| Dados | 1.264 ocorrências do ICMBio em 2023 com coordenadas (61% combate, 21% prescrita, 18% controlada), cruzadas com os eventos do Censipam. 740 eventos coincidiram |
| Atributos | Área, persistência em dias, número de detecções, áreas de terra pública, privada, indígena e de unidade de conservação, biomassa, cobertura de árvores, desmatamento (DETER) |
| Resultado | Floresta aleatória (Random Forest): 76% de acurácia no teste (111 casos). Combate: precisão 0,90. Queima controlada foi a mais difícil de separar |
| O que pesa | Mais detecções, mais área e mais dias empurram para "combate". Biomassa e cobertura de árvores ajudam a separar as classes |
| Limite | Amostra pequena; em Roraima houve poucos acionamentos; os autores pedem mais dados de ocorrência com coordenadas |

**O que aproveitar:**

1. **Nem todo evento é incêndio.** Parte dos eventos do painel é queima prescrita ou controlada, feita de propósito. O Propaga não deve tratar todo evento como emergência: vale um aviso na tela e, no futuro, uma indicação do tipo provável.
2. **Vocabulário legal.** A Lei 14.944/2024 (Manejo Integrado do Fogo) distingue incêndio florestal, queima controlada e queima prescrita. Usar esses termos no vídeo e na descrição reforça o enquadramento na trilha.
3. **Persistência e número de detecções indicam gravidade.** Os dois campos já vêm na camada de eventos que lemos; dá para ordenar os eventos por eles.
4. **Mesma dificuldade nossa:** o cruzamento com ocorrências de campo esbarra em registros sem coordenadas. Isso sustenta, no argumento de impacto, a importância de registrar o combate com posição.

Não aproveitar: os números de "redução de área" por estado. O texto os apresenta de forma confusa, e a metodologia não sustenta relação de causa.

## 6. O que não foi feito

- Não li o ATBD do Monitor do Fogo nem os Relatórios Anuais do Fogo.
- Não abri os arquivos de cicatriz a 30 m do INPE nem os NetCDF de dias sem chuva.
- Não confirmei a licença dos dados do Programa Queimadas além da frase "Dados Abertos para Uso Público" do rodapé.
- Não há ainda uma regra publicada escolhida para converter NDVI em grau de cura.
