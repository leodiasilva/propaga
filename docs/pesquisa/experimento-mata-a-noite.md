# Experimento: a mata que apaga à noite (23 a 25/11/2026)

**Situação:** regra de adoção escrita em 23/11, antes de qualquer medida, e enviada à orquestradora para aprovação. O motor continua congelado na variante B; este experimento não toca em `src/motor`, `src/cenarios.js` nem em `calibracao.json`. Se passar, a adoção vira ADR nova, levada ao dono pela orquestradora. Prazo: 25/11, 18h de Boa Vista.

## Por que o provável de 6 a 12 h exagera

No cenário provável, o motor anda 6,7 vezes o observado nos pares de 6 a 12 h, e 5,65 vezes nos longos que o GOES viu ativos na seca de El Niño de 2023-24. Hoje o motor trata a hora do dia de duas formas:
- **no capim** (lavrado, pasto, campo úmido), a umidade do combustível morto vem da temperatura e da umidade relativa de cada hora (Cheney et al., 1998), e a taxa vai a zero perto de 20% de umidade. As noites úmidas já freiam o capim;
- **na mata**, a umidade da serrapilheira é uma só para a simulação inteira, tirada dos dias sem chuva (8% na seca, 30% depois de chuva). O fogo de sub-bosque anda de noite como de dia, com a velocidade da mata multiplicada por 12,2.

A mata responde por 54% dos pares longos (5.143 de 9.577). A hipótese é que boa parte do exagero vem dela: na Amazônia, o fogo de sub-bosque diminui ou apaga à noite, quando a umidade relativa sobe e a serrapilheira absorve água. Numa seca forte, a noite fica mais seca e o fogo segue.

## Por que não é o ciclo dia e noite que já foi testado

O ciclo (variantes G e G2) multiplicava a taxa de todas as classes pela mesma curva média do GOES, igual em todos os dias e livre para o otimizador. No capim, o freio da noite contava duas vezes. O ajuste nos pares longos levou o lavrado a ×0,09 e estragou os curtos.

Esta forma é diferente em três pontos:
- age só na mata, a única classe que hoje ignora a hora;
- segue a umidade relativa prevista hora a hora para aquele lugar, então uma noite seca de El Niño continua queimando;
- não tem forma livre: só a velocidade da mata é reajustada, e só nos pares curtos, como no B.

## O que muda no experimento

A umidade da serrapilheira passa a variar com as horas:
- **Umidade de equilíbrio por hora:** fórmula de Simard (1968), a mesma do sistema americano de perigo de incêndio, calculada com a temperatura e a umidade relativa de cada hora.
- **Resposta com atraso:** constante de tempo de 10 h, a da serrapilheira fina. Não se ajusta.
- **Combinação com os dias sem chuva:** umidade da hora = maior valor entre a umidade pelos dias sem chuva (a regra em uso, sem mudança) e a umidade de equilíbrio atrasada. Depois de chuva, a mata segue sem queimar; na seca, ela passa a acompanhar o dia e a noite.
- **No início da simulação:** a serrapilheira começa na umidade de equilíbrio da hora da ignição.
- **Limiar e taxa:** o limiar de 23% e a taxa por secura ficam como estão. Quando a umidade da hora passa de 23%, a mata para naquela hora.
- **Cenários:** a mudança vale só no cenário provável (`tipico: true`). **O pior caso continua sendo o fogo livre**, sem esta mudança; a cobertura dele fica igual por construção e é conferida mesmo assim.

Um único candidato, com a forma fixada acima. Não há variantes para escolher no teste.

## O GOES como base: uma checagem antes do ajuste (acrescentado em 23/11)

O perfil horário de atividade do GOES já existe no motor (`ATIVIDADE_POR_HORA`, medido em 112.894 focos de Roraima). Foi ele que as variantes G e G2 aplicaram, e ele não entrou. Os 42% de `satelites-de-fogo.md`, seção 3, simulam só até a última detecção do GOES: usam informação de depois do fato e são teto, não meta.

O GOES entra aqui como **checagem da premissa**, antes de qualquer ajuste. O perfil horário das detecções do GOES em células de mata é medido separado para a seca de El Niño de 2023-24, no treino, e, só para descrever, para 2026. Ele é comparado com a fração de horas em que a regra acima deixaria a mata parada.

