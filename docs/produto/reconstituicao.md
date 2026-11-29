# Reconstituição de incêndios passados

**Situação:** desenho aprovado pelo autor em 22/11/2026 · Frente G · Decisão aprovada pelo autor: **híbrido** (área de influência para todos os eventos; cicatriz do Sentinel-2 nos de vitrine)

## Intenção

O autor quer escolher um incêndio que já aconteceu, pelo ID do Painel do Fogo ou pela data, e ver o fogo andar no mapa **dentro da cicatriz real**, hora a hora, com o vento e os demais dados que o motor já usa. A tela mostra em que ordem e a que horas cada pedaço queimou e o quanto o modelo acerta.

Isso responde ao critério de validação do concurso com algo que o júri vê, e serve depois do concurso para analisar como um incêndio andou.

**Não é previsão.** A forma do fogo já é conhecida; o que o modelo reconstrói é a ordem, a direção e o ritmo. A tela diz "reconstituição" e mantém separada da validação de projeção (62% dentro do dobro, ADR 0004).

## Metas, não metas e anti-metas

**Metas**
1. Busca por ID do Painel do Fogo e por data; abre a reconstituição em até 5 s com rede normal.
2. Animação do fogo avançando só dentro do domínio (cicatriz ou área de influência), com relógio em Boa Vista, setas de vento por hora e os perímetros observados por passagem de satélite.
3. Medida de acerto exibida e reproduzível: o mesmo código roda na tela e em script Node.
4. Todo evento do catálogo (3 passagens ou mais) tem reconstituição; de 8 a 10 eventos de vitrine têm cicatriz de imagem.
5. A tela sempre diz qual é a fonte do domínio.

**Não metas**
- Prever o futuro de um incêndio (isso é a aba Projeção).
- Cicatriz de imagem para os 17 mil eventos.
- Simular combate ou ação humana.
- Rodar Sentinel-2 no navegador: a cicatriz é preparada antes, por script.
- Eventos fora de Roraima.

**Anti-metas (falha mesmo que "funcione")**
- A reconstituição parecer previsão ou prometer acerto de projeção.
- Chamar de "cicatriz" o que é área de influência. O Painel do Fogo avisa que o polígono não é a área queimada (FAQ, pergunta 3).
- Esconder que eventos sem imagem ficam com o domínio mais largo do que o fogo real.
- Colocar na demo ou no repositório dado de combate do CBMRR, código de outro sistema da casa ou dado pessoal.

## O que foi medido antes de decidir (22/11)

A cicatriz mensal do MapBiomas Fogo (30 m, 2020 a 2026, já em disco) **não serve sozinha**. Em eventos de 300 a 3.000 ha, a cobertura mediana do perímetro do Censipam foi: fev/2024 22%, mar/2024 36%, mar/2025 1%, out/2025 0%, jan/2026 0%, fev/2026 26%, out/2026 26%. Nos meses sem cobertura, de 57% a 72% dos eventos não têm cicatriz alguma. Não há deslocamento de mês nem de posição (com 1 km de tolerância a cobertura chega a 100% onde há dado). Falta o fogo de capim, que queima e rebrota rápido, e há nuvem. Por isso o híbrido.

## Domínio: de onde vem a forma do fogo

| Fonte | Quando | Rótulo na tela |
|---|---|---|
| Cicatriz do Sentinel-2 (diferença de NBR antes e depois, 10 a 20 m) | eventos de vitrine, preparada por script | "Cicatriz de satélite (Sentinel-2)" |
| Cicatriz do MapBiomas Fogo (30 m, mensal) | vitrine, só onde a conferência visual aprovar | "Cicatriz mensal (MapBiomas)" |
| Perímetro final do Censipam | todos os outros eventos e reserva de qualquer vitrine | "Área de influência (Censipam)", com o aviso de que não é a área queimada |

A cicatriz de imagem é recortada pela área de influência do evento (mais uma folga de 400 m): fogo fora dela é outro fogo.

## Como funciona

1. **Dados do evento.** Passagens (`dt_passagem`, área, perímetro acumulado) do Painel do Fogo por `id_evento`, buscadas pelo navegador (testado: 1 s, 51 KB, acesso aberto) ou, nos de vitrine, de um pacote local. O catálogo (id, datas, passagens, área, centro) é estático, gerado dos dados já baixados (17.366 eventos desde jun/2023), e serve à busca por data.
2. **Clima.** Open-Meteo, hora a hora, nos horários do evento: API de arquivo (ERA5) para eventos com mais de 7 dias; API de previsão com `past_days` para os mais recentes. Os dias sem chuva da mata vêm da chuva dos 30 dias anteriores à data do evento.
3. **Grade.** A mesma janela de combustível (MapBiomas 2025, 111 m) e relevo (TOPODATA) da demo. Fora do domínio a classe vira "não queima".
4. **Ignição.** A primeira passagem do evento. As passagens seguintes servem de pontos de ignição extras para pedaços do domínio que o fogo não alcança a partir da ignição (ilha, salto de fogo), e a tela marca esses pedaços.
5. **Motor.** O mesmo `simular` da demo, com os ajustes calibrados, na janela do evento.
6. **Duas leituras do mesmo cálculo.**
   - *A cada passagem* (a medida): a cada observação, o motor parte do perímetro real e projeta até a observação seguinte. É o procedimento que a calibração validou, agora com o domínio limitado.
   - *Contínua* (a animação): uma corrida só desde a ignição. O tempo do motor é convertido em tempo real pelas passagens: a hora de cada célula é interpolada para que a área queimada coincida com a área observada em cada passagem. Esta leitura mostra ordem e direção; o ritmo vem das passagens, e a tela diz isso.

