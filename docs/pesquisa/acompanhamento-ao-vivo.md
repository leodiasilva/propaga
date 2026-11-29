# Acompanhamento ao vivo

> **Sobre os nomes.** Este documento usa "cenário provável" e "pior caso", os nomes da época. Desde 29/11/2026 a tela e o README dizem "cenário de referência" e "cenários adversos" ([ADR 0008](../produto/decisoes/0008-revisao-da-validacao-e-limites-de-uso.md)).

Validação para a frente, começada em 22/11/2026: a projeção é gravada **antes** de o fogo acontecer e conferida depois contra o que os satélites viram. Sugestão do autor, depois de ver, no painel do Censipam, atividade de fogo onde a projeção apontava.

## Como funciona

**`scripts/acompanhamento/registrar.mjs`** roda a cada hora. Para cada evento de fogo ativo do Censipam com frente nas últimas 24 h, ele:
- simula como a demo: mesmo motor, mesmos seis cenários, mesma previsão do Open-Meteo e mesma regra da mata pelos dias sem chuva;
- grava a hora de chegada do cenário provável e do pior caso.

Desde 22/11, a cada hora ele projeta também os **alertas de possível novo evento do GOES**: o fogo mais novo, que ainda não virou evento. A ignição é o próprio polígono do alerta. Assim a antecipação fica medida no estágio mais cedo possível. A conferência separa os resultados de eventos e de alertas.

Na mesma rodada, ele guarda as detecções do momento:
- a atividade do GOES nos eventos na última hora (`mv_alertas_goes_atividade_eventos`, Censipam);
- os alertas de possível novo evento (`mv_alertas_goes_novos_eventos`, Censipam);
- os focos de todos os satélites das últimas 48 h em Roraima (`focos_48h_br_todosats`, BDQueimadas/INPE).

**`scripts/acompanhamento/conferir.mjs`** cruza as duas coisas. Para cada projeção e cada horizonte (3, 6 e 12 h), toma as detecções novas:
- detectadas depois do instante da projeção e até o horizonte;
- a até 10 km da frente;
- fora da área que o evento já tinha.

Para cada uma, verifica se a projeção alcançou aquele ponto até o horizonte, no cenário provável e no pior caso. A tolerância é de cerca de 330 m, porque o pixel do VIIRS tem 375 m. O resultado traz a porcentagem de acerto por horizonte e uma lista de exemplos, que são os candidatos para o vídeo.

Os dados ficam em `dados/acompanhamento/`, fora do git.

## Captura do Sentinel-2 na mesma rotina (23/11/2026)

O registrador dispara `python scripts/censipam/capturar_sentinel2.py --dias 14` na primeira rodada e depois **a cada 3 rodadas** (`--sentinel2-a-cada N`; `0` desliga). O mosaico do Painel do Fogo muda uma vez por dia, então de 3 em 3 horas basta: cerca de 8 MB por dia pedidos ao Censipam, contra 25 MB de hora em hora, e nenhuma passagem se perde, porque cada imagem fica no painel até a passagem seguinte da mesma órbita.

A captura é um processo à parte:
- a rodada do registrador não espera por ela;
- se o Censipam falhar, o script sai com erro, o registrador anota a linha `sentinel2: saiu com código 1` e segue;
- não começa outra captura enquanto a anterior roda (a primeira depois de uma passagem nova pode levar cerca de 45 min);
- grava em `dados/brutos/sentinel2_painel/` (fora do git): uma linha por rodada em `rodadas.ndjson` e a saída do script em `captura.log`.

## Como religar depois de reiniciar a máquina

Na pasta do projeto, num terminal que fique aberto:

```
node scripts/acompanhamento/registrar.mjs --intervalo-min 60 >> dados/acompanhamento/registro.log 2>&1
```

O mesmo comando liga as projeções horárias e a captura do Sentinel-2. Para conferir que está vivo:
- `dados/acompanhamento/registro.log` ganha uma linha por hora, e uma linha `sentinel2: ok em N s` a cada 3 horas;
- `dados/brutos/sentinel2_painel/rodadas.ndjson` ganha uma linha a cada 3 horas.

Precisa do Node e do `python` no caminho do sistema (o script de captura só usa a biblioteca padrão).

## Cuidados na leitura

- Uma detecção a até 10 km da frente pode ser outro fogo, aceso depois. Nesse caso conta como erro, o que deixa a medida conservadora.
- À noite só o GOES (2 km) e as passagens do VIIRS da madrugada enxergam o fogo. Fogo pequeno à noite pode passar sem detecção.
- As projeções seguem os ajustes em uso no momento. Se a calibração mudar, a rodada registra a versão dos ajustes (`versaoDosAjustes`).