- **Se o GOES mostrar a mata ativa de noite em 2023-24** (atividade das 0 às 6 h acima de 30% da do pico da tarde), a premissa cai. O experimento encerra sem ajuste e sem consultar o teste.
- **Se a mata do GOES parar de noite, mas a regra não a parar** (umidade de equilíbrio abaixo de 23% na maior parte das noites), a forma não serve. O experimento também encerra sem ajuste.
- **O perfil de 2026 não decide nada.** Ele só diz se o El Niño de agora se comporta como o de 2023-24.

Limites conhecidos: a amostra do GOES tem 70 dias, o GOES não vê 57% dos fogos e enxerga melhor o fogo quente da tarde. Por isso a checagem é de forma, a noite parada ou não, e não de valor.

## Regra de adoção (fixada antes de medir)

**a) Ajuste só no treino.**
- **O que se reajusta:** a velocidade da mata (classe 2), partindo do B, com as demais classes fixas no B (`--fixos`).
- **Com quais pares:** os curtos (até 3 h) de antes de 2025-07-01, como no B.
- **Fora do ajuste:** os pares longos. O ganho em 6 a 12 h, se houver, vem do mecanismo físico, e não de encaixar os longos.

**b) Uma consulta ao teste.** Ela só acontece se as condições de treino (c) passarem; se não passarem, o experimento encerra sem consultar o teste. A consulta roda o B e o candidato lado a lado com o mesmo script. A contagem de consultas ao teste vai de 43 para 44.

**c) Erro perigoso nos longos ativos do El Niño de 2023-24, com avanço acima do piso de 377 m** (treino, 123 pares): **no máximo 3,3%, ou seja, 4 pares**. O B tem 1,6% (2 pares). Se a taxa verdadeira for a do B, chegar a 4 pares ou mais por acaso tem cerca de 14% de chance, e chegar a 5 ou mais, cerca de 5%. Até 4 pares é ruído amostral; 5 ou mais é piora real. Os curtos acima do piso do mesmo período também não podem passar de 27,4% de erro perigoso (o valor do B) mais 2 pontos.

**d) Nada piora até 3 h nem no pior caso** (no teste):

| Medida | B | Exigido |
|---|---|---|
| Curtos, todos: dentro do dobro | 61,5% | pelo menos 60,5% |
| Curtos acima do piso: dentro do dobro | 72,5% | pelo menos 71,5% |
| Curtos, todos: erro perigoso | 12,9% | no máximo 13,9% |
| Curtos acima do piso: erro perigoso | 19,6% | no máximo 20,6% |
| Pior caso cobre: teste, 2026, El Niño 2023-24 | 86,7%, 94,0%, 80,3% | iguais (o pior caso não muda) |

A tolerância de 1 ponto vale só para os curtos. É o tamanho do ruído de 9 pares em 871, e a mudança mexe também nos curtos que atravessam o fim da tarde. Se a orquestradora preferir "não piora" estrito, vale o número do B.

**e) Ganho mínimo em 6 a 12 h** (no teste), para justificar mexer num motor congelado a quatro dias do prazo. **As duas condições juntas:**
- longos com avanço acima do piso: dentro do dobro pelo menos **10 pontos acima do B** (o valor do B nesse recorte sai da mesma consulta);
- razão mediana de todos os longos: **no máximo 4,0** (o B tem 6,65).

Ganho menor que isso não muda o que a tela diz ("em 6 a 12 h a projeção supõe o fogo ativo o tempo todo") e não vale o risco de mexer no motor a quatro dias do prazo.

## Expectativa, dita antes

A chance de passar é moderada para baixa, perto de uma em três:
- o capim já freia à noite e o piso de medida domina os longos, então o teto do ganho é limitado;
- se a mata parar a noite inteira, o avanço de 12 h cai perto da metade, e a razão vai de cerca de 5,6 para cerca de 3. É a faixa em que a meia-vida de 4 h ficou (39% dentro do dobro nos longos ativos, 3,3% de erro perigoso);
- nas noites secas de El Niño, a umidade de equilíbrio pode não passar de 23%, e o efeito fica pequeno.

O custo é um ajuste de um parâmetro e uma avaliação: poucas horas de processador.

## Resultado

(a preencher depois da medida; resultado negativo também fica registrado aqui e em `calibracao.md`)
