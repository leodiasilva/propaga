# Referências

Todas as fontes do Propaga num lugar só: as regras do concurso, os dados, a literatura que está no motor e na tela, a bibliografia completa da pesquisa, o software e as ferramentas. Reunido em 27/11/2026.

## Concurso

- Hack Brasil 2026. Regulamento, versão de 27/11/2026. <https://hackbrasil.com/regulamento>.

## Dados

Só dados públicos, a maior parte com licença aberta. A tabela completa, com a licença, a atribuição pedida e o que ainda falta confirmar de cada fonte, está em [dados/fontes.md](dados/fontes.md).

| Fonte | Para quê |
|---|---|
| Censipam, Painel do Fogo (WFS e WMS) | Eventos, frentes e alertas de fogo ao vivo; focos fora dos eventos; imagem Sentinel-2 recente; passagens dos incêndios passados; casos da calibração; limites de terras indígenas e de unidades de conservação |
| INPE, Programa Queimadas e BDQueimadas (TerraBrasilis) | Focos de calor, dias sem chuva e Risco de Fogo |
| INPE, DETER e PRODES (TerraBrasilis) | Derrubada recente na grade de combustível (CC BY-SA 4.0) |
| INPE, TOPODATA (Brazil Data Cube) | Relevo do cálculo |
| Projeto MapBiomas, coleção 11 | Cobertura e uso da terra no Brasil; Monitor do Fogo e Relatório Anual do Fogo 2024 |
| ESA WorldCover 2021 (CC BY 4.0) | Cobertura da terra fora do Brasil |
| Open-Meteo (CC BY 4.0), previsão e arquivo ERA5 | Vento, temperatura, umidade e chuva, ao vivo e da época |
| IBGE: Grade Estatística e CNEFE do Censo 2022, malhas | População, escolas e limite estadual |
| Ministério da Saúde, CNES | Unidades de saúde |
| EPE, Webmap | Linhas de transmissão |
| Funai, ICMBio e MMA/CNUC | Terras indígenas e unidades de conservação |
| SIGGARR, FEMARH-RR | Localidades, rodovias e vicinais |
| Copernicus Sentinel-2 (Earth Search, AWS Open Data) | Cicatrizes e imagens de depois do fogo dos incêndios passados |
| NOAA, GOES-East (AWS Open Data) | Fogo ativo a cada 10 minutos, na validação de 6 e 12 h |
| Global Fire Atlas (Zenodo 11400062, CC BY 4.0) | Referência independente do Painel do Fogo |
| Mapzen Terrain Tiles (AWS Open Data): SRTM e GMTED2010 (USGS), ETOPO1 (NOAA) | Relevo sombreado do mapa |
| OpenFreeMap, com dados © OpenStreetMap (ODbL) | Mapa-base |
| OpenStreetMap (Overpass), ANA (base hidrográfica), Ibama (SISFOGO), IEM Mesonet (METAR de Boa Vista), MODIS MOD13Q1 | Estudos de pesquisa, fora da demo |

## Literatura que está no motor e na tela

Cada obra abaixo dá uma equação, um parâmetro ou um número que o Propaga usa ou mostra. As equações do motor foram conferidas em fontes abertas da própria CSIRO e do Serviço Florestal do Canadá (o guia de Cruz e outros, 2015, o código do CSIRO Spark, os boletins PyroPage e o pacote cffdrs), não nos artigos originais, que são pagos; o detalhe está em [artigos-cientificos.md](pesquisa/artigos-cientificos.md), seção 5.