## Medidas exibidas

- **Erro de hora (mediana, em horas):** hora simulada da célula contra a hora da passagem em que ela entrou no perímetro observado (corrida *a cada passagem*, sem reescala).
- **Acerto da ordem:** correlação de postos entre a ordem simulada e a ordem observada das células (0 a 1).
- **Razão de velocidade:** área simulada que cresce em cada intervalo, dividida pela observada, na mesma corrida.
- Cada medida diz em quantas passagens se baseia. Eventos com poucas passagens mostram "amostra pequena".

## Interface

Novo modo no cabeçalho do mapa, ao lado da projeção: **Incêndios passados**. A ficha à direita e a régua do tempo são as mesmas da demo.

- **Busca:** campo de ID e seletor de data; a data lista os eventos com passagem naquele dia, por área, com município. Abaixo, "Casos de destaque" (a vitrine).
- **Vitrine sem rede:** os doze eventos de vitrine (oito da triagem de 22/11 e quatro dos maiores de 2024, 2025 e 2026, de 26/11) abrem com as passagens, o vento e a chuva guardados no site (`public/dados/reconstituicao/pacotes/`, ADR 0007), sem depender do Censipam nem do Open-Meteo; a ficha diz "dados guardados em DD/MM". Os demais eventos buscam na rede.
- **Mapa:** o simulado em cores de fogo (a animação atual), o perímetro observado de cada passagem como contorno que aparece na hora dela, o domínio hachurado e as setas de vento da hora.
- **Ficha:** fonte do domínio, linha do tempo das passagens, medidas, vento e umidade da hora, e o contraste "Simulação livre sem cicatriz" (opcional, ligável).
- **Celular:** a ficha vira folha, como na demo.
- Vocabulário: "reconstituição", "área de influência", "cicatriz de satélite". Nunca "previsão" nesta aba.

## O que substitui ou toca

Não substitui nada. Reaproveita `src/motor/`, `src/ui/animacao.js`, `src/ui/regua.js`, `src/censipam.js`, `src/rasterizar.js`, `src/clima.js` e a grade. **Atenção:** `src/motor/propagacao.js` e `src/cenarios.js` têm alterações não commitadas de outra frente em andamento; o trabalho novo vai em arquivos novos e só toca esses dois se for indispensável, depois de conferir com o autor.

## Aprendizado do usuário e glossário

Brigadistas e defesa civil entram pela busca e leem a ficha. O júri entra pelos casos de destaque. Termo novo para o glossário: **reconstituição** (fogo passado, forma conhecida) em oposição a **projeção** (fogo atual, forma desconhecida).

## Abordagens consideradas

| Abordagem | Resultado |
|---|---|
| Só a cicatriz do MapBiomas | Descartada: cobertura mediana de 0% a 36%, sem cicatriz em mais da metade dos eventos de vários meses. |
| Só a área de influência do Censipam | Funciona para todos, mas não é cicatriz e superestima eventos pequenos. Fica como base. |
| **Híbrido** (escolhida pelo autor em 22/11) | Área de influência para todos; cicatriz do Sentinel-2 nos de vitrine, com rótulo da fonte. |

## Fases e corte

| Fase | Quando | Pronto quando |
|---|---|---|
| 0. Triagem | dom 22/11 a seg 23/11, 12h | Teste em dezenas de eventos, com cena limpa antes e depois, e conferência visual. Sai a lista da vitrine e a fonte da cicatriz. **Sem isso, a vitrine usa MapBiomas dos meses com dado.** |
| 1. Núcleo | 22 e 23/11 | Funções puras e testes: pacote do evento, domínio, corrida, medidas; script do catálogo. Um evento real roda em Node com medida. |
| 2. Tela | 23 e 24/11 | Modo novo com busca, animação, perímetros e ficha. **Ponto de decisão na terça 24/11:** um evento real de ponta a ponta na tela; se não, a leitura contínua é cortada e fica só *a cada passagem*. |
| 3. Vitrine | 24 e 25/11 | 8 a 10 eventos de vitrine com cicatriz de imagem; leitura contínua com reescala. |
| 4. Entrega | 25 e 26/11 | Documentação, ADR 0006, CHANGELOG, cronograma; demo no ar em janela anônima (quarta ou quinta, a decisão de publicar é do autor). |

## Critérios de pronto

