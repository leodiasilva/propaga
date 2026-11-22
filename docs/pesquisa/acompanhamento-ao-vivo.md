# Acompanhamento ao vivo

Validação para a frente, começada em 22/11/2026: a projeção é gravada **antes** de o fogo acontecer e conferida depois contra o que os satélites viram. Sugestão do dono, depois de ver, no painel do Censipam, atividade de fogo onde a projeção apontava.

## Como funciona

**`scripts/acompanhamento/registrar.mjs`** roda a cada hora. Para cada evento de fogo ativo do Censipam com frente nas últimas 24 h, ele:
- simula como a demo: mesmo motor, mesmos seis cenários, mesma previsão do Open-Meteo e mesma regra da mata pelos dias sem chuva;
- grava a hora de chegada do cenário provável e do pior caso.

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

## Cuidados na leitura

- Uma detecção a até 10 km da frente pode ser outro fogo, aceso depois. Nesse caso conta como erro, o que deixa a medida conservadora.
- À noite só o GOES (2 km) e as passagens do VIIRS da madrugada enxergam o fogo. Fogo pequeno à noite pode passar sem detecção.
- As projeções seguem os ajustes em uso no momento. Se a calibração mudar, a rodada registra a versão dos ajustes (`versaoDosAjustes`).

## Situação

- 22/11, 15h43 (Boa Vista): primeira rodada, com 18 projeções de 33 eventos ativos (os outros 15 não tinham frente nas últimas 24 h) e 753 detecções guardadas.
- Até o congelamento, em 27/11, dá para juntar de 4 a 5 dias de registro.