| Obra | Onde entra |
|---|---|
| Cheney, N. P.; Gould, J. S.; Catchpole, W. R. (1998). Prediction of fire spread in grasslands. *International Journal of Wildland Fire* 8(1): 1-13. DOI [10.1071/WF9980001](https://doi.org/10.1071/WF9980001) | Taxa de propagação no capim (lavrado, pasto, campo úmido, derrubada recente): `src/motor/taxa.js`, `src/motor/parametros.js`. Artigo não aberto: as equações de vento, umidade e cura foram conferidas no guia de Cruz e outros (2015), equações 3.5, 3.6, 3.7 e 3.9, em 29/11/2026 |
| Cruz, M. G.; Gould, J. S.; Alexander, M. E.; Sullivan, A. L.; McCaw, W. L.; Matthews, S. (2015). *A guide to rate of fire spread models for Australian vegetation*. CSIRO Land and Water e AFAC, 125 p. <https://research.csiro.au/firemodelsguide> | Fonte aberta em que as equações do capim e da umidade foram conferidas (p. 28 a 30). Traz também a função de cura mais nova (equação 3.10), que o Propaga não adota |
| McArthur, A. G. (1960). *Fire danger rating tables for annual grasslands*. Forestry and Timber Bureau, Canberra; posta em equação por Cheney, N. P.; Gould, J. S.; Hutchings, P. T. (1989), *Prediction of fire spread in grassland*, CSIRO National Bushfire Research Unit. Dá a umidade do capim, `9,58 − 0,205·T + 0,138·UR`. As fontes da CSIRO divergem na origem: o boletim PyroPage 19 dá a tabela de 1960, e o guia de Cruz e outros (2015, equação 3.8) e o CSIRO Spark dão o gráfico de McArthur (1966), *Weather and grassland fire behaviour*, Leaflet 100. A equação é a mesma nas três; o detalhe está em [artigos-cientificos.md](pesquisa/artigos-cientificos.md) | Umidade do capim: `src/clima.js` |
| Noble, I. R.; Bary, G. A. V.; Gill, A. M. (1980). McArthur's fire-danger meters expressed as equations. *Australian Journal of Ecology* 5: 201-203 | Forma em equação do efeito do aclive de McArthur (1967): `src/motor/taxa.js` |
| McArthur, A. G. (1967). *Fire behaviour in eucalypt forests*. Forestry and Timber Bureau Leaflet 107 | Efeito da declividade: `src/motor/taxa.js` |
| Forestry Canada Fire Danger Group (1992). *Development and structure of the Canadian Forest Fire Behavior Prediction System*. Relatório ST-X-3; equação lida no código do pacote cffdrs, do Serviço Florestal do Canadá | Razão comprimento/largura da elipse no capim (combustível O-1): `src/motor/parametros.js` |
| Ray, D.; Nepstad, D.; Moutinho, P. (2005). Micrometeorological and canopy controls of fire susceptibility in a forested Amazon landscape. *Ecological Applications* 15(5): 1664-1678 | Limiar de 23% de umidade da serrapilheira, acima do qual a mata não queima: `src/motor/parametros.js` |
| Sullivan, A. L.; Sharples, J. J.; Matthews, S.; Plucinski, M. P. (2014). A downslope fire spread correction factor based on landscape-scale fire behaviour. *Environmental Modelling & Software* 62: 153-163 | Correção da declividade na descida: `src/motor/taxa.js` |
| Finney, M. A. (2002). Método do "minimum travel time" | Hora de chegada por caminho mínimo: `src/motor/propagacao.js` |
| Simard (1968). Umidade de equilíbrio do combustível morto fino | Calibração: `scripts/calibracao/lib.mjs` |
| Barbosa, R. I.; Fearnside, P. M. (2005). Above-ground biomass and the fate of carbon after burning in the savannas of Roraima, Brazilian Amazonia. *Forest Ecology and Management* 216(1-3): 295-316. DOI [10.1016/j.foreco.2005.05.042](https://doi.org/10.1016/j.foreco.2005.05.042) | Carbono do lavrado em risco: `src/impacto.js` |
| Barbosa, R. I.; Fearnside, P. M. (2000). As lições do fogo. *Ciência Hoje* 27(157) | Floresta primária queimada em Roraima em 1998 (README) |
| Setzer, A.; Sismanoglu, R.; Santos, J. (2019). *Método do cálculo do Risco de Fogo*, versão 11. INPE. [PDF](http://mtc-m21c.sid.inpe.br/col/sid.inpe.br/mtc-m21c/2019/11.21.11.03/doc/publicacao.pdf) | Dias sem chuva do INPE, que dão a secura da mata |
| Schroeder, W.; Oliva, P.; Giglio, L.; Csiszar, I. A. (2014). The New VIIRS 375 m active fire detection data product. *Remote Sensing of Environment* 143: 85-96. DOI [10.1016/j.rse.2013.12.008](https://doi.org/10.1016/j.rse.2013.12.008) | Resolução dos focos do VIIRS e piso de medida do satélite |
| Andela, N. et al. (2019). The Global Fire Atlas of individual fire size, duration, speed and direction. *Earth System Science Data* 11: 529-552. DOI [10.5194/essd-11-529-2019](https://doi.org/10.5194/essd-11-529-2019) | Comparação independente ([estudo](pesquisa/global-fire-atlas.md)) |
| Fonseca, M. G. et al. (2017). Climatic and anthropogenic drivers of northern Amazon fires during the 2015-2016 El Niño event. *Ecological Applications* 27(8): 2514-2527. DOI [10.1002/eap.1628](https://doi.org/10.1002/eap.1628) | Fogo na floresta de Roraima em El Niño |
| Barbosa, Xaud, Silva e Cattâneo (2004). Cinzas na Amazônia. *Ciência Hoje* 35(207): 22-27 | Umidade do material da mata no pico da seca ([leituras](pesquisa/leituras-xaud-barni.md)) |
| Uhl, C.; Kauffman, J. B. (1990). *Ecology* 71: 437-449 | Resistência da mata primária à seca em ano comum ([leituras](pesquisa/leituras-xaud-barni.md)) |
| NOAA, Climate Prediction Center (2026). *ENSO Diagnostic Discussion*, 12/11/2026. [Boletim](https://www.cpc.ncep.noaa.gov/products/analysis_monitoring/enso_advisory/ensodisc.shtml) | Estado do El Niño citado no README e na tela |
| MapBiomas (2025). *Relatório Anual do Fogo 2024*, versão de 24/06/2025, p. 51 e 53. [PDF](https://brasil.mapbiomas.org/wp-content/uploads/sites/4/2025/06/RAF2024_24.06.2025_v2.pdf) | Área queimada em Roraima em 2024, dita no vídeo |

## Bibliografia completa da pesquisa

As cerca de 170 obras lidas ou citadas durante a pesquisa, com autores, título, revista, DOI ou link, o que cada uma diz e se o texto completo foi aberto, estão nestes documentos:

- [pesquisa/artigos-cientificos.md](pesquisa/artigos-cientificos.md): modelos de propagação, umidade, declividade e validação por satélite.
- [pesquisa/teses-e-artigos.md](pesquisa/teses-e-artigos.md): teses, dissertações e artigos sobre fogo na Amazônia, no lavrado e no Cerrado, carbono, barreiras, combate e apresentação da incerteza.
- [pesquisa/leituras-xaud-barni.md](pesquisa/leituras-xaud-barni.md): os trabalhos de pesquisadores de Roraima sobre a secagem da mata.
- [pesquisa/fontes-locais-roraima.md](pesquisa/fontes-locais-roraima.md): publicações da Embrapa Roraima e da UFRR.
- [pesquisa/sistemas-de-referencia.md](pesquisa/sistemas-de-referencia.md): simuladores e sistemas parecidos (FARSITE e FlamMap, FISC-Cerrado, Cell2Fire, Spark e outros).

## Software

O código do Propaga é próprio, escrito durante o evento. Nenhum código de terceiros foi copiado para o repositório: as bibliotecas abaixo são dependências instaladas.

| Software | Licença | Uso |
|---|---|---|
| MapLibre GL JS | BSD de 3 cláusulas | Mapa |
| Vite | MIT | Build e servidor de desenvolvimento |
| Vitest | MIT | Testes automatizados |
| Node.js 22 | MIT | Scripts de dados e de calibração |
| Python 3 com rasterio, NumPy, Shapely, Pillow, SciPy, pyogrio e netCDF4 | BSD, MIT e HPND (a de cada pacote) | Preparação dos dados e pesquisa (`scripts/`) |
| PyTorch | BSD de 3 cláusulas | Motor de pesquisa na GPU, provado igual ao do navegador ([motor-gpu.md](pesquisa/motor-gpu.md)); fora da demo |
| Google Earth Engine, com o toolkit oficial do MapBiomas | termos do serviço | Exportação do uso do solo e das cicatrizes mensais |
| Atkinson Hyperlegible Next e Barlow Semi Condensed (Google Fonts) | SIL Open Font License 1.1 | Fontes tipográficas da tela |

## Inteligência artificial

O Propaga foi concebido e dirigido por Leonardo Dias, que definiu o problema, o modelo e os critérios de decisão. O código, os scripts e a documentação foram escritos com o Claude Code (Anthropic) como ferramenta de programação, sob sua direção e revisão, como permite o item 6.4 do regulamento. O levantamento bibliográfico também teve assistência de IA: os documentos de pesquisa indicam o que o agente abriu e leu. Os commits trazem a linha `Co-Authored-By`. As regras dadas ao agente estão no [CLAUDE.md](../CLAUDE.md). A demo não usa IA generativa.