1. Busca por ID e por data abre a reconstituição em até 5 s.
2. De 3 a 10 eventos de vitrine animam dentro de cicatriz de imagem (Sentinel-2 ou MapBiomas), tantos quanto a triagem da Fase 0 aprovar, com a fonte rotulada (ver decisão 5).
3. Todo evento do catálogo com 3 passagens ou mais abre com a área de influência.
4. As três medidas aparecem e batem entre a tela e o script Node, em teste automatizado com um evento fixo.
5. Sem rede para o Censipam, os eventos de vitrine abrem do pacote local; os demais mostram aviso claro.
6. Lint, build e testes passam; demo conferida em janela anônima.
7. Documentação no mesmo commit: ADR 0006, esta página atualizada, CHANGELOG, cronograma, `docs/dados/fontes.md` (Sentinel-2, BDC, MapBiomas, Open-Meteo arquivo) e README.

## Restrições

- Regras da competição: só dados abertos; nada do CBMRR, do IGNIS ou de outros sistemas da casa; nenhum commit depois de 30/11, 23h59.
- Todo commit nasce neste repositório. **Sem push até o autor mandar** (decisão vigente).
- Limite conhecido: o combustível é o MapBiomas 2025 mesmo para eventos de 2023 e 2024; mudança de uso do solo nesse intervalo entra como erro. A tela avisa.
- Limite conhecido: o motor não tem ciclo diário de atividade (ver `satelites-de-fogo.md`); à noite ele superestima o avanço, o que a medida de erro de hora mostra.

## Decisões de construção (minhas, para o autor conferir)

Resultado da conferência por um leitor independente, em 22/11. Cada item é escolha minha, com o motivo, e o autor pode trocar.

1. **Ajustes do motor.** A reconstituição roda com o `src/motor/calibracao.json` commitado, o mesmo da demo, e grava a versão dos ajustes no resultado. O `decaimento` que outra frente está testando em `propagacao.js` só age se o ajuste existir; hoje não existe, então não entra. Se um dia for adotado, a reconstituição o herda pelo mesmo arquivo e as medidas são refeitas.
2. **Incerteza.** Reutiliza o processo separado da demo (`simulador.worker.js`) com os seis cenários. As medidas saem do cenário de referência; os cenários adversos aparecem como a hora mais cedo em que cada pedaço poderia ter queimado. Para não estourar os 5 s, o mapa e a animação abrem com a leitura contínua; as medidas da leitura *a cada passagem* são calculadas em segundo plano, com barra de progresso, e vêm prontas no pacote dos eventos de vitrine.
3. **O que conta como observado dentro de uma cicatriz de imagem.** Os perímetros por passagem são recortados pelo domínio. A leitura contínua faz a fração queimada do domínio coincidir com a fração observada (área recortada da passagem dividida pela área recortada final), de modo que a simulação cobre o domínio inteiro na última passagem.
4. **Tempo grosseiro do satélite.** A hora observada de uma célula é o intervalo entre a passagem anterior e a primeira passagem em que ela aparece. O erro de hora é a distância da hora simulada até esse intervalo (zero se cair dentro). O acerto da ordem usa correlação de postos que trata empates (Kendall tau-b). Células que a corrida não alcança antes da passagem seguinte não recebem erro inventado: entram numa quarta medida, "alcançou X% das células novas no intervalo".
5. **Se a cicatriz de imagem não ficar boa.** O critério de pronto 2 passa a ser "de 3 a 10 eventos de vitrine, tantos quanto a imagem permitir, cada um com o domínio realmente usado rotulado na tela". Nunca se escreve "cicatriz de satélite" sobre área de influência. A Fase 0 tem prazo até segunda 23/11, 12h.

## Fase 0: situação em 22/11 (teste feito, ainda não aprovado)

Evento 6484309 (16 a 22/02/2026, 2.042 ha, 43 passagens), cicatriz por diferença de NBR contra o perímetro do Censipam:

| Imagem | Resultado |
|---|---|
| Mosaicos de 16 dias do Brazil Data Cube (banda NBR pronta, 10 m, leitura por trecho funciona) | 41% do perímetro com dNBR acima de 0,1; só 22% da cicatriz detectada cai dentro do perímetro |
| Cenas individuais do Sentinel-2 L2A (Element84, 20 m, com máscara de nuvem) | só 42% dos pixels do perímetro sem nuvem; 46% deles com dNBR acima de 0,1; 45% da cicatriz detectada dentro do perímetro |

Leitura: o acesso técnico funciona nas duas fontes, mas o contraste do fogo de capim é fraco e há nuvem, e o perímetro do Censipam superestima. **Um evento não decide.** A Fase 0 continua como triagem: rodar o mesmo teste em dezenas de eventos candidatos, escolher só os que têm cena limpa antes e depois e conferir visualmente. Os limiares e a fonte (cena ou mosaico) saem dessa triagem.

## Fica para quem constrói

Cores e hachuras; formato exato do pacote de vitrine; limiar de folga do recorte; a regra de escolha dos eventos de vitrine (sugestão: pelo menos 6 passagens, 300 a 3.000 ha, céu limpo antes e depois); nomes dos arquivos e funções.
