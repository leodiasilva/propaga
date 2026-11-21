# ADR 0003: motor por taxa de propagação e hora de chegada

**Data:** 21/11/2026 · **Situação:** aceita · Substitui o "autômato celular com uma regra por classe" do plano original

## Contexto

A [pesquisa dos sistemas de referência](../../pesquisa/sistemas-de-referencia.md) mostrou que os simuladores operacionais (FlamMap, FARSITE, FSPro, Cell2Fire) não usam probabilidade de queima por célula. Usam taxa de propagação em unidades reais e calculam a hora de chegada do fogo. Um autômato de probabilidade testado no Cerrado se mostrou muito sensível aos parâmetros.

## Decisão

1. **Taxa de propagação por célula, em m/min**, função do combustível, do vento, da umidade e da declividade.
2. **Forma elíptica:** velocidade máxima na direção da cabeça, menor nos flancos e mínima na retaguarda. A razão comprimento/largura cresce com o vento.
3. **Hora de chegada por caminho mínimo** (Dijkstra sobre a grade, na linha do MTT de Finney). As curvas de 3, 6 e 12 horas são contornos dessa grade.
4. **Incerteza por conjunto:** N simulações com vento e umidade perturbados. A fração que queima cada célula é a probabilidade de queima; dela saem as faixas "provável" e "pior caso".
5. **Dois regimes de combustível:**
   - *Lavrado:* modelo de capim (Cheney, Gould e Catchpole, 1998), com vento, umidade do combustível morto e cura.
   - *Floresta:* barreira enquanto a umidade da serrapilheira estiver acima do limiar (cerca de 23%, Ray et al., 2005); abaixo dele, combustível lento (ordem de 0,2 a 0,5 m/min).
   - *Água, área urbana e solo exposto:* não queimam.

## Consequências

- A saída sai em metros, minutos e hectares, conferível com a experiência de campo.
- O motor é determinístico para uma mesma entrada, então é testável com casos de resposta conhecida (vento zero em terreno plano e uniforme dá círculo; vento forte dá elipse alongada a favor do vento).
- A validação usa o índice de Sørensen e o erro de hora de chegada contra detecções VIIRS.
- Os coeficientes de Cheney (1998) e os valores de calibração precisam ser lidos nos artigos originais antes de serem fixados; até lá, ficam num único arquivo de parâmetros, marcados como provisórios.
- O conjunto multiplica o custo de cálculo: o tamanho da grade e o N serão ajustados para responder em poucos segundos.
