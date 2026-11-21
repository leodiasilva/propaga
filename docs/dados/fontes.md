# Fontes de dados

Só dados **públicos ou sintéticos**. Nenhum dado de incidente real de órgão público (regra do regulamento e do projeto). Confirme os termos de acesso de cada fonte antes de usá-la e preencha a coluna de termos.

| Uso | Fonte | Termos de uso e atribuição | Situação |
|---|---|---|---|
| Limite estadual de Roraima (`public/dados/roraima.geojson`) | IBGE, API de malhas (`/api/v3/malhas/estados/14`, qualidade intermediária) | dado público do IBGE; citar a fonte | em uso |
| Mapa-base | OpenFreeMap (estilo Positron), com dados OpenStreetMap | sem chave; atribuição exibida no mapa; confirmar limites de uso | em uso |
| Focos de calor | NASA FIRMS | a confirmar | previsto |
| Focos de calor | INPE (Programa Queimadas) | a confirmar | previsto |
| Vento e umidade por hora, previsão de curto prazo | Open-Meteo | a confirmar | previsto |
| Cobertura do solo, convertida em classes de combustível (`public/dados/combustivel/`) | ESA WorldCover 2021 v200, 10 m | CC BY 4.0; atribuição "© ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium" | em uso |
| Uso do solo (alternativa) | MapBiomas, coleção 10 | o acesso direto aos arquivos foi fechado em 21/11/2026 (erro 403); só pela plataforma ou pelo Earth Engine | não usado; ver abaixo |
| Relevo e declividade | SRTM ou Copernicus DEM | a confirmar | previsto |
| Comunidades, estradas e terras indígenas | a definir | a confirmar | se sobrar tempo |
| Evento passado real para a validação | a definir | a confirmar | previsto |

## Combustível: como é gerado

O script `scripts/preparar_combustivel.py` (requer `rasterio`, `numpy` e `pillow`) lê nove blocos do WorldCover direto do repositório público e grava a grade em `public/dados/combustivel/`: 324 blocos PNG de 500 × 500 células, um `meta.json` e uma imagem colorida para o mapa. Ao todo são 3,3 MB.

- **Grade:** de 66°O a 57°O e de 6°N a 3°S, com células de 0,001 grau (cerca de 111 m). Cobre Roraima inteira e uma faixa dos vizinhos, então o fogo não para artificialmente na fronteira.
- **Regra da célula:** vale a classe mais frequente entre os 9 pixels amostrados. Exceção: com um terço ou mais de água, a célula vira barreira, para não perder rios mais estreitos que a célula.

| WorldCover | Classe de combustível |
|---|---|
| Cobertura arbórea, mangue | Floresta |
| Campo, arbustiva | Lavrado |
| Agricultura | Pasto |
| Área úmida herbácea | Campo úmido (por ora queima como lavrado) |
| Água, área construída, solo exposto | Não queima |

Proporção na grade: 89,2% floresta, 8,0% lavrado, 1,9% não queima, 0,8% campo úmido.

**Limitações conhecidas:**

- O WorldCover não separa pasto plantado de campo nativo: os dois saem como "campo". As áreas de assentamento ao sul aparecem como lavrado. O MapBiomas faz essa separação e é mais recente (2024); se o dono baixar o recorte de Roraima pela plataforma, o script pode ser adaptado.
- Estradas, aceiros e igarapés estreitos não aparecem numa célula de 111 m.
- O dado é de 2021.

Toda fonte usada na demo deve ser citada no README e na tela, quando os termos exigirem atribuição.
