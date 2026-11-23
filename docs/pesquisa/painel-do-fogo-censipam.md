# Painel do Fogo do Censipam: o que o FAQ oficial diz

Lido em 21/11/2026 no [FAQ do Painel do Fogo](https://panorama.sipam.gov.br/painel-do-fogo/perguntas_frequentes.html), texto completo (perguntas 1 a 37). Substitui as deduções que fizemos só olhando os dados.

## Definições que o Propaga usa

| Conceito | Definição do Censipam | Pergunta |
|---|---|---|
| Evento de fogo | Polígono formado por pelo menos 3 focos de calor em área rural. Cada foco ganha um buffer de 400 m de raio; quando os buffers se cruzam e somam 1 km² ou mais, nasce o evento | 2, 6, 18 |
| Satélites | VIIRS (S-NPP, NOAA-20, NOAA-21) e MODIS (Aqua, Terra). Só o VIIRS inicia um evento; o MODIS só acrescenta a eventos existentes. O GOES atualiza a hora da última detecção, sem mudar o perímetro | 18, 20 |
| Área de influência | O polígono **não é a área queimada**. O buffer de 400 m cobre a incerteza de posição do foco (pixel de 375 m do VIIRS) | 3 |
| Superestimativa | Eventos pequenos ficam "consideravelmente superestimados"; nos grandes o erro é baixo. A área serve só para comparar eventos. Para área queimada, o Censipam indica o sistema ALARMES | 21 |
| Status | 1 = ativo (detecção nas últimas 24 h); 2 = em espera ou observação (mais de 24 h); 3 = extinto (5 dias sem detecção); 4 = extinto por fusão com outro evento | 19 |
| Frente de fogo 24 h | Focos de calor das últimas 24 horas, destacando a frente ativa de cada evento | 11 |
| Atualização | Até 8 passagens de satélites polares por dia. Atraso de 2 a 6 horas entre a detecção e o painel; com o GOES, a hora da última detecção pode atualizar a cada 10 minutos | 17, 20 |
| Horário | O painel mostra as horas em GMT-3 (Brasília). No WFS as datas vêm com sufixo Z; conferimos que batem com UTC (a última passagem VIIRS do dia em Roraima cai perto de 18h UTC) | histórico |

Há uma divergência dentro do próprio FAQ: a pergunta 6 diz que o evento é ativo com detecção nas últimas 48 h e em observação entre 2 e 4 dias; a pergunta 19 diz 24 h e 5 dias. Os dados de 21/11 batem com a pergunta 19.

## Alertas GOES

| Camada | O que é | Pergunta |
|---|---|---|
| Possíveis novos eventos | Agrupamento de detecções térmicas recorrentes do GOES-16 e GOES-19 (pixel de 2 km, imagem a cada 10 a 15 min). Exige pelo menos duas detecções na mesma área | 13 |
| Valor de confiança | **Probabilidade de o alerta virar evento de fogo confirmado nas próximas 12 horas**, calculada por agrupamento (K-Means) sobre o histórico. Abaixo de 40% é "alerta temporário" e some após 1 hora sem nova detecção | 13 |
| Atividade em eventos | Anomalia térmica da última hora cujo pixel GOES cruza um evento existente. O número exibido é a recorrência. Indica onde o fogo esteve ativo na última hora | 13 |
| Proximidade com rodovias | "Próximo" quando a frente de fogo está a até 3 km da rodovia; "sobre" quando a frente está em cima dela. Usa a frente, não o polígono, para não alertar sobre fogo que já passou | 15 |

## Evolução por passagem de satélite (`mv_indicadores_queimadas`)

Esta é a camada para a **validação** do Propaga. Tem uma linha por passagem de satélite e por evento, com a geometria acumulada até aquela passagem.

| Campo | Significado |
|---|---|
| `dt_passagem` | Data e hora da passagem |
| `q_focos` | Focos ativos naquela passagem |
| `area_acumulada_ha`, `geom_acumulada` | Área e perímetro do evento até a passagem |
| `delta_area_ha`, `delta_t_horas` | Crescimento e intervalo desde a passagem anterior |
| `ve_expansao_ha_hora` | Velocidade de expansão: crescimento dividido pelo intervalo |
| `frp_med` | Potência radiativa média do fogo |
| `pont_*`, `peso_global_passagem` | Notas de 0 a 100 do indicador de severidade para acionamento |

Exemplo real, evento 7223179 (ao norte de Boa Vista): 271 ha às 04h38 UTC de 20/11, 358 ha às 05h33, 444 ha às 06h17, sem crescimento às 12h23. Dá para simular a partir do perímetro de uma passagem e comparar com o da seguinte.

Há também `mv_indicadores_queimadas_archive` (2020 a 2023) e `tb_evento_extinto` (eventos extintos desde 2020), para escolher casos passados.

## Indicador de severidade

Modelado pelo método multicritério MACBETH, com consulta a quem combate o fogo. Usa quatro propriedades do evento: área acumulada, duração, crescimento desde a detecção anterior e intensidade (FRP). Serve para comparar eventos de uma mesma área, não como medida absoluta. Não considera vento, combustível nem relevo. É aí que o Propaga complementa o painel: ele projeta para onde o evento vai, com clima e combustível (pergunta 25).

## Validação e acesso

- **Validação dos eventos:** qualitativa, por sobrevoo com os bombeiros de Rondônia em 2021; quantitativa, comparando a contagem diária com o Amazon Dashboard em 2022. Não há estudo de erro de perímetro (pergunta 24).
- **Acesso:** o FAQ documenta os serviços WMS e WFS em `panorama.sipam.gov.br/geoserver/painel_do_fogo/` e orienta o uso em SIG. Não traz termos de licença. Contato: paineldofogo@sipam.gov.br (pergunta 27).
- **Download pelo painel:** só eventos ativos ou em observação, em KML (pergunta 26).
- **Focos de baixa latência:** o Censipam recebe o VIIRS direto nas suas antenas e publica focos cerca de 30 minutos após a passagem (perguntas 33 a 37). Não localizamos essa camada no WFS.

## Parceria com o IGNIS do CBMRR

A pergunta 14 descreve uma camada com as notificações de combate registradas pelo CBM-RR e processadas pelo sistema IGNIS nas últimas 24 horas, fruto de parceria entre o Censipam e o Corpo de Bombeiros de Roraima.

**Não usamos essa camada no Propaga.** São dados operacionais de um órgão público, de um sistema do próprio autor, e a regra do projeto deixa de fora os dados do IGNIS e do CBMRR. O regulamento do Hack Brasil não veda dado real de incidente: a restrição do item 6.9 é a dado pessoal na demo, e a do 6.2, a código anterior não público (leitura corrigida em `docs/competicao/regulamento.md`). A decisão de mencionar ou usar essa integração é do autor.

## O que muda no Propaga

1. O texto do alerta passa a dizer "chance de virar evento em 12 h", que é o que o número significa.
2. A validação (prevista para 24/11) usa `mv_indicadores_queimadas`: perímetro por passagem de satélite, em horas, e não por dia.
3. A premissa "a área do evento já queimou" é aproximada, sobretudo em eventos pequenos. A tela deve dizer "área de influência do evento".
4. O alerta de rodovia do Censipam (frente a até 3 km) é um bom modelo para o item "o que está no caminho do fogo".
