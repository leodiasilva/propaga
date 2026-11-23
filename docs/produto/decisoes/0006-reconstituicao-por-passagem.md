# ADR 0006: reconstituir incêndios passados a cada passagem de satélite

**Data:** 22/11/2026 · **Situação:** aceita em 22/11/2026 (desenho aprovado pelo autor; decisões de construção aceitas pela coordenação do projeto) · Desenho completo em [`docs/produto/reconstituicao.md`](../reconstituicao.md)

## Contexto

O autor quer escolher um incêndio que já aconteceu, por ID do Painel do Fogo ou por data, e ver o fogo andar de novo dentro da cicatriz real, com o vento e a umidade da época. Isso mostra ao júri a validação do motor num caso concreto, e serve depois do concurso para analisar como um incêndio andou.

Duas coisas limitam o que dá para fazer:

1. **A cicatriz que temos não cobre os eventos.** O MapBiomas Fogo (30 m, mensal, em disco) cobriu em mediana de 0% a 36% do perímetro dos eventos de 300 a 3.000 ha, e em vários meses de 2025 e 2026 mais da metade dos eventos não tem cicatriz alguma (medido em 22/11). Não há deslocamento de mês nem de posição: a fonte simplesmente não mapeou o fogo de capim, que queima e rebrota depressa, nem o que ficou sob nuvem.
2. **O satélite só diz o intervalo.** Cada célula aparece no perímetro de uma passagem, e a hora real em que queimou fica entre a passagem anterior e essa. O Painel do Fogo avisa que o perímetro é uma área de influência (buffer de 400 m em torno dos focos) e não a área queimada.

## Decisão

### 1. Domínio híbrido

O fogo só anda dentro de um domínio, e a tela diz de onde ele vem.

| Fonte | Quando |
|---|---|
| Cicatriz do Sentinel-2 (diferença de NBR, 20 m) | eventos de vitrine aprovados pela regra abaixo |
| Cicatriz do MapBiomas Fogo | vitrine, só onde a conferência visual aprovar |
| **Área de influência do Censipam** (união de todos os perímetros do evento) | todos os outros eventos e reserva de qualquer vitrine |

A área de influência é a **união** dos perímetros de todas as observações, e não só o último, porque o perímetro acumulado pode encolher no serviço. Nunca se escreve "cicatriz" sobre área de influência.

### 2. Duas corridas do mesmo motor

- **A cada passagem (a medida).** Em cada observação, o motor parte da frente real (o que queimou desde a anterior) e roda até a seguinte, com o clima daquelas horas. É o procedimento da calibração (ADR 0004). Cada segmento corre **até o dobro do intervalo** entre observações: com o corte exato, toda célula alcançada cai dentro do intervalo e o erro de hora sai zero por construção. O dobro deixa medir atraso e adiantamento.
- **Contínua (a animação).** Uma corrida só desde a ignição, com ignição extra para o pedaço do domínio que o fogo não alcança (ilha, salto), e depois o tempo do motor é trocado pelo das passagens, por mapeamento linear por partes que casa a fração queimada do domínio com a fração observada. O ritmo vem das passagens; o motor dá a ordem e a direção. Roda **sem a meia-vida**: com ela a corrida morre no primeiro dia e não preenche o domínio.

### 3. Fogo típico e fogo livre, lado a lado

A meia-vida de 4 h do `calibracao.json` descreve o fogo médio, que inclui os que apagam. A reconstituição escolhe justamente incêndios que continuaram, então a medida sai em duas leituras rotuladas: **fogo típico** (ajustes do produto) e **fogo livre** (os mesmos sem `decaimento`). Num evento só, o real pode ficar entre as duas (no 6484309: razão de velocidade 0,57 e 1,00; erro de hora 3,6 h e 6,5 h), mas na amostra de 300 eventos sorteados (semente 20261122) ele ficou entre elas em apenas 11% (33 de 297), com mediana de 0,32× no típico e 0,51× no livre. **Isso não é uma medida de velocidade:** a razão mede a área nova observada que a simulação, presa à área de influência, alcança a partir da frente. O diagnóstico em `docs/pesquisa/reconstituicao-medida-agregada.md` mostra que 55 a 63% das células novas de cada intervalo são manchas soltas do perímetro anterior e que, sem o domínio, o motor exagera o avanço da cabeça (2,41× no típico e 6,04× no livre em 6 a 12 h), como a calibração já mostrava. A ficha rotula as medidas pelo que medem e não faz leitura de velocidade.

