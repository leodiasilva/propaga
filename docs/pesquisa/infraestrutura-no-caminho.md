# Infraestrutura e população no caminho do fogo

Pesquisa e preparo, em 22/11/2026, de quatro camadas públicas novas para o painel de impacto: população, escolas, unidades de saúde e linhas de transmissão. O script é `scripts/preparar_infraestrutura.py`. Ele baixa os brutos para `dados/brutos/<fonte>/` (fora do git) e grava as camadas leves em `public/dados/infraestrutura/`.

## Resumo

| Camada | Fonte usada | Referência | Arquivo publicado | Tamanho | Roraima |
|---|---|---|---|---|---|
| População | IBGE, Grade Estatística do Censo 2022 | 31/07/2022 (Censo 2022) | `populacao.json` | 344 kB | 633.725 pessoas em 15.188 células com gente (a caixa toda tem 676.431) |
| Escolas | IBGE, CNEFE 2022, estabelecimentos de ensino (o INEP não pôde ser baixado; ver abaixo) | Censo 2022 | `escolas.geojson` | 155 kB | 1.034 escolas (1.030 dentro do limite estadual) |
| Saúde | Ministério da Saúde, CNES pela API de dados abertos | cadastro atualizado até 17/11/2026, baixado em 22/11/2026 | `saude.geojson` | 72 kB | 407 estabelecimentos ativos de atendimento ao público (405 dentro do limite) |
| Linhas de transmissão | EPE, Webmap EPE, "Linhas de Transmissão - Base Existente" (base ANEEL e ONS) | linhas em operação até 2025, baixado em 22/11/2026 | `linhas_transmissao.geojson` | 5 kB | 671 km de traçado em 4 linhas (o SIGEL da ANEEL não pôde ser usado; ver abaixo) |

Total publicado: cerca de 576 kB, sem compressão. O GitHub Pages entrega com gzip.

## 1. População: Grade Estatística do Censo 2022 (IBGE)

- **Fonte:** IBGE, Grade Estatística do Censo Demográfico 2022, com células de 200 m nas áreas urbanas e de 1 km nas rurais.
- **URL:** <https://geoftp.ibge.gov.br/recortes_para_fins_estatisticos/grade_estatistica/censo_2022/grade_estatistica/>, arquivos `grade_id71.zip`, `72`, `73`, `81`, `82`, `83`, `92` e `93`. São os quadrantes de 500 km que cobrem a caixa (−65,2; −2,0; −58,5; 5,6), segundo o índice em `.../censo_2022/grade_500km/BR500KM.zip`. A nota metodológica está em `.../censo_2022/Notas_metodologicas_grade_estatistica_2022.pdf`.
- **Data de referência:** Censo 2022, com data de referência em 31/07/2022. Os arquivos foram publicados em 12/06/2025.
- **Licença ou termos:** dado público do IBGE, de uso livre com citação da fonte. Diz o servidor: "Todos os arquivos aqui disponíveis são públicos". A grade só traz contagens agregadas: total de pessoas (`TOTAL`) e de domicílios por célula.
- **Como foi processado:** o script lê só as células com `TOTAL > 0` dentro da caixa e calcula o centro de cada uma. O lado sai do código (`200ME…` vale 200 m; `1KME…`, 1 km). O arquivo final é uma lista plana `[longitude, latitude, lado_m, pessoas, …]`, com 4 casas decimais (cerca de 11 m).
- **Por que lista de células e não PNG:** são só 15 mil células com gente. A lista ocupa 344 kB e guarda o número exato de pessoas e o tamanho real de cada célula. Um raster de 200 m para a caixa teria cerca de 13 milhões de pixels, quase todos vazios. Além disso, a célula de 1 km obrigaria a espalhar a população por 25 pixels, o que inventa uma distribuição que o dado não tem.
- **Como o painel usa:** `pessoasNaArea` (em `src/impacto.js`) conta, para cada célula do IBGE, a fração das células da simulação (111 m) com centro dentro dela que o fogo alcança. A população é somada nessa proporção. A conta é feita para 3, 6 e 12 h no cenário provável e para 12 h no pior caso, e leva cerca de 5 ms. A tela arredonda o resultado: número exato até 20; dezenas até 1.000; centenas acima disso.
- **Conferência:** Roraima soma 633.725 pessoas nas células com centro no estado. O Censo 2022 dá 636.707; a diferença está nas células cortadas pela divisa. Numa janela de 89 km centrada em Boa Vista, toda alcançada, a função dá 433.222 pessoas, contra 433.179 somadas diretamente.
- **Bruto:** `dados/brutos/ibge-grade/` (70 MB em zips).

