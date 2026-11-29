# ADR 0008: revisão da validação e limites de uso

**Data:** 29/11/2026 · **Situação:** aceita em 29/11/2026 (decisões do autor ao longo do dia, depois de duas auditorias externas do repositório) · Complementa a [ADR 0004](0004-calibracao-com-eventos-reais.md), sem reabri-la

## Contexto

Em 29/11, véspera do prazo, o repositório passou por duas auditorias externas. A primeira apontou que o texto público afirmava mais do que as medidas sustentavam: "acerto de 72%", teste "que o modelo nunca viu", horizontes de 6 e 12 horas no mesmo nível do de 3. A segunda, depois das correções, apontou erros da própria revisão e termos que ainda prometiam demais.

As ADRs anteriores ficam como estão. Elas registram o que se sabia em cada data, inclusive a expressão "métrica de acerto", usada até 29/11.

## O que foi medido em 29/11

Tudo em `docs/pesquisa/calibracao.md` e `docs/pesquisa/acompanhamento-ao-vivo.md`, com os scripts citados lá.

1. **A medida "dentro do dobro" distingue pouco.** Prever sempre 377 m, sem modelo, fica dentro do dobro em 75,1% dos 871 pares de teste em que o fogo cresceu; o motor, em 61,5%.
2. **335 dos 1.206 pares curtos de teste ficam fora da medida,** por avanço observado menor que uma célula. Neles o motor simulou 442 m na mediana.
3. **O motor ordena e aponta pouco.** Correlação de postos de 0,17 entre o avanço simulado e o observado, nula na floresta e no pasto; 29% dos pares a até 45° do lado projetado, contra 25% ao acaso.
4. **Em incêndios futuros, a forma não se mostrou melhor que um anel de mesma área.** Regra registrada em commit antes de medir (`00474bd`); resultado em `666afd9`. A análise posterior, que corrigiu dois defeitos da referência, não muda a conclusão.
5. **O multiplicador da floresta não é identificável com estes dados.** Parou no teto do otimizador. Com a velocidade da literatura, o exagero de 6 a 12 h cai de 6,65 para 1,96 vezes e o erro perigoso das primeiras horas sobe de 13% para 38%.
6. **O conjunto de teste retrospectivo foi consultado 45 vezes,** e o prospectivo deixou de ser intocado com a análise posterior.

## Decisão

1. **O motor não muda.** Os ajustes e os números do `src/motor/calibracao.json` ficam os congelados em 23/11. Nenhum resultado de 29/11 foi usado para ajustar parâmetro.
2. **Os resultados desfavoráveis são publicados** no README e na aba Confiança, com o mesmo destaque dos favoráveis.
3. **A tela promete alcance, não rumo.** O título passa a "Até onde o fogo pode chegar, e quem está no caminho". A projeção é a de 3 horas; 6 e 12 horas são alcance possível.
4. **"Acerto" sai do vocabulário.** A tela e o README dizem "dentro do dobro" e o que a medida não prova.
5. **A tela descreve, não manda.** Saem as frases que mandavam planejar pela hora mais cedo ou pelo pior caso (hoje, cenários adversos). A hora mais cedo continua na frente, dita como o que é: a chegada mais cedo entre os cenários simulados, que o fogo pode antecipar.
6. **O que a tela lista é exposição possível,** não dano: fogo a até 500 m, moradores recenseados (Censo 2022), carbono como massa de carbono.
7. **Os cenários mudam de nome** (decisão do autor, 29/11 à tarde). "Cenário provável" passa a "cenário de referência" e "pior caso" passa a "cenários adversos", na tela, no texto copiado, no README e no roteiro do vídeo. Motivo: no teste prospectivo, o cenário provável alcançou de 21% a 39% das detecções novas, e o pior caso deixou mais da metade de fora em 3 horas. Os nomes antigos afirmavam uma probabilidade e um limite que os dados não sustentam. Os documentos de pesquisa anteriores, o CHANGELOG, as ADRs antigas e os nomes de campos no código e nos dados (`piorCasoCobre`, `avanco_pior_caso_m`) ficam com os nomes da época.
8. **Os números publicados têm verificação automática** (`src/reproducao.test.js`), que roda na publicação da demo.

## O que fica em aberto

- **A área projetada não foi validada.** O teste prospectivo compara só a forma.
- **Dado de chuva ausente** continua contado como dia seco, com a escolha documentada e testada; falta sinalizar a ausência na tela.
- **Fogo sem frente das últimas 24 horas.** A projeção parte da última frente que o painel ainda guarda, que pode ter dias. A ficha passou a avisar (29/11), e o aviso vai junto no texto copiado; de onde partir nesses casos não foi decidido nem testado. Hoje a simulação parte só da frente mais nova que restou; se o evento não tem frente nenhuma, o polígono inteiro entra como área em chamas no começo, sem área já queimada.
- **Derrubada recente:** nos 8 casos de teste até 3 h em que o fogo cresceu, o simulado ficou na mediana em cerca de 4 vezes o observado. A tela e o README avisam; a velocidade não foi recalibrada, por falta de casos.
- **Forma da mancha no capim:** muito estreita. Para os lados e para trás o fogo anda pouco, e poucas células que não queimam na direção do vento quase param o cenário de referência (caso reproduzido em 29/11: 4,9 ha em 12 h com elas, 226 ha sem elas).
- **Mata em círculo:** sob o dossel o vento não entra no modelo, e a velocidade calibrada é alta; com vento fraco, o fogo de mata aparece como anéis em volta do perímetro.
- **O motor não foi mudado antes do envio** (29/11): mudar mudaria os números publicados e deixaria o teste prospectivo, feito com o motor atual, sem valer para o novo. Os três pontos acima são a fila de trabalho do motor, cada um com regra de adoção fixada antes de medir.
- **Licenças:** as pendências de `docs/dados/fontes.md` (SIGGARR sem licença escrita; Open-Meteo gratuito só para uso não comercial) seguem abertas.

## Critérios para chamar o produto de apoio operacional

Nenhum está cumprido hoje. Ficam escritos para que a mudança de posição, se vier, não seja por edição de texto:

1. Superar, com intervalo que exclua zero, uma referência simples definida antes de medir, em incêndios posteriores ao congelamento do motor e do protocolo, numa amostra de mais de uma temporada.
2. Validar a área projetada contra uma referência independente do Painel do Fogo (cicatrizes do Sentinel-2 ou perímetros de campo).
3. Medir a hora de chegada, e não só a distância e a cobertura.
4. Ter a calibração da floresta com o piso de medida dentro do modelo, ou com uma referência que não dependa da posição dos focos.
5. Passar por revisão de quem pesquisa fogo e por teste em uso real, com quem responde pela operação.

## Consequências

- O Propaga se apresenta como simulador experimental de apoio à decisão, com os limites à vista.
- O roteiro do vídeo e o texto da submissão seguem os mesmos termos.
- Qualquer nova calibração invalida os números de 23/11 e exige repetir as medidas de 29/11, com um conjunto de teste novo.