## Caso ilustrativo: evento 7227805, 22/11/2026

O autor simulou o evento 7227805, a leste de Boa Vista, e viu a projeção cobrir, nas faixas de 3 e 6 h, um alerta de possível novo evento do GOES.

| Hora (Boa Vista) | O que aconteceu |
|---|---|
| 21/11, 13h00 | Início do evento |
| 22/11, 12h41 | Nova frente detectada |
| 22/11, 13h00 | Primeira detecção do alerta do GOES, a 0,7 km do evento (0,43 km²) |
| 22/11, 15h10 | O alerta soma 9 detecções, com 49% de chance de virar evento |

**Ressalva:** a frente de 12h41 leva algumas horas para entrar no painel do Censipam, e o alerta já existia quando a projeção foi feita. O caso mostra que a projeção **concorda** com o fogo novo visto pelo satélite. Não prova que ela o **anteviu**. A prova de antecipação vem do registro automático, que grava a projeção antes das detecções.

## Situação

- 22/11, 15h43 (Boa Vista): primeira rodada, com 18 projeções de 33 eventos ativos (os outros 15 não tinham frente nas últimas 24 h) e 753 detecções guardadas.
- Até o congelamento, em 27/11, dá para juntar de 4 a 5 dias de registro.

## Avaliação prospectiva: regra fixada antes de medir (29/11/2026)

Escrita e registrada em commit **antes** de rodar a conferência. Até aqui a conferência só tinha sido rodada uma vez, em 22/11, com uma rodada e nenhum horizonte vencido: ninguém viu o resultado destas projeções. É o único conjunto do projeto que nunca foi consultado.

**O que entra.** As rodadas gravadas com os ajustes adotados (`versaoDosAjustes` igual à data do `src/motor/calibracao.json`, de 23/11/2026): 21 rodadas, de 23/11 às 18h21 UTC a 27/11 à 1h35 UTC. As 25 rodadas anteriores usaram ajustes que foram abandonados e ficam fora. Projeções de eventos são a medida principal; as de alertas do GOES saem à parte.

**A medida,** como definida em 22/11 no `conferir.mjs`, sem mudança: para cada projeção e horizonte (3, 6 e 12 h) com o horizonte vencido e rodada posterior, contam as detecções novas (focos do INPE de todos os satélites e atividade do GOES) feitas depois do instante da projeção e até o horizonte, a até 10 km do ponto do evento e fora da área que ele já tinha. A detecção está "dentro" se a projeção alcança, até o horizonte, alguma célula a até 3 células dela (cerca de 330 m).

**Três perguntas, nesta ordem:**

1. **Cobertura.** Que fração das detecções novas caiu dentro do cenário provável e dentro do pior caso, em cada horizonte?
2. **Custo da cobertura.** Quanta área cada cenário projetou para isso (hectares por projeção, mediana)? Uma mancha enorme cobre tudo sem prever nada.
3. **Habilidade.** O motor cobre mais detecções do que um **anel de mesma área**? O anel é a referência sem modelo: cresce igual para todos os lados a partir da área que o evento já tinha, até ter o mesmo número de células novas que a projeção do motor naquele horizonte. Vento, vegetação e relevo não entram nele. A mesma tolerância de 3 células vale para os dois.

**Como decidir a pergunta 3.** A diferença (cobertura do motor menos cobertura do anel) sai com intervalo de 95% por reamostragem dos **eventos** (4.000 vezes, semente fixa), porque as projeções de hora em hora do mesmo evento não são independentes. Se o intervalo ficar todo acima de zero, o motor mostrou habilidade de direção e forma nesse horizonte. Se incluir zero, a habilidade não foi mostrada. Se ficar todo abaixo de zero, o anel foi melhor. Vale para o provável e para o pior caso, separados.

**O que fica dito de antemão:**

- **O resultado é publicado como sair,** no README e na tela, inclusive se o anel empatar ou ganhar.
- **Nada no motor muda por causa dele.** Não há adoção em jogo.
- **Análises a mais** (só focos de órbita polar, sem o GOES de 2 km; por vegetação; por dia) podem ser feitas depois, e ficam marcadas como exploratórias, feitas depois de ver o resultado principal.
- **Limites conhecidos antes de medir:** são 21 rodadas em cerca de três dias de novembro, no começo da seca, com intervalos irregulares; uma detecção a até 10 km pode ser outro fogo, o que conta como erro para o motor e para o anel; o fogo que não foi detectado não entra; projeções em que o provável não avança têm anel de raio zero e contam como estão.

Script: `scripts/acompanhamento/conferir_prospectivo.mjs`.

## Avaliação prospectiva: resultado (29/11/2026)