## 2. Escolas

### O que foi tentado: Catálogo de Escolas do INEP (não deu certo)

- **URL:** <https://www.gov.br/inep/pt-br/acesso-a-informacao/dados-abertos/inep-data/catalogo-de-escolas>, que leva ao painel Oracle Analytics em <https://anonymousdata.inep.gov.br/analytics/saw.dll?Portal&PortalPath=%2Fshared%2FCenso%20da%20Educa%C3%A7%C3%A3o%20B%C3%A1sica%2F_portal%2FCat%C3%A1logo%20de%20Escolas>.
- **Por que não deu certo:** não há arquivo para baixar; a exportação só existe dentro do painel. O painel tem uma proteção contra robôs (F5): abrir o filtro de UF por navegador automatizado devolveu "Request Rejected". Contornar a proteção está fora das regras. Os microdados do Censo Escolar não trazem coordenadas.
- **Como resolver:** baixar à mão a exportação do Catálogo, filtrada por UF = Roraima, e gravá-la em `dados/brutos/inep/`. O script pode então trocar a fonte, mantendo o mesmo formato de saída.

### O que foi usado: CNEFE 2022 (IBGE)

- **Fonte:** IBGE, Cadastro Nacional de Endereços para Fins Estatísticos (CNEFE) do Censo 2022. Ficam só os endereços da espécie 4, "estabelecimento de ensino".
- **URL:** <https://ftp.ibge.gov.br/Cadastro_Nacional_de_Enderecos_para_Fins_Estatisticos/Censo_Demografico_2022/Arquivos_CNEFE/CSV/UF/14_RR.zip>
- **Data de referência:** Censo 2022. O arquivo foi publicado em 20/05/2024.
- **Licença ou termos:** dado público do IBGE, de uso livre com citação da fonte.
- **Como foi processado:**
  - Ficam o nome (`DSC_ESTABELECIMENTO`) e a coordenada. Nada de endereço, CEP ou número.
  - Saem os nomes que indicam escola fechada ("abandonada", "desativada") e os registros "casa".
  - Quando o nome não tem palavra de instituição (escola, creche, colégio, centro, instituto, indígena etc.), ele pode ser só o de uma pessoa. Nesse caso, e quando o nome é genérico ("Escola", "Escola Municipal"), a camada publica o nome genérico com a localidade do CNEFE, por exemplo "Escola (Comunidade Indígena Soco)".
  - Registros com o mesmo nome a menos de cerca de 100 m viram um só.
  - 99,5% das coordenadas são de nível 1 (`NV_GEO_COORD`), as de maior precisão no cadastro.
- **Limitação:** o CNEFE registra o que o recenseador viu em 2022. Inclui faculdades e cursos livres (Kumon, Uniasselvi) e pode trazer escolas fechadas depois disso. O Catálogo do INEP seria a lista oficial e atual.
- **Bruto:** `dados/brutos/ibge-cnefe/14_RR.zip` (4,4 MB).

## 3. Estabelecimentos de saúde: CNES (Ministério da Saúde)

- **Fonte:** Cadastro Nacional de Estabelecimentos de Saúde (CNES), pela API de dados abertos do Ministério da Saúde.
- **URL:** <https://apidadosabertos.saude.gov.br/cnes/estabelecimentos?codigo_uf=14&limit=20&offset=N>. Atenção: nesta API, `offset` é o número da página, não o do registro. A lista de tipos está em <https://apidadosabertos.saude.gov.br/cnes/tipounidades>. Há também um arquivo nacional em <https://s3.sa-east-1.amazonaws.com/ckan.saude.gov.br/CNES/cnes_estabelecimentos.zip>, de 11/06/2025, mais antigo que a API.
- **Data de referência:** 1.877 estabelecimentos de Roraima, com a atualização mais recente em 17/11/2026. Baixado em 22/11/2026.
- **Licença ou termos:** dado aberto do Ministério da Saúde, publicado conforme a Política de Dados Abertos do Executivo federal (Decreto 8.777/2016). A API não declara uma licença específica.
- **Como foi processado:**
  - Ficam só os tipos de atendimento ao público: posto de saúde, UBS, policlínica, hospital geral e especializado, unidade mista, pronto-socorro, centro de parto normal, hospital-dia, CAPS, centro de apoio à saúde da família, unidade de atenção à saúde indígena e pronto atendimento.
  - Saem os consultórios isolados e as clínicas privadas, que muitas vezes levam o nome do profissional (dado pessoal, regulamento 6.9). Saem também farmácias, unidades de apoio diagnóstico, unidades móveis e estabelecimentos com motivo de desabilitação preenchido.
  - Ficam o nome fantasia e o tipo. Nada de CNPJ, telefone, e-mail, endereço, profissional ou paciente.
  - Os 407 que ficam são: 209 unidades de atenção à saúde indígena, 136 UBS, 24 postos de saúde, 14 CAPS, 11 hospitais gerais, 7 unidades mistas, 2 hospitais especializados, 2 hospitais-dia, 1 pronto atendimento e 1 policlínica.
