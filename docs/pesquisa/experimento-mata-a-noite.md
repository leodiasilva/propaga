# Experimento: a mata que apaga à noite (23 a 25/11/2026)

**Situação: encerrado em 23/11, com resultado negativo (ver Resultado, no fim).** Regra de adoção escrita em 23/11, antes de qualquer medida, e aprovada pela coordenação do projeto no mesmo dia, com os apertos anotados abaixo (também antes de medir). O motor continua congelado na variante B; este experimento não toca em `src/motor`, `src/cenarios.js` nem em `calibracao.json`. Se passar, a adoção vira ADR nova, levada ao autor pela coordenação do projeto. Prazo: 25/11, 18h de Boa Vista.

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

**c) Erro perigoso nos longos ativos do El Niño de 2023-24** (treino, os mesmos 123 pares da escolha final): **no máximo 3 pares (2,4%)**. O B tem 2 (1,6%).
- **Por que não 4:** é um aperto da coordenação do projeto. A comparação é pareada, nos mesmos pares: cada par a mais é um caso real em que o provável passaria a ficar abaixo da metade, e não sorteio. Um par a mais é aceito como preço; dois, não.
- **Pares que entrarem:** se algum entrar, o resultado lista quais são.
- **Curtos acima do piso no mesmo período:** o erro perigoso não pode passar de 27,4% (o valor do B) mais 2 pontos.
- **Correção de redação:** a versão anterior dizia "com avanço acima do piso" para esses 123 pares. Na escolha final, eles são todos os longos ativos que cresceram, sem o filtro do piso. Vale a mesma população da escolha final, para comparar com o 1,6% do B.

**d) Nada piora até 3 h nem no pior caso** (no teste):

| Medida | B | Exigido |
|---|---|---|
| Curtos, todos: dentro do dobro | 61,5% | pelo menos 60,5% |
| Curtos acima do piso: dentro do dobro | 72,5% | pelo menos 71,5% |
| Curtos, todos: erro perigoso | 12,9% | no máximo 13,4% |
| Curtos acima do piso: erro perigoso | 19,6% | no máximo 20,1% |
| Pior caso cobre: teste, 2026, El Niño 2023-24 | 86,7%, 94,0%, 80,3% | iguais (o pior caso não muda) |

Aperto da coordenação do projeto: a tolerância de 1 ponto vale só no "dentro do dobro"; no erro perigoso dos curtos, a folga é de meio ponto, pelo mesmo motivo do item c.

**d2) Temporada atual** (agosto a novembro de 2026, 83 curtos acima do piso): o erro perigoso não pode subir mais de 1 caso; o B tem 7 de 83. Os 4 longos ativos de 2026 só se relatam.

**Relato obrigatório:** quantas horas a mata fica parada (umidade da hora acima de 23%) em mediana, nas noites de 2023-24 e nas de 2026, separadas. Se em El Niño ela quase não para, o resultado diz que o ganho vem dos anos normais.

**GOES:** a checagem da premissa com o GOES, na seção anterior, passou a ser opcional por decisão da coordenação do projeto. Se houver tempo, o tempo ativo do GOES entra só como conferência independente do candidato, fora do ajuste.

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

## Resultado (23/11/2026): negativo, encerrado sem consultar o teste

**Não adotado.** A mata quase não para à noite com esta forma, e o ganho em 6 a 12 h ficou longe do mínimo da regra. O motor segue o B.

**1. Ajuste no treino** (`calibrar.mjs --inicio B_fixos --mata-a-noite sim --sem-teste sim`, 198 s): a velocidade da mata ficou no teto da busca (×12,18), a mesma do B. O candidato é o B com a umidade da serrapilheira hora a hora, e o pior caso fica igual por construção. Curtos do treino: 64,0% dentro do dobro, contra 64,5% do B.

**2. Condições de treino** (`mata_a_noite.mjs --fase treino`), seca de El Niño de 2023-24:

| Medida | B | Candidato | Limite | Passa |
|---|---|---|---|---|
| Longos ativos: erro perigoso | 2 de 123 | 2 de 123 (nenhum par novo) | 3 | sim |
| Longos ativos: dentro do dobro e razão | 13,0%, 5,65 | 13,0%, 5,65 | | |
| Curtos acima do piso: erro perigoso | 27,4% | 28,3% | 29,4% | sim |
| Pior caso cobre | 80,3% | 80,3% | igual | sim |

**3. Horas de mata parada à noite** (relato pedido pela coordenação do projeto): **zero**. Nas noites da seca de El Niño de 2023-24, a mediana foi 0 hora, nos 2.039 casos longos com pelo menos meia noite dentro, e nenhum caso teve uma hora parada. Em todo o treino, 0,8% dos casos longos têm alguma hora parada. O valor de 2026 não foi medido, porque a fase de teste não rodou.

**4. Efeito nos longos do treino** (`mata_a_noite_longos_treino.mjs`, sem tocar no teste):

| Pares longos do treino | B: dobro, razão | Candidato: dobro, razão |
|---|---|---|
| Todos (5.150) | 7,1%, 6,71 | 7,5%, 6,61 |
| Acima do piso (3.293) | 10,4%, 4,87 | 11,0%, 4,82 |
| De mata (2.801) | 5,2%, 7,00 | 5,6%, 6,91 |
| Fora do El Niño de 2023-24 (1.233) | 8,2%, 6,43 | 9,1%, 6,28 |

A regra pedia, no teste, 10 pontos a mais nos longos acima do piso e razão mediana de no máximo 4,0. No treino, o ganho foi de 0,6 ponto e a razão ficou em 4,82 e 6,61.

**Por que o teste não foi consultado.** A regra liberava uma consulta depois das condições de treino; ela não obrigava a consultar. O teste roda o mesmo mecanismo em outro período. Para cumprir o item (e), o ganho teria de saltar de 0,6 para 10 pontos. Consultar só aumentaria a contagem, sem chance de mudar a decisão. A contagem segue em 43.

**Por que a forma não freia.**
- Nas noites de Roraima, com umidade relativa de 85% a 95% e 23 °C a 25 °C, a umidade de equilíbrio de Simard fica entre 18% e 23%.
- Com o atraso de 10 h da serrapilheira, a umidade da hora não chega aos 23% do limiar antes de o sol voltar.
- Abaixo do limiar, a taxa da mata no motor só vai de 0,5 m/min (seca) a 0,2 m/min (no limiar). A noite úmida tira no máximo cerca de um terço da taxa, e não a para.
- Na seca de El Niño, as noites são mais secas, e o efeito some.

**O que o resultado diz sobre o exagero de 6 a 12 h.** A noite da mata não explica o exagero. A explicação que sobra é a que o piso de medida já indicava: a velocidade da mata está no teto da busca (×12,18) porque os pares curtos, que a calibram, medem em boa parte o ruído de posição do satélite (cerca de 377 m em 1 a 2 h). Estendida a 12 h, essa velocidade anda demais.

O próximo passo, depois do concurso, é calibrar com o piso dentro do modelo da medida: o avanço observado é o simulado mais o ruído, e não só o simulado. Ele mexe nos curtos e não cabe a quatro dias do prazo.