Rodada depois do commit da regra (`00474bd`, 29/11 às 12h03 de Boa Vista), sem mudança no script. 21 rodadas com os ajustes adotados, 14.599 detecções guardadas.

**Projeções de eventos** (medida principal):

| Horizonte | Projeções e eventos | Detecções novas | Área projetada, mediana: provável e pior caso | Provável: motor e anel | Diferença (95% por evento) | Pior caso: motor e anel | Diferença (95% por evento) |
|---|---|---|---|---|---|---|---|
| 3 h | 1.112 de 146 | 1.422, em 48 eventos | 235 e 880 ha | 20,8% e 25,5% | −4,7 pontos (−14,4 a +1,5) | 44,1% e 44,8% | −0,7 (−8,6 a +7,2) |
| 6 h | 1.073 de 129 | 2.558, em 49 | 641 e 2.658 ha | 27,2% e 31,0% | −3,7 (−13,0 a +3,1) | 56,3% e 56,1% | +0,2 (−7,8 a +8,3) |
| 12 h | 1.073 de 129 | 3.707, em 52 | 1.918 e 8.263 ha | 39,2% e 39,1% | +0,1 (−10,1 a +7,4) | 69,5% e 71,9% | −2,3 (−10,8 a +5,3) |

**Projeções de alertas do GOES** (à parte; 278 projeções de 83 alertas):

| Horizonte | Detecções novas | Provável: motor e anel | Diferença (95%) | Pior caso: motor e anel | Diferença (95%) |
|---|---|---|---|---|---|
| 3 h | 361, em 24 alertas | 24,7% e 18,8% | +5,8 (−7,7 a +16,7) | 58,7% e 64,5% | −5,8 (−19,4 a +5,3) |
| 6 h | 600, em 29 | 40,3% e 30,7% | +9,7 (−3,4 a +19,9) | 63,3% e 72,7% | −9,3 (−22,0 a +0,7) |
| 12 h | 906, em 31 | 53,1% e 52,2% | +0,9 (−8,9 a +15,4) | 75,6% e 84,8% | −9,2 (−23,5 a −0,2) |

**Resposta às três perguntas, pela regra:**

1. **Cobertura.** Das detecções novas a até 10 km, o cenário provável alcançou 21% em 3 h, 27% em 6 h e 39% em 12 h. O pior caso alcançou 44%, 56% e 70%.
2. **Custo.** O pior caso projeta cerca de quatro vezes a área do provável (880 contra 235 ha em 3 h; 8.263 contra 1.918 ha em 12 h).
3. **Habilidade.** **Não foi mostrada.** Em nenhum horizonte o motor cobriu mais detecções que um anel de mesma área, nem no provável nem no pior caso: todos os intervalos das projeções de eventos incluem zero. Nos alertas, o anel foi melhor que o pior caso em 12 h (intervalo todo abaixo de zero).

**O que isso quer dizer.** Nestes três dias, a direção e a forma que o vento, a vegetação e o relevo dão à mancha não fizeram o motor acertar mais do que crescer igual para todos os lados. O teste compara a forma com a de um anel que usa a área do próprio motor; por isso não diz se a área projetada está certa, só que a forma não ajudou. É coerente com o que a calibração já tinha visto por outro caminho: o crescimento que o satélite registra entre passagens aparece num anel em volta do perímetro, e a maior parte fora do setor do vento ([calibracao.md](calibracao.md), escolha final).

**A cobertura do pior caso é bem menor aqui (44% em 3 h) do que no teste retrospectivo (87%).** As duas medidas não são a mesma coisa. Lá, conta se o avanço máximo simulado chegou à distância do avanço observado, em qualquer direção. Aqui, cada detecção precisa cair dentro da mancha, no lugar certo, e uma detecção a até 10 km que seja outro fogo conta como erro. A projeção também parte da última frente conhecida, que pode ter muitas horas.

**Limites, os mesmos escritos antes de medir:** três dias de novembro, 48 a 52 eventos com detecção nova, intervalos largos. O resultado diz que a habilidade de direção não foi mostrada; não diz que ela não existe.

**Exploratório, feito depois de ver o resultado:** tirando a média por evento em vez de somar as detecções (48 eventos, 3 h), o quadro é o mesmo: provável 25%, anel 33%, pior caso 44%. Em 128 das 1.112 projeções de 3 h o cenário provável não avançava.

Arquivo: `dados/acompanhamento/conferencia_prospectiva.json`, fora do git.

## Análise posterior: a referência corrigida (29/11/2026, à tarde)

**Não é o resultado registrado.** Foi feita depois de ver o resultado acima, a pedido de uma segunda auditoria externa, que apontou dois defeitos no anel de referência. O resultado original fica como está; esta seção mede o tamanho dos defeitos e o que muda sem eles. Com ela, este conjunto deixa de ser "nunca consultado".

