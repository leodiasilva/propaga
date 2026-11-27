# Global Fire Atlas em Roraima: referência independente do Painel do Fogo (26/11/2026)

Sugestão do parecer de uma pesquisadora de fogo na Amazônia (26/11): comparar o Propaga e o Painel do Fogo com uma referência que não venha do Censipam. O [Global Fire Atlas](https://zenodo.org/records/11400062) (Andela e outros, 2019; versão de 09/04/2024, MODIS coleção 6.1, CC BY 4.0) separa incêndios individuais a partir da área queimada do MODIS (500 m, dia da queima) e dá a cada um área, duração, velocidade média da frente (km/dia) e cobertura do solo. Script: `scripts/calibracao/gfa_roraima.py`, sobre os pontos de ignição (`SHP_ignitions.zip`, 802 MB, MD5 conferido com o Zenodo). Os pontos ficam em `dados/brutos/gfa/`, fora do repositório.

**O que o Atlas não faz:** é diário. Não valida as faixas de 3, 6 nem 12 h, e a velocidade dele é a média do dia, não a da frente ativa que o motor simula. O registro público vai só até fevereiro de 2024: a temporada 2023-24 está cortada antes de março de 2024, o mês com mais casos no Censipam.

## 1. Os incêndios de Roraima de 2002 a 2024

17.456 incêndios com ponto de ignição dentro do estado.

- **Metade está no piso de medida.** A menor velocidade possível é um pixel por dia (0,25 a 0,46 km/dia, conforme a direção), e 49% dos incêndios estão nela. Como no Painel do Fogo (o piso de 377 m entre passagens, na [calibração](calibracao.md)), o fogo pequeno não tem velocidade medida, só um limite de cima.
- **A temporada de El Niño de 2023-24 teve a frente mais rápida da série,** mesmo cortada em fevereiro: mediana de 0,65 km/dia (as outras 22 temporadas ficam entre 0,46 e 0,61), percentil 95 de 2,07 km/dia (só 2019-20 passa, com 2,20) e o maior incêndio dos 23 anos, 223 km². A de 2015-16, o outro El Niño forte, não se destaca na velocidade (0,46; 1,65), mas teve 1.758 incêndios, a segunda maior contagem.
- **Por cobertura** (MCD12Q1; em 2023-24 a maior parte saiu "sem classe", porque a cobertura de 2024 não existia quando o Atlas foi feito):

| Cobertura | Incêndios | Velocidade, mediana / P95 / máx. (km/dia) | Duração, mediana / P95 (dias) |
|---|---|---|---|
| Floresta, anos de El Niño forte | 876 | 0,46 / 1,55 / 3,91 | 2 / 22 |
| Floresta, outros anos | 2.571 | 0,46 / 1,45 / 3,35 | 1 / 23 |
| Savana arborizada, El Niño | 311 | 0,46 / 1,60 / 3,37 | 2 / 20 |
| Savana arborizada, outros | 1.516 | 0,46 / 1,31 / 4,64 | 3 / 18 |
| Campo (o lavrado de capim), El Niño | 682 | 0,55 / 1,89 / 6,95 | 3 / 16 |
| Campo, outros | 10.141 | 0,58 / 1,94 / 8,11 | 3 / 16 |

**Para o Propaga:**
- O fogo na mata de Roraima dura muito mais do que anda: 5% dos incêndios em floresta passam de 3 semanas, com velocidade média de cerca de 1,5 km por dia no percentil 95. Em minutos, 1,5 km/dia é cerca de 1 m/min de média nas 24 horas, contra 4,6 a 6,6 m/min observados na frente ativa entre passagens de até 3 horas (calibração, secura da mata). A diferença é a esperada para um fogo que anda poucas horas por dia e para à noite, e é a mesma razão pela qual a tela trata as faixas de 6 e 12 h como alcance possível.
- No campo, o percentil 95 (1,9 km/dia) não muda com o El Niño: o capim seca em horas em qualquer ano. Na floresta e na savana arborizada, o El Niño sobe o percentil 95 (de 1,45 para 1,55 e de 1,31 para 1,60). É a mesma direção do limiar dos dias sem chuva, que pesa mais na mata que no lavrado.
- Nada disso muda o motor: a velocidade diária não calibra a de 3 h.

## 2. Painel do Fogo contra Atlas, de junho de 2023 a fevereiro de 2024

O catálogo dos incêndios passados (eventos do Censipam com 100 ha ou mais) foi casado com o Atlas pelo lugar (ponto de ignição a até 2 km, ou a até duas vezes o raio equivalente da área do evento) e pela data (períodos que se cruzam, com 2 dias de folga).

| Eventos do Censipam | Eventos | Com incêndio do Atlas | Área do Atlas ÷ área do Censipam, mediana (P95) |
|---|---|---|---|
| 100 a 500 ha | 1.762 | 228 (13%) | 1,24 (14,1) |
| 500 ha ou mais | 371 | 226 (61%) | **0,82** (4,8) |

- **Nos eventos grandes, a área de influência do Censipam é, na mediana, cerca de 20% maior que a área queimada do MODIS.** É a mesma direção do que se viu na imagem do Sentinel-2 ([estudo](sentinel2-painel-do-fogo.md)): a área do Painel do Fogo é a área de influência dos focos, não a cicatriz. A medida agregada da reconstituição, que compara com a área do Censipam, está do lado de cima.
- **Nos eventos pequenos o Atlas quase não vê** (13%): o pixel de 500 m tem 21 ha, e a área queimada do MODIS perde o fogo pequeno e rápido. Quando acha, a área sai maior (1,24), porque um pixel parcial conta inteiro e o casamento pode somar fogos vizinhos.
- A duração não se compara bem: o incêndio do Atlas dura, na mediana, 2,7 vezes o evento do Censipam casado com ele. Um incêndio do Atlas junta queimas vizinhas em dias seguidos, e o Censipam pode separar o mesmo fogo em mais de um evento. Fica como pergunta, não como medida.

## Decisão

Nenhuma mudança no motor, na calibração nem na tela. O Atlas confirma três coisas que a tela já diz: o horizonte longo é alcance possível e não velocidade, a área do Painel do Fogo é de influência e fica acima da queimada, e 2023-24 foi um ano de fogo mais rápido que o comum. A plataforma fogoemfoco.org, citada no parecer, mostra a taxa de crescimento por município em área por dia (km²/dia), não a velocidade da frente; não serve como velocidade nem como pior caso no motor.

**Pendência para depois do concurso:** com o perímetro diário do Atlas (`SHP_perimeters.zip`, 2,8 GB) dá para comparar a forma do fogo de 24 h ou mais com a reconstituição dos incêndios passados de 2023-24.
