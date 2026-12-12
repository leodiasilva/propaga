# Como refazer os números do Propaga

Feito em 29/11/2026. Três níveis, do mais rápido ao completo.

## 1. Em um segundo: refazer a validação de até 3 horas

A tabela [pares_de_teste.csv](pares_de_teste.csv) traz os 1.206 pares curtos de teste, com o avanço observado pelo satélite e o simulado pelo motor adotado.

```bash
node scripts/reproducao/conferir_numeros.mjs
```

O script lê a tabela e não precisa de dado bruto nem roda o motor.

- **Conferido automaticamente** (sai com erro se não bater com `src/motor/calibracao.json`, inclusive se o valor faltar): o número de pares, a parcela dentro do dobro, a razão mediana e o erro perigoso, nos dois recortes.
- **Só impresso**, para comparar à mão: os incêndios de cada recorte, a previsão constante, a correlação de postos, a direção e o alcance dos cenários adversos com a mata a 15%.
- **Fora da tabela:** os 87% dos cenários adversos (medidos nos 496 pares com dado de chuva, com a mata automática; por isso não são o número impresso acima), o horizonte de 6 a 12 h e o intervalo de 95%.

| Coluna | O que é |
|---|---|
| `evento` | Número do evento no Painel do Fogo (Censipam) |
| `inicio_utc`, `horas` | Instante da primeira observação do par e o intervalo até a segunda |
| `classe` | Vegetação na frente do fogo: 1 lavrado, 2 floresta, 3 pasto, 4 campo úmido, 5 derrubada recente |
| `avanco_observado_m` | Avanço máximo do fogo além do perímetro inicial, pelo satélite |
| `avanco_simulado_m` | O mesmo avanço no cenário de referência do motor |
| `avanco_pior_caso_m` | O mesmo nos cenários adversos (chamados de "pior caso" até 29/11; os nomes das colunas ficaram), com a mata na umidade da calibração (15%) |
| `erro_direcao_graus` | Diferença de direção entre o crescimento observado e o simulado (0 a 180) |

A tabela é derivada dos dados abertos do Painel do Fogo e segue a licença deles ([fontes](../dados/fontes.md)). É gerada por `scripts/reproducao/exportar_pares.mjs`. A mesma conferência roda nos testes (`src/reproducao.test.js`), e com eles na publicação da demo.

**O que a tabela não refaz:** a geração das simulações. Ela traz o avanço já simulado; para simular de novo é preciso o nível 2. São 1.206 pares; a medida usa os 871 com avanço observado de pelo menos 111 m (uma célula), e 469 deles ficam acima do piso de 377 m. Os outros 335 estão na tabela, para quem quiser medir o avanço projetado onde o fogo não cresceu.

**A avaliação em incêndios futuros** tem a sua tabela: [prospectivo_por_projecao.csv](prospectivo_por_projecao.csv), uma linha por projeção e horizonte, com as detecções novas e quantas o motor e o anel alcançaram, por fonte e por variante da referência.

```bash
node scripts/reproducao/resumir_prospectivo.mjs
```

Imprime as coberturas, as diferenças e os intervalos por evento (4.000 reamostragens, a mesma semente do script registrado) do resultado registrado e da análise posterior. Não compara sozinho com o texto publicado. Os números estão em [acompanhamento ao vivo](../pesquisa/acompanhamento-ao-vivo.md). As projeções gravadas e as detecções ficam fora do repositório, pelo tamanho.

## 2. Rodar o motor de novo nos casos reais

Precisa dos arquivos de `dados/trabalho/` (1,6 GB, fora do repositório), que os scripts montam a partir das fontes abertas. A ordem:

| Etapa | Script | Sai em `dados/trabalho/` |
|---|---|---|
| Baixar a evolução dos eventos do Painel do Fogo | `scripts/calibracao/baixar_censipam.py` | (em `dados/brutos/censipam/`) |
| Montar os pares de observações | `scripts/calibracao/montar_casos.mjs` | `casos.ndjson` |
| Baixar o clima horário da época (ERA5, Open-Meteo) | `scripts/calibracao/baixar_clima.mjs` | clima de cada caso |
| Juntar combustível, derrubada e altitude | `scripts/calibracao/montar_grade.py` | `combustivel.bin`, `derrubada.bin`, `altitude.bin` |
| Calibrar (variante B) | `scripts/calibracao/calibrar.mjs --fixos vento,elipse` | `calibracao_B_fixos.json` |
| Cobertura dos cenários adversos | `scripts/calibracao/espalhamento.mjs` | `espalhamento_auto_mataseca.json` |
| Piso de medida | `scripts/calibracao/piso_de_medida.mjs` | `piso_de_medida.json` |
| Escolha final do motor | `scripts/calibracao/escolha_final.mjs` | `escolha_final.json` |
| Linha de base constante | `scripts/calibracao/linha_de_base_constante.mjs` | `linha_de_base_constante.json` |
| Discriminação e direção | `scripts/calibracao/discriminacao.mjs` | `discriminacao.json` |
| Sensibilidade da floresta | `scripts/calibracao/sensibilidade_floresta.mjs` | `sensibilidade_floresta.json` |
| Avaliação prospectiva | `scripts/acompanhamento/registrar.mjs` (grava), `conferir_prospectivo.mjs` (resultado registrado) e `conferir_prospectivo_posterior.mjs` (análise posterior e tabela) | `dados/acompanhamento/` |

Os argumentos de cada script estão no cabeçalho dele, e o que cada um decidiu, em [scripts/calibracao/LEIAME.md](../../scripts/calibracao/LEIAME.md) e [docs/pesquisa/calibracao.md](../pesquisa/calibracao.md). Avaliar todos os casos leva cerca de um minuto e meio em 14 núcleos.

**O que não se repete igual:** as fontes ao vivo mudam. O Painel do Fogo revisa eventos, o arquivo do ERA5 é atualizado e a avaliação prospectiva depende de projeções gravadas de 22 a 27/11/2026. Por isso o manifesto abaixo guarda a impressão digital dos arquivos que geraram os números publicados.

## 3. O manifesto

[manifesto.json](manifesto.json), gerado por `scripts/reproducao/gerar_manifesto.mjs`:

- **`trabalho`:** cada arquivo intermediário de `dados/trabalho/`, com tamanho, data e SHA-256. Quem refizer as etapas compara os seus com estes.
- **`brutos`:** cada pasta de `dados/brutos/` (3 GB), com o número de arquivos, o tamanho e o período em que foram baixados. A fonte e a licença de cada uma estão em [docs/dados/fontes.md](../dados/fontes.md).
- **`publicos`:** cada arquivo de `public/dados/` que a demo carrega, com SHA-256.

Os dados brutos e os intermediários não vão no repositório pelo tamanho, e porque cada fonte tem a sua licença de redistribuição.

## Ambiente

- Node 22 ou mais recente (os números publicados foram gerados com o Node registrado no manifesto) e `npm ci`.
- Python 3.13 com os pacotes de [scripts/requirements.txt](../../scripts/requirements.txt), só para preparar os dados.
- A demo e os testes (`npm test`) não precisam de nada disso: os dados prontos estão em `public/dados/`.

**Atualização de 12/12/2026.** Quatro arquivos de `public/dados/` foram regravados sem espaços (`roraima.geojson`, `reconstituicao/vitrine.json`, `reconstituicao/medida_agregada.json` e `reconstituicao/imagens/indice.json`) e a imagem `combustivel/visao.png` foi recomprimida com os mesmos pixels. O conteúdo é o mesmo; o tamanho e o SHA-256 dessas quatro entradas e o total das pastas `combustivel/` e `relevo/` foram atualizados à mão no manifesto, sem gerar o arquivo de novo.
