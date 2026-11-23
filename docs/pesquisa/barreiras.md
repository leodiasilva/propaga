# O fogo para nas estradas e nos rios?

Estudo de 22/11/2026 (`scripts/calibracao/barreiras.py`) com o perímetro final de 5.130 eventos de fogo do Censipam em Roraima (de 06/2023 a 11/2026), com pelo menos 25 ha cada. Pergunta do autor, que sugeriu separar as estradas e os rios pela largura.

## Método

O jeito ingênuo, contar os perímetros que encostam numa estrada, engana: muita gente põe fogo perto da estrada, então o fogo começa perto dela. Por isso o estudo usa o **perfil de densidade em volta do perímetro**:

- para cada faixa de 200 m de distância ao perímetro (negativa dentro da área queimada), mede a fração de células com estrada ou rio;
- divide essa fração pela mesma medida longe do fogo, de 1 a 3 km fora do perímetro.

**Como ler a razão:**

| Razão dentro da área queimada | O que indica |
|---|---|
| 1 | a linha não muda nada: o fogo passa por cima dela como se não existisse |
| menor que 1 | há menos estrada ou rio dentro do queimado do que fora, ou seja, o fogo tende a parar nela |
| maior que 1 | há mais estrada dentro, o que é sinal de ignição na beira da estrada |

O perímetro do Censipam é um buffer de 400 m em volta dos focos, então a borda real do fogo fica até 400 m para dentro da linha. "Dentro" quer dizer a mais de 600 m da linha, para o lado de dentro.

**Classes:**
- **Estradas, do SIGGARR (FEMARH):** rodovia federal (BR-174, BR-401, BR-210: largas e em boa parte asfaltadas), rodovia estadual e vicinal municipal.
- **Rios, da base hidrográfica da ANA (pelo WFS do BDQueimadas, INPE):** pela área de drenagem a montante, que cresce com a largura do curso:
  - igarapé pequeno, menos de 300 km²;
  - rio médio, de 300 a 3.000 km²;
  - rio grande, acima de 3.000 km².
  - A base só tem os cursos com nome. Os igarapés sem nome e os buritizais ficam de fora.

## Resultado: razão dentro da área queimada

| Vegetação do evento (eventos) | Vicinal | Rodovia estadual | Rodovia federal | Igarapé pequeno | Rio médio | Rio grande |
|---|---|---|---|---|---|---|
| Lavrado (1.919) | 0,55 | 1,30 | 0,34 | 0,72 | 0,20 | 0,07 |
| Pasto (877) | 0,70 | 0,06 | 0,26 | 0,53 | 0,08 | 0,00 |
| Floresta (2.156) | 0,41 | 0,08 | 0,02 | 0,68 | 0,60 | 0,36 |

## O que isso mostra

- **Rios médios e grandes seguram o fogo no lavrado e no pasto.** Quase não aparecem dentro da área queimada: razão de 0,07 a 0,20 no lavrado. Já se esperava isso dos rios grandes, que são água; o resultado confirma que o método funciona.
- **Igarapés pequenos seguram pouco** (de 0,53 a 0,72): o fogo atravessa a maior parte deles.
- **Vicinais seguram em parte** (0,55 no lavrado, 0,70 no pasto): o fogo cruza a vicinal em cerca de metade das vezes em que poderia.
- **Rodovias federais seguram mais** (0,34 no lavrado). É o que o autor observou: as estradas largas seguram, as vicinais não.
- **Rodovias estaduais no lavrado: 1,30.** Há mais estrada dentro da área queimada do que fora. É o sinal de ignição na beira da estrada: o fogo começa ali e se espalha para os dois lados.
- **Na floresta, as estradas aparecem como fortes barreiras** (de 0,02 a 0,41), mas isso precisa de cautela. A mata em volta das estradas é a que mais se desmata e queima em pedaços separados, e a floresta longe das estradas raramente queima. O efeito não é só a estrada segurando o fogo.

## Com as estradas do OpenStreetMap