### 4. Medidas

Erro de hora (mediana, em horas, contra o **intervalo** em que a célula apareceu: zero dentro, atraso ou adiantamento fora), ordem de chegada (correlação de Kendall tau-b, que trata empates), razão de velocidade (simulado ÷ real, mediana por segmento) e alcance (fração das células novas alcançadas até a passagem seguinte). Células não alcançadas não recebem erro inventado: entram só no alcance. Tela e script (`scripts/reconstituicao/rodar_evento.mjs`) usam o mesmo código e dão os mesmos números.

### 5. Regra da vitrine, escrita antes de olhar qualquer medida

Evento de vitrine é o que passa **todos** os critérios abaixo, e entra mesmo que a medida de reconstituição seja ruim. A ficha mostra a medida como ela é.

- 6 passagens brutas ou mais e área final de 300 a 3.000 ha, com centro em Roraima, de 01/2024 a 10/2026;
- cena de Sentinel-2 L2A da mesma órbita antes do início (até 25 dias) e depois do fim (até 25 dias), com pelo menos **70%** dos pixels do perímetro livres de nuvem e sombra nas duas;
- diferença de NBR acima de 0,10 em pelo menos **35%** do perímetro válido (cobertura) e pelo menos **50%** da cicatriz detectada dentro do perímetro (pureza).

Os critérios usam só a qualidade da imagem, nunca a medida da reconstituição. A triagem (`scripts/reconstituicao/triagem_sentinel.py`) percorre os candidatos repartidos entre os meses, sem escolha a dedo. Prazo da triagem: segunda 23/11, 12h; se não passar, a vitrine usa a área de influência, rotulada, e o Sentinel-2 fica para depois do concurso.

## O que fica de fora, e por quê

- **Só a cicatriz do MapBiomas.** Descartada pela cobertura medida.
- **Simulação contínua de vários dias como previsão.** O erro cresce e o motor não tem o ciclo diário de atividade nem sabe de combate. A tela chama de reconstituição, não de previsão.
- **Cicatriz de imagem para os 17 mil eventos.** Só os de vitrine, preparados antes por script; nada de Sentinel-2 no navegador.

## Riscos

- **Imagem e capim.** O contraste do fogo de capim no Sentinel-2 é fraco e há nuvem: em um evento de teste, só 42% dos pixels do perímetro estavam sem nuvem. Por isso a regra pede 70% e a vitrine pode ficar com poucos eventos (de 3 a 10).
- **Combustível de 2025.** A grade é o MapBiomas 2025 mesmo para eventos de 2023 e 2024; mudança de uso do solo no intervalo entra como erro. A tela avisa.
- **Catálogo defasado.** O catálogo estático vai até o último download do Censipam; eventos mais novos só abrem pela busca por ID, direto do serviço. A frente do motor baixa os eventos de novo na quinta 26/11 e o catálogo é regenerado antes do congelamento.
- **Prazo.** A leitura contínua é cortável no ponto de decisão de terça 24/11; ficam as duas leituras a cada passagem.

## Consequências

- A tela mostra, num incêndio real, onde o modelo acertou e errou, com o fogo típico e o livre como moldura do que aconteceu.
- A ficha nunca esconde a fonte da forma do fogo, e o júri vê a diferença entre área de influência e cicatriz de imagem.
- Dados: o catálogo de eventos (ID, datas, passagens, área e centro, derivados do Painel do Fogo) é publicado em `public/dados/reconstituicao/`; os perímetros por passagem vêm ao vivo do serviço; as cenas de Sentinel-2 não são republicadas, só a cicatriz derivada dos eventos de vitrine.

## O que depende do autor

1. Aprovar esta ADR (a coordenação do projeto já aceitou as decisões de construção em 22/11).
2. Autorizar o push e a publicação da demo (quarta 25 ou quinta 26/11).
3. A pendência de licença do Painel do Fogo (já listada em `docs/dados/fontes.md`) passa a cobrir também o catálogo derivado.