- **Bruto:** `dados/brutos/cnes/estabelecimentos_rr.json` (2,9 MB).

## 4. Linhas de transmissão

### O que foi tentado: SIGEL da ANEEL (não deu certo)

- **URL:** <https://sigel.aneel.gov.br/arcgis/rest/services/PORTAL/Downloads/MapServer>. Em 22/11/2026, o serviço respondia "GISService not instantiated", na versão MapServer e na FeatureServer.
- **O que foi conferido:**
  - Os demais serviços públicos do SIGEL (`PORTAL/Camadas_Downloads`, `PORTAL/LayerToShape`) só têm as linhas de conexão de parques eólicos.
  - `GGT/Dados_WebApp_GGT` tem 191 linhas de algumas transmissoras, nenhuma em Roraima.
  - O portal de dados abertos da ANEEL só traz tabelas, sem geometria.

### O que foi usado: Webmap da EPE

- **Fonte:** Empresa de Pesquisa Energética (EPE), Webmap EPE, camada "Linhas de Transmissão - Base Existente". É a base pública do sistema de transmissão existente, montada a partir dos dados da ANEEL e do ONS.
- **URL:** <https://gisepeprd2.epe.gov.br/arcgis/rest/services/SMA/WMS_Webmap_EPE/MapServer/21/query>, filtrada pela caixa e devolvida em GeoJSON.
- **Data de referência:** linhas com entrada em operação até 2025, entre elas os dois circuitos de 500 kV do Linhão de Tucuruí (Lechuga–Equador–Boa Vista). Baixado em 22/11/2026.
- **Licença ou termos:** dado público de empresa estatal federal, de livre consulta no Webmap. O serviço não declara licença nem direitos autorais.
- **Como foi processado:** os circuitos paralelos (C1 e C2) viram um traçado só, com o nome sem o circuito, por exemplo "LT 500 kV Equador - Boa Vista". O traçado é recortado à caixa e simplificado em cerca de 55 m, como as rodovias. O tipo informa a tensão.
- **Roraima:** 671 km de traçado dentro do estado:
  - Equador–Boa Vista, 500 kV: 330 km;
  - Lechuga–Equador, 500 kV: 146 km;
  - Venezuela–Boa Vista, 230 kV: 188 km (a interligação com Guri, sem fornecimento desde 2019, mas com a linha no lugar);
  - UTE Jaguatirica II–Boa Vista, 230 kV: 7 km.

  As linhas de Balbina, no Amazonas, ficam na camada porque estão dentro da caixa.
- **Bruto:** `dados/brutos/epe/linhas_transmissao_existentes.geojson`.

## Na tela

- **Painel "No caminho do fogo, em 12 h":** começa por "Cerca de N pessoas na área projetada (X em 3 h, Y em 6 h, Z em 12 h); no pior caso, cerca de W a mais". Escolas e unidades de saúde entram na lista quando o fogo chega a 500 m delas, como as localidades. As linhas de transmissão entram pela primeira célula do traçado alcançada, como as rodovias. Quando a lista passa de 8 itens, uma linha resume quantos há de cada grupo.
- **Mapa:**
  - a chave "Escolas, saúde e linhas de transmissão" vem ligada; os pontos só aparecem a partir do zoom 8;
  - a chave "População (Censo 2022)" vem desligada e mostra um mapa de calor azul, para não confundir com a mancha do fogo.
