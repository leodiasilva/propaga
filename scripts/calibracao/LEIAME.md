# Scripts de calibração, validação e pesquisa

Inventário de 22/11/2026, para a limpeza antes da publicação. Nada foi movido nem apagado: mudar arquivos de pasta quebra os caminhos citados na documentação e fica para depois do congelamento. Os resultados e as decisões estão em [docs/pesquisa/calibracao.md](../../docs/pesquisa/calibracao.md) (abreviado abaixo como *calibração*).

**Situações:**
- **em uso na demo:** o resultado está no que a tela mostra, como os ajustes do motor, os números de validação ou a cobertura do pior caso;
- **ferramenta:** peça da calibração ou da validação, usada por outros scripts;
- **testado e não adotado:** experimento cujo resultado não melhorou o motor (a linha diz por quê).

## `scripts/calibracao/`

### Base

| Script | O que faz | Situação |
|---|---|---|
| `baixar_censipam.py` | Baixa a evolução dos eventos de fogo do Censipam (WFS público) | ferramenta |
| `baixar_clima.mjs` | Baixa o clima horário passado (ERA5, pelo Open-Meteo) dos casos | ferramenta |
| `montar_grade.py` | Junta os blocos de combustível e altitude em binários para a calibração | ferramenta |
| `montar_casos.mjs` | Monta os pares de observações do Censipam (`dados/trabalho/casos.ndjson`) | ferramenta |
| `lib.mjs` (e `lib.test.mjs`) | Prepara cada caso e roda o motor da demo, sem segunda implementação | ferramenta |
| `equipe.mjs`, `trabalhador.mjs` | Avaliam os casos em paralelo, nos núcleos do processador | ferramenta |
| `avaliar.mjs` | Mede o acerto de um conjunto de parâmetros | ferramenta ([linha de base](../../docs/pesquisa/calibracao.md#linha-de-base-o-motor-com-os-coeficientes-da-literatura)) |
| `calibrar.mjs` | Otimiza os ajustes no treino e mede no teste; opções para cada variante | ferramenta; **em uso na demo** pelos multiplicadores da variante B ([calibração](../../docs/pesquisa/calibracao.md#calibração)) |

### Usados no que a tela mostra

| Script | O que faz | Situação |
|---|---|---|
| `espalhamento.mjs` | Mede quanto o pior caso cobre do avanço real | **em uso na demo**: definiu o cenário de fogo ×2 e a cobertura de 81% e 87% ([pior caso](../../docs/pesquisa/calibracao.md#o-pior-caso-quanto-ele-cobre-do-fogo-real)) |
| `dias_sem_chuva.py` | Junta a cada caso os dias sem chuva e o Risco de Fogo do INPE | **em uso na demo**: base do limiar da mata automática ([secura da mata](../../docs/pesquisa/calibracao.md#secura-da-mata-dias-sem-chuva-do-inpe)) |
| `secura.mjs`, `secura_fundo.py` | Velocidade e ocorrência do fogo por dias sem chuva, contra o fundo | **em uso na demo**: o limiar de 4 dias da mata ([secura da mata](../../docs/pesquisa/calibracao.md#secura-da-mata-dias-sem-chuva-do-inpe)) |
| `modos_da_mata.mjs` | Compara mata sempre úmida, automática e sempre seca | **em uso na demo**: justificou o padrão automático |
| `piso_de_medida.mjs`, `piso_extra.mjs`, `piso_temporada.mjs` | Piso de medida do satélite, colapso das faixas, fogo que segue ativo e recorte por temporada | ferramenta: mostrou o piso de 377 m e decidiu a escolha final ([piso](../../docs/pesquisa/calibracao.md#o-avanço-observado-tem-um-piso-de-medida-22112026)) |
| `linha_de_base_constante.mjs` | Compara o motor adotado com uma previsão constante nos pares curtos de teste, conta os eventos distintos e dá o intervalo por evento | ferramenta: mostrou que a constante de 377 m supera o motor no "dentro do dobro" ([o que a medida prova](../../docs/pesquisa/calibracao.md)) |
| `discriminacao.mjs` | Correlação de postos entre o avanço simulado e o observado e acerto de direção, nos pares curtos de teste | ferramenta: sinal fraco no lavrado, nulo na floresta e no pasto ([discriminação e direção](../../docs/pesquisa/calibracao.md)) |
| `sensibilidade_floresta.mjs` | Mede o que muda se a floresta usar a velocidade da literatura (×1) ou ×3, sem adotar | ferramenta: a floresta responde por boa parte do exagero de 6 a 12 h, e baixá-la triplica o erro perigoso das primeiras horas ([sensibilidade](../../docs/pesquisa/calibracao.md)) |
| `escolha_final.mjs` | Escolha final do motor pela regra fixada antes de medir (erro perigoso nas secas de El Niño) | **em uso na demo**: escolheu a variante B ([escolha final](../../docs/pesquisa/calibracao.md#escolha-final-do-motor-22112026-números-congelados-em-2311)) |
| `comparar_ciclo.mjs` | Compara variantes em pares curtos e longos, separados | ferramenta; mediu a validação de 6 a 12 h da tela |
| `validar_longos.mjs`, `goes_atividade.mjs` (e teste) | Validação de 6 e 12 h com a atividade do GOES em cada par longo | ferramenta ([satélites de fogo](../../docs/pesquisa/satelites-de-fogo.md)) |
| `conferir_direcao.mjs` | Confere se o crescimento observado vai a favor do vento | ferramenta: confirmou a convenção de direção do motor |

### Testados e não adotados

| Script | O que testou | Por que não entrou |
|---|---|---|
| `baixar_ndvi.mjs`, `cura_ndvi.mjs` | Cura do capim pelo NDVI do MODIS | Errou quase o dobro (1,16 contra 0,65): o pixel de 250 m acompanha as árvores do lavrado, não o capim ([cura](../../docs/pesquisa/calibracao.md#cura-do-capim-pelo-ndvi-modis)) |
| `sensibilidade_queima.mjs`, `analise_fatores.mjs` | Tempo desde a última queima (MapBiomas Fogo) como freio do capim | Ganho de só 0,002 a 0,005 no erro, e os dados não fixaram os parâmetros ([última queima](../../docs/pesquisa/calibracao.md#tempo-desde-a-última-queima-mapbiomas-fogo)) |
| `calibrar.mjs --umidade-capim dpv` | Umidade do capim pelo déficit de pressão de vapor | Errou mais que McArthur (0,81 contra 0,65) ([DPV](../../docs/pesquisa/calibracao.md#umidade-do-capim-mcarthur-contra-o-déficit-de-pressão-de-vapor)) |
| `calibrar.mjs --ciclo sim` | Ciclo dia e noite medido no GOES | Com peso igual entre curtos e longos, o otimizador desligou o ciclo ([6 e 12 h](../../docs/pesquisa/calibracao.md#projeção-de-6-e-12-h-o-fogo-típico-enfraquece-22112026)) |
| `calibrar.mjs --linhas sim`, `barreiras.py` | Atrito de estradas e rios; estudo do fogo parando nas linhas | Nos pares curtos, atritos neutros. O estudo mostrou o efeito no perímetro final ([barreiras](../../docs/pesquisa/barreiras.md)); teste nos pares longos em andamento |
| `calibrar.mjs --mata dias-sem-chuva` | Secura da mata calibrada pelos dias sem chuva (variante D) | Erro 0,70 contra 0,65 da B, por viés de amostra; a regra da mata entrou pela análise de ocorrência, não pela calibração |
| `mata_a_noite.mjs`, `mata_a_noite_longos_treino.mjs`, `calibrar.mjs --mata-a-noite sim --sem-teste sim` | Serrapilheira hora a hora pela umidade de equilíbrio (Simard, atraso de 10 h), só no provável | A mata não parou nenhuma hora nas noites do El Niño de 2023-24; nos longos do treino, de 7,1% para 7,5% (a regra pedia 10 pontos a mais); teste não consultado ([experimento](../../docs/pesquisa/experimento-mata-a-noite.md)) |
| `decaimento.mjs`, `calibrar.mjs --decaimento sim` | Meia-vida da taxa de propagação: de 4 h e, na variante I, de 1,2 h calibrada junto com as velocidades | Melhorava o acerto de 6 a 12 h reproduzindo o piso de medida e errava para menos nos incêndios ativos (24,4% de erro perigoso contra 1,6%) ([escolha final](../../docs/pesquisa/calibracao.md#escolha-final-do-motor-22112026-números-congelados-em-2311)) |

## `scripts/acompanhamento/`

| Script | O que faz | Situação |
|---|---|---|
| `registrar.mjs` | A cada hora, grava a projeção dos eventos ativos e dos alertas do Censipam, e as detecções do GOES e do INPE; a cada 3 horas, dispara a captura do Sentinel-2 (`scripts/censipam/capturar_sentinel2.py --dias 14`) | em execução desde 22/11, com a captura desde 23/11 ([acompanhamento](../../docs/pesquisa/acompanhamento-ao-vivo.md)) |
| `conferir.mjs` | Mede quantas detecções novas caíram dentro da faixa projetada | ferramenta da validação ao vivo |

## `scripts/goes/`

| Script | O que faz | Situação |
|---|---|---|
| `goes.py` | Leitura do produto de fogo do GOES-East na grade de Roraima | ferramenta |
| `baixar_fdc.py` | Baixa o FDC do GOES nas horas dos casos longos e guarda o recorte | ferramenta da validação de 6 e 12 h |
| `series_goes.py` | Série horária de pixels de fogo em cada caso longo | ferramenta da validação de 6 e 12 h |

## `scripts/gpu/`

| Script | O que faz | Situação |
|---|---|---|
| `motor_gpu.py` | Cópia do motor em PyTorch, para a GPU | testado e não adotado: igual ao motor da demo, mas cerca de 30 vezes mais lento por caso ([motor na GPU](../../docs/pesquisa/motor-gpu.md)) |
| `despejar_paridade.mjs`, `paridade.py` | Prova de que a cópia dá a mesma hora de chegada que o motor JS | ferramenta da prova acima |
| `desempenho.py` | Mede o tempo da GPU por lote e precisão | ferramenta da prova acima |
