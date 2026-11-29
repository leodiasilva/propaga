# Acompanhamento ao vivo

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
