# Ibama: SISFOGO e painéis do Prevfogo

Avaliação feita em 21/11/2026. As fontes são os dados abertos do SISFOGO e os painéis do Manejo Integrado do Fogo (PAMGIA e sisfogo.ibama.gov.br). A pergunta era se esses dados de combate e de queima prescrita melhoram a calibração do motor.

**Conclusão:** não servem para rotular os casos de calibração. Servem para validar a ordem de grandeza e para contar a história. Nada disso entrou no código.

## 1. SISFOGO ROI (registro de ocorrência de incêndio)

- **Origem:** `dadosabertos.ibama.gov.br/dataset/sisfogo-roi`, em CSV, com licença Creative Commons Atribuição. A cópia local está em `dados/brutos/ibama/`, fora do git.
- **Campos úteis:** horas de início, detecção, deslocamento, primeiro ataque, controle e extinção; forma de extinção; vegetação atingida; área atingida e método de cálculo; provável causa.
- **Campo descartado:** `NOME RESPONSAVEL`, que é dado pessoal (item 6.9 do regulamento). O script de resumo o descarta na leitura.
- **Posição:** não há colunas de latitude e longitude. Só 96 das 893 ocorrências de Roraima trazem coordenadas, escritas no campo de observação.

### Roraima em números

| Item | Valor |
|---|---|
| Ocorrências | 893, quase todas em terra indígena (888) |
| Anos | 2015, 2016, 2019, 2020 e 2021; 150 sem data válida |
| Vegetação atingida | campo nativo 310, mata 264, arbustiva 62, capoeira 53, brejo e vereda 32 |
| Forma de extinção | combate direto 703 (79%), combate indireto 65, extinção natural 72 |
| Causa provável | vandalismo 264, indeterminada 139, renovação de pasto nativo 123, limpeza para roçado 78, fagulha levada pelo vento 49 |
| Da detecção ao primeiro ataque | mediana de 0 h (q3 = 1 h) |
| Do primeiro ataque ao controle | mediana de 1 h (q1 = 1 h, q3 = 4 h) |
| Do início à extinção | mediana de 4 h (q1 = 2 h, q3 = 17 h) |
| Área atingida | mediana de 8 ha (q1 = 3, q3 = 25); campo nativo 7 ha, mata 15 ha |
| Método da área | estimativa visual 702, GPS 24, imagem de satélite 6 |

As horas são registradas em horas cheias, então os tempos servem como ordem de grandeza.

### O que isso diz ao Propaga

1. **Combate explica parte do erro do motor no lavrado.** Quatro em cada cinco incêndios registrados pelas brigadas federais em Roraima foram apagados por combate direto, em geral uma hora depois do primeiro ataque. O satélite vê o fogo parar e a calibração lê isso como fogo lento. Esse é um dos motivos de o lavrado andar 3,1 vezes o observado na linha de base, quando o motor ainda simulava o fogo livre. Desde 22/11, o cenário provável é calibrado no fogo como o satélite o vê, com o combate dentro, e só o pior caso representa o fogo livre ([calibracao.md](calibracao.md)).
2. **Escala.** A mediana de 8 ha e o terceiro quartil de 25 ha mostram o tamanho típico de um incêndio combatido em terra indígena. Uma projeção de 12 h com milhares de hectares descreve o fogo sem combate, e é assim que a tela deve apresentá-la.
3. **Narrativa.** O primeiro ataque sai em menos de uma hora. A projeção de 3 h é a que orienta o primeiro ataque, e a de 12 h orienta o reforço e o aviso a quem mora no caminho.

### Por que não entra na calibração

- **Sem sobreposição no tempo:** o ROI público de Roraima vai até 2021, e os casos de calibração do Censipam são de 2023 a 2026.
- **Posição só em 96 casos,** escrita à mão no texto e sem garantia de precisão.
- **Área por estimativa visual** em 79% dos casos.

## 2. Painéis do Prevfogo (sisfogo.ibama.gov.br)

Os painéis leem serviços ArcGIS públicos em `sisfogo.ibama.gov.br/server/rest/services/`:

| Serviço | Conteúdo | Roraima |
|---|---|---|
| `Histórico_ROI` | combates por estado e por ano (2022 a 2025), um ponto por estado | 103, 66, 189 e 2 |
| `Histórico_Queima_Prescrita` | número e hectares de queimas prescritas por brigada e por ano (2017 a 2025); o ponto é a base da brigada | 9 brigadas (RR001 a RR009); em 2025, 290 queimas e cerca de 13.660 ha |
| `Histórico_Queima_Controlada` | o mesmo, para queima controlada com fim agropastoril | em 2024, 238 queimas e cerca de 1.810 ha |
| `Brigadas_17_a_25` | localização das brigadas | |

São **totais anuais por brigada**, sem posição nem data de cada queima. Não dá para dizer qual evento do Censipam foi queima prescrita.

O serviço `PAMGIA_tabelas_view` do PAMGIA é só um catálogo: legislação, publicações, vídeos e links de dados abertos. Ele não traz dados de queima nem de combate.

### O que isso diz ao Propaga

- **Parte dos eventos de satélite em terra indígena é manejo, não incêndio.** A brigada RR003 sozinha fez 189 queimas prescritas em 2025 (8.780 ha). Essas queimas são feitas cedo na estação seca, com o capim ainda verde, e param sozinhas. Para o motor, parecem fogo lento.
- **Limitação registrada** em [calibracao.md](calibracao.md): sem a posição das queimas, a calibração não consegue separá-las. Se o Prevfogo publicar os polígonos das queimas prescritas, eles entram como rótulo de exclusão.

## 3. Para depois

- **Supressão de vegetação não florestal no bioma Amazônia** (dados abertos do Ibama, com polígonos) pode marcar lavrado convertido, o mesmo papel do PRODES para a mata. Avaliar depois da calibração.
- **Pedido ao Prevfogo:** os polígonos ou pontos das queimas prescritas de 2023 a 2025 em Roraima. É dado público de manejo e não traz dado pessoal.
