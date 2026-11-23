# O que foi testado e não entrou

Índice dos experimentos que não foram adotados no Propaga, cada um com o que testou e por que ficou de fora. Estão aqui porque resultado negativo também é resultado: mostram o que já foi tentado e evitam repetir o teste.

A regra foi sempre a mesma: **só entra o que baixa o erro nos incêndios que o modelo nunca viu, sem aumentar o erro perigoso** (simular menos da metade do que o fogo andou). Nos experimentos mais recentes, a regra de adoção foi escrita antes de medir.

Os scripts ficam onde sempre estiveram, em `scripts/`, para o teste poder ser repetido.

## No motor

| Experimento | O que testou | Por que não entrou | Onde está |
|---|---|---|---|
| Umidade do capim pelo déficit de pressão de vapor (variante C) | Trocar a relação de McArthur pela de Resco de Dios e outros (2015) | Errou mais no teste: 55% dentro do dobro contra 62%; no lavrado, 46% contra 60% | [calibracao.md](calibracao.md), "Umidade do capim" |
| Tempo desde a última queima (variante E) | Lavrado queimado há pouco tem menos capim e o fogo seguinte anda mais devagar (cicatrizes mensais do MapBiomas) | O ganho no teste foi mínimo e não mudou a fração dentro do dobro (62% com e sem) | [calibracao.md](calibracao.md), "Tempo desde a última queima" |
| Cura do capim pelo NDVI (variante F) | Trocar a cura fixa de 95% pela medida por satélite (MODIS) em cada caso | Errou quase o dobro no teste | [calibracao.md](calibracao.md), "Cura do capim pelo NDVI" |
| Ciclo dia e noite (variantes G e G2) | Aplicar a todas as vegetações a curva de atividade por hora medida em 112.894 focos do GOES | Acertava os avanços longos (56%) e estragava os curtos (24%); com peso igual para os dois, o próprio ajuste desligou o ciclo | [calibracao.md](calibracao.md), "Projeção de 6 e 12 h" |
| Atrito de estradas e rios (variante H) | Fazer o fogo perder velocidade ao cruzar estradas e rios | Sem efeito em 3 horas: nesse prazo o fogo raramente chega a uma estrada. O efeito existe no perímetro final, ao longo de dias ([barreiras.md](barreiras.md)) | [calibracao.md](calibracao.md), "Projeção de 6 e 12 h" |
| Meia-vida do fogo (4 h, e depois 1,2 h na variante I) | Fazer o fogo enfraquecer com as horas, para a projeção de 6 a 12 h parar de exagerar | Levava o acerto longo a 59%, mas reproduzindo o ruído do satélite, e errava para menos nos fogos que seguem ativos: 24% de erro perigoso na seca de El Niño de 2023-24, contra 1,6% do motor adotado | [calibracao.md](calibracao.md), "Escolha final do motor" |
| Mata que apaga à noite | Fazer a umidade do chão da mata seguir a umidade do ar hora a hora | A mata não chega a parar nas noites de Roraima; o acerto longo foi de 7,1% para 7,5% no treino, e a regra pedia 10 pontos a mais | [experimento-mata-a-noite.md](experimento-mata-a-noite.md) |

## Em dados e fontes

| Experimento | O que testou | Por que não entrou | Onde está |
|---|---|---|---|
| Registros de combate na calibração | Separar o fogo combatido do fogo livre | Não são dado aberto; um teste exploratório fora do repositório deu negativo e nada dele entrou no projeto | [ADR 0005](../produto/decisoes/0005-dados-de-combate-na-calibracao.md) |
| Dados do Ibama (SISFOGO e painéis do Prevfogo) | Usar ocorrências e queimas prescritas para rotular casos | Não servem para rotular os casos; servem só para conferir a ordem de grandeza | [ibama-sisfogo.md](ibama-sisfogo.md) |
| Estações de superfície | Corrigir o vento e a umidade da previsão perto do fogo | Quase não há estação aberta medindo em Roraima | [estacoes-roraima.md](estacoes-roraima.md) |
| Sentinel-2 do Painel do Fogo para o passado | Usar as imagens do Censipam para medir incêndios antigos | A camada só guarda a imagem mais recente de cada órbita. Entrou só como imagem recente na tela | [sentinel2-painel-do-fogo.md](sentinel2-painel-do-fogo.md) |

## Em recursos do produto

| Experimento | O que testou | Por que não entrou | Onde está |
|---|---|---|---|
| Motor na placa de vídeo (GPU) e mapa de probabilidade | Rodar centenas de cenários para pintar a chance de o fogo chegar a cada ponto | O motor na GPU dá o mesmo resultado, mas é cerca de 30 vezes mais lento por caso; fica para depois do concurso | [motor-gpu.md](motor-gpu.md) |
| Validação longa filtrada pelo GOES | Medir o acerto de 6 a 12 h só nos fogos que o GOES via ativos | Não devolveu a medida de velocidade: o GOES diz que há fogo, não que a frente andou. Ficou como diagnóstico | [satelites-de-fogo.md](satelites-de-fogo.md), seção 3 |
| Alertas próprios de fogo novo pelo GOES | Avisar de fogo novo antes do painel oficial | Fora do escopo do concurso | [satelites-de-fogo.md](satelites-de-fogo.md), "Ideia para depois do concurso" |

## O que ficou em aberto

- **A projeção de 6 a 12 horas continua exagerando** (mediana de 6,7 vezes o observado). A explicação que sobrou é o piso de medida do satélite: a velocidade da mata foi ajustada em avanços curtos que medem, em boa parte, o ruído de posição. O caminho é ajustar com o ruído dentro do modelo da medida, o que mexe no curto prazo e fica para depois do concurso.
- **Seca acumulada da mata em ano de El Niño:** a regra dos dias sem chuva não vê a seca de meses. Fica para depois do concurso.
