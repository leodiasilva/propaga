# Dados publicados com a demo do Propaga

Os arquivos desta pasta são **derivados de fontes abertas**: recortados para Roraima, reamostrados ou reclassificados pelos scripts de `scripts/`. Eles seguem a licença de cada fonte, e não a licença MIT do código.

| Pasta ou arquivo | Fonte e crédito | Licença |
|---|---|---|
| `combustivel/` | Projeto MapBiomas, Coleção 11 da Série Anual de Mapas de Cobertura e Uso da Terra do Brasil (2025). Fora do Brasil: © ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium. Classe "derrubada recente": PRODES e DETER, INPE/TerraBrasilis | **CC BY-SA 4.0** para a grade inteira, por incluir o PRODES e o DETER (CC BY-SA 4.0). O WorldCover é CC BY 4.0; o MapBiomas é de uso público, aberto e gratuito mediante referência |
| `relevo/` | TOPODATA, INPE, derivado do SRTM (NASA/USGS) | CC BY 4.0, conforme o catálogo do Brazil Data Cube |
| `infraestrutura/populacao.json` | IBGE, Grade Estatística do Censo Demográfico 2022 | uso livre com citação da fonte |
| `infraestrutura/escolas.geojson` | IBGE, CNEFE 2022 (estabelecimentos de ensino) | uso livre com citação da fonte |
| `infraestrutura/saude.geojson` | CNES, Ministério da Saúde | dado aberto federal: livre utilização com crédito da fonte (Decreto 8.777/2016) |
| `infraestrutura/linhas_transmissao.geojson` | EPE, Webmap EPE (base ANEEL e ONS) | o serviço não declara licença; o portal de dados abertos da EPE usa CC BY 4.0 |
| `territorio/terras_indigenas.geojson` | Funai, pelo Painel do Fogo (Censipam) | dado aberto federal: livre utilização com crédito da fonte |
| `territorio/unidades_conservacao.geojson` | ICMBio e MMA/CNUC, pelo Painel do Fogo (Censipam) | dado aberto federal; o CNUC está sob Creative Commons Atribuição |
| `territorio/localidades.geojson` e `rodovias.geojson` | SIGGARR, FEMARH-RR; localidades com origem no IBGE e na FAB | o portal é público e não declara licença |
| `risco_fogo/` | Risco de Fogo: Programa Queimadas, INPE (Risco de Fogo observado do dia indicado em `risco_fogo.json`), recortado e pintado por classe por `scripts/preparar_risco_fogo.py` | dado público do INPE, com citação da fonte |
| `roraima.geojson` | IBGE, malha estadual | uso livre com citação da fonte |

Texto da CC BY-SA 4.0: <https://creativecommons.org/licenses/by-sa/4.0/deed.pt-br>. Texto da CC BY 4.0: <https://creativecommons.org/licenses/by/4.0/deed.pt-br>.

Nenhum arquivo traz dado pessoal: só nome, tipo e geometria de lugares e instalações, e a população somada por célula.

Como cada arquivo é gerado, o que foi conferido em cada licença e o que ainda falta confirmar estão em `docs/dados/fontes.md`, no repositório do projeto.