O SIGGARR não informa largura nem revestimento. O OpenStreetMap (12.984 trechos em Roraima, baixados pela API Overpass em 22/11; `scripts/baixar_estradas_osm.py`) traz o tipo de via em todos e o revestimento em 5.107. Classes:
- **Asfaltada:** revestimento asfáltico, ou rodovia troncal sem revestimento de terra informado.
- **Estrada de terra:** os demais tipos de estrada.
- **Trilha ou carreador:** `track`.

A largura só vem informada em 95 trechos, e não foi usada.

| Vegetação do evento | Asfaltada | Estrada de terra | Trilha ou carreador |
|---|---|---|---|
| Lavrado | 0,53 | 0,43 | 1,48 |
| Pasto | 0,28 | 0,67 | 1,31 |
| Floresta | 0,08 | 0,44 | 0,37 |

- **No lavrado, as estradas de terra seguram tanto quanto as asfaltadas** (0,43 e 0,53). É provável que as asfaltadas do OSM incluam ruas perto das cidades, onde o fogo também começa.
- **As trilhas e os carreadores são onde o fogo nasce** (1,48 no lavrado, 1,31 no pasto): há mais trilha dentro da área queimada do que fora. É o mesmo sinal das rodovias estaduais do SIGGARR: é por onde se chega ao lavrado para queimar.
- Para o motor, isso pede um atrito pequeno para trilhas e moderado para estradas de terra e asfalto. Também sugere usar a proximidade de trilhas como indício de onde nascem os focos, numa versão futura.

## Com o revestimento do SIGGARR e o DNIT

O SIGGARR informa o revestimento de cada trecho: pavimentado (229 trechos), revestimento primário, isto é, cascalho (177), e desconhecido (as 889 vicinais). É o mais perto da largura que ele dá. O preparo das rodovias (`scripts/preparar_territorio.py`) passou a manter esse campo.

| Vegetação do evento | Pavimentada | Revestimento primário | Vicinal |
|---|---|---|---|
| Lavrado | 0,34 | 1,39 | 0,55 |
| Pasto | 0,32 | 0,09 | 0,70 |
| Floresta | 0,02 | 0,05 | 0,41 |

- **No lavrado, a estrada pavimentada segura e a de cascalho é onde o fogo nasce.** As estradas de cascalho que cortam o lavrado são estaduais, e o fogo começa na beira delas.
- O motor classifica as estradas por esse revestimento (`src/estradas.js`): vicinal, revestimento primário e pavimentada, cada uma com seu atrito a calibrar.
- **O SNV do DNIT** (serviço WFS público `vgeo:vw_snv_rod`, versão 202610A) traz a superfície das rodovias federais em Roraima:
  - asfaltada: 1.298 km;
  - só implantada, de terra: 383 km;
  - só planejada, que não existe no chão: 308 km, sendo 214 km da BR-210 e 79 km da BR-431.
- Trechos só planejados não podem segurar fogo. **Verificado em 22/11, e não é preciso tirá-los:**
  - o SIGGARR marca todos os seus 1.295 trechos como construídos e em operação;
  - só 25 km do SIGGARR e 77 km do OpenStreetMap ficam a menos de 330 m de algum trecho planejado do DNIT;
  - onde há estrada desenhada sobre um trecho planejado, o mais provável é existir uma estrada de fato, aberta antes da oficial.

## Limitações

- O estudo mede o fogo **como o satélite o vê**, com combate incluído. Muitas vezes a estrada segura o fogo porque a brigada a usou como linha de controle, o que também é útil saber.
- A contagem simples de eventos com a linha na borda e sem atravessar dá perto de 90% para todas as classes. Ela não discrimina, porque nos eventos pequenos quase não há área a mais de 600 m da borda. Por isso a medida usada é a razão de densidade.
- O SIGGARR não informa largura nem revestimento. As próximas fontes para separar asfalto de terra são o SNV do DNIT (rodovias federais, com o tipo de superfície) e o OpenStreetMap (tipo de via, revestimento e, às vezes, largura).

## Próximo passo

Levar as linhas ao motor com um atrito por classe e calibrar esse atrito nos incêndios reais, como foi feito com a mata e o ciclo diário. No pior caso, a linha não segura.
