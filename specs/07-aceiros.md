# 07. Simulador de aceiros

## Objetivo

Com uma projeção aberta (um fogo real ou um ponto clicado), a pessoa risca uma linha no mapa. A linha vira uma faixa sem combustível, a projeção roda de novo e a ficha compara a área alcançada com e sem o aceiro. É um exercício de "e se": a tela descreve o resultado e não diz onde abrir aceiro.

## Requisitos

1. `aplicarAceiro` (em `src/aceiro.js`) recebe a grade de combustível da janela e uma linha em longitude e latitude e devolve uma cópia da grade com as células da linha marcadas como "não queima". A grade original não muda.
2. As células de cada trecho da linha se encostam sempre de lado, nunca só pelo canto, para o fogo não passar em diagonal.
3. Linha fora da janela não marca nada; linha de um ponto só marca a célula do ponto; o que cai fora da janela é ignorado.
4. As células onde o fogo já está (a ignição) ficam como eram: o aceiro não apaga fogo.
5. `compararAceiro` devolve, para 3, 6 e 12 horas, a área em hectares do cenário de referência e dos cenários adversos, sem e com o aceiro, e a diferença. As áreas não contam o que já queimava na hora zero.
6. A ficha da projeção tem o botão "Desenhar aceiro". Ligado, cada clique ou toque no mapa acrescenta um ponto à linha e não dispara nova simulação.
7. "Concluir" (com dois pontos ou mais) roda a projeção com o aceiro e a projeção sem ele, e mostra a comparação em tabela simples. "Desfazer ponto" tira o último ponto. "Limpar aceiro" volta à projeção normal.
8. Enquanto a linha é desenhada, uma barra sobre o mapa repete os botões, para concluir no celular sem abrir a ficha.
9. O aceiro aparece no mapa (linha tracejada e pontos) e vale só para o fogo em que foi desenhado: some ao escolher outro fogo, ao voltar à lista e ao entrar em "Incêndios passados".
10. Junto do resultado fica o aviso fixo: "Exercício: supõe um aceiro limpo e largo o bastante, já pronto quando o fogo chega. Não considera fagulha que salta, a largura real nem o tempo de abrir o aceiro. Não foi validado contra incêndio real."
11. Sem aceiro, a simulação recebe a mesma grade de antes e dá o mesmo resultado.
12. As horas de 6 e 12 levam a marca "alcance possível"; o texto usa "cenário de referência" e "cenários adversos".

## Fora do escopo

- Largura do aceiro: a faixa tem uma célula (cerca de 111 m), a menor barreira que a grade representa.
- Fagulha que salta o aceiro, tempo de abrir o aceiro e aceiro aberto com o fogo já em andamento.
- Sugerir onde fazer o aceiro, ou comparar várias linhas ao mesmo tempo.
- Levar a comparação para o texto do botão "Copiar aviso".
- Validação contra incêndio real.

## Critérios de aceite

- `npm test` passa, com os testes que já existiam sem alteração.
- No teste com o motor real, uma linha em diagonal que atravessa a janela deixa sem fogo todas as células do outro lado.
- No navegador, com um ponto clicado: desenhar, concluir e ver na ficha as áreas sem e com o aceiro; "Limpar aceiro" devolve os números de antes.
- No celular (375 px), a barra de desenho cabe sobre o mapa e a tabela cabe na ficha sem rolagem lateral.

## Onde está

- `src/aceiro.js` e `src/aceiro.test.js`: células da linha, grade com o aceiro e comparação de áreas.
- `src/ui/aceiro_tela.js` e `src/ui/aceiro_tela.test.js`: botões, barra sobre o mapa, linha no mapa e textos da comparação.
- `src/ui/aceiro.css`: estilo, importado pela própria tela.
- `src/main.js`: cria a tela do aceiro, desvia o clique do mapa no modo de desenho, aplica o aceiro à grade e roda a segunda simulação para comparar.
- `index.html`: a seção `#aceiro` na aba "Projeção".

## Limites conhecidos

- Com aceiro, a projeção roda duas vezes (com e sem), e leva o dobro do tempo.
- O aceiro segura o fogo em todos os cenários, inclusive no de fogo duas vezes mais rápido, em que o modelo supõe que estradas e rios não seguram.