**Os dois defeitos, confirmados** (`scripts/acompanhamento/conferir_prospectivo_posterior.mjs`):

1. **O anel não tinha a mesma área.** O raio era a distância da última célula contada, e todas as células empatadas nessa distância entravam. No cenário provável em 3 h, o anel ficou 9% maior que a mancha do motor na soma das projeções (mediana de 4%; em uma de cada dez projeções, mais que o dobro, nas manchas pequenas). No pior caso e nos horizontes longos, a diferença é de 0% a 3%.
2. **A tolerância favorecia o anel.** A detecção conta como alcançada se houver célula projetada a até 3 células dela. Na área que o evento já tinha, o anel sempre tinha célula; o motor só tinha perto da frente de fogo. Uma detecção colada no perímetro antigo contava para o anel mesmo com raio zero.

**A comparação corrigida:** anel com exatamente o mesmo número de células novas (empates desfeitos pelo índice da célula) e, para os dois lados, só células fora da área que o evento já tinha.

| Projeções de eventos | Provável: motor e anel | Diferença (95% por evento) | Publicado | Pior caso: motor e anel | Diferença (95% por evento) | Publicado |
|---|---|---|---|---|---|---|
| 3 h | 19,2% e 19,3% | −0,1 (−4,5 a +3,3) | −4,7 | 44,1% e 43,7% | +0,4 (−7,1 a +8,0) | −0,7 |
| 6 h | 26,3% e 27,1% | −0,8 (−7,5 a +4,6) | −3,7 | 56,3% e 55,3% | +1,0 (−6,5 a +8,9) | +0,2 |
| 12 h | 38,7% e 35,7% | +3,0 (−5,8 a +10,0) | +0,1 | 69,5% e 71,1% | −1,6 (−9,8 a +5,8) | −2,3 |

Nos alertas do GOES, a correção muda pouco: o pior caso em 12 h continua abaixo do anel (−9,2; −23,5 a −0,2).

**O que muda e o que não muda.** A desvantagem de quase 5 pontos do cenário provável em 3 h era, em boa parte, defeito da referência: corrigida, a diferença fica perto de zero, o que não prova que os dois sejam iguais. **A conclusão é a mesma:** em nenhum horizonte o motor cobriu mais detecções que o anel, e todos os intervalos das projeções de eventos incluem zero. A habilidade de direção e forma continua não mostrada.

**Quantas observações há de fato.** As 21 rodadas guardaram 14.599 detecções, das quais 729 distintas entraram na medida. Cada uma conta em várias projeções (o mesmo evento é projetado de hora em hora, e cada projeção tem três horizontes): são 9.554 associações entre detecção, projeção e horizonte. A reamostragem por evento trata parte dessa dependência, não toda: eventos vizinhos podem dividir as mesmas detecções.

**Por fonte da detecção** (exploratório). As detecções vêm de duas camadas: os focos do INPE de todos os satélites, que já incluem o GOES-19, e a atividade do GOES publicada pelo Censipam. O mesmo fogo pode aparecer nas duas. Separando, na comparação corrigida:

| Projeções de eventos, cenário provável | Focos do INPE: diferença (95%) | GOES do Censipam: diferença (95%) |
|---|---|---|
| 3 h | +1,1 (−2,6 a +4,1), em 1.151 | −5,5 (−18,0 a +2,9), em 271 |
| 6 h | 0,0 (−6,7 a +5,1), em 2.229 | −6,4 (−20,1 a +2,9), em 329 |
| 12 h | +3,9 (−5,4 a +11,1), em 3.376 | −5,1 (−19,5 a +5,2), em 331 |

O motor vai um pouco melhor contra os focos do INPE e pior contra o GOES do Censipam, cujo ponto é o centro de um polígono de cerca de 2 km. Nenhum intervalo sai de zero. A tolerância de 3 células é a mesma para os dois sensores, o que não reflete a incerteza de cada um; ela foi fixada em 22/11 e não foi mexida.

**O que este teste não mede.** O anel usa a área que o próprio motor projetou. Por isso o teste compara só a forma: não diz se a área projetada está certa, nem se é melhor que a de uma referência independente.

**Para refazer:** a tabela [prospectivo_por_projecao.csv](../reproducao/prospectivo_por_projecao.csv) tem uma linha por projeção e horizonte, com as contagens de cada variante e de cada fonte, e `node scripts/reproducao/resumir_prospectivo.mjs` refaz dela as tabelas e os intervalos desta seção e da anterior. Em 29/11 à tarde, os intervalos da análise posterior foram recalculados com 4.000 reamostragens, como os do resultado registrado (antes, 3.000): mudaram até 0,5 ponto, e nenhuma conclusão.
