# Spec 03: quem está no caminho

**Situação:** entregue.

## Objetivo

Depois da projeção, a pessoa vê o que o fogo pode alcançar primeiro e leva um resumo em texto para avisar quem precisa.

## Requisitos

- **R1.** A aba "No caminho" lista o que a projeção alcança, em ordem da chegada mais cedo: localidades, terras indígenas, unidades de conservação, rodovias e vicinais, escolas, unidades de saúde e linhas de transmissão.
- **R2.** Localidades, escolas e unidades de saúde contam como alcançadas quando o fogo chega a 500 m delas.
- **R3.** Terras indígenas e unidades de conservação contam quando alguma célula dentro delas é alcançada, com a área atingida.
- **R4.** Rodovias, vicinais e linhas de transmissão contam pela primeira célula do traçado alcançada.
- **R5.** A chegada vem como uma janela entre os cenários adversos e o de referência, com a hora mais cedo na frente.
- **R6.** A ficha destaca o primeiro item no caminho.
- **R7.** A tela estima quantas pessoas vivem na área projetada, pela Grade Estatística do Censo 2022, contando cada célula na fração da área que o fogo alcança.
- **R8.** A tela estima o carbono do lavrado em risco, como faixa (551 a 1.474 kg por hectare, medida em Roraima).
- **R9.** O botão "Copiar aviso" resume o fogo aberto em texto, em linguagem simples ([regras](../docs/produto/linguagem-simples.md)): onde está, o que pode alcançar primeiro e quando ("pode chegar entre…", com a hora do relógio de Boa Vista) e quanto pode crescer, com a projeção de 3 horas separada do alcance possível em 6 e 12. No celular, abre o compartilhamento do aparelho.
- **R10.** O texto copiado leva o mesmo aviso de uso e de incerteza que a tela mostra.

## Fora do escopo

- Carbono da floresta: não há fator medido aberto para Roraima.
- Enviar o aviso sozinho. Aqui a demo só prepara o texto. Os botões de WhatsApp e e-mail estão na [spec 08](08-enviar-e-localizacao.md) e o serviço opcional de envio, na [spec 10](10-envio-do-aviso.md).
- Dizer o que fazer. A tela descreve o que o fogo pode alcançar e não dá ordem de ação.
- Endereço ou dado de pessoa. A população é contagem por célula da grade do Censo.

## Critérios de aceite

- Simular um fogo perto de uma localidade: ela aparece na lista com a janela de chegada, e o primeiro item vem em destaque.
- Simular num ponto sem nada por perto: a lista diz que nada foi alcançado, sem erro.
- "Copiar aviso": o texto colado traz lugar, o que o fogo pode alcançar primeiro com a janela de chegada, quanto ele pode crescer e o aviso de uso.
- `npm test` passa, incluindo `src/impacto.test.js`, `src/ui/ficha.test.js` e `src/ui/aviso_texto.test.js`.

## Onde está

| O quê | Arquivo |
|---|---|
| Cálculo do que é alcançado, população e carbono | `src/impacto.js` |
| Textos da ficha e da lista | `src/ui/ficha.js` |
| Texto do aviso | `src/ui/aviso_texto.js` |
| Camadas de território | `public/dados/territorio/`, gerado por `scripts/preparar_territorio.py` |
| Camadas de infraestrutura e população | `public/dados/infraestrutura/`, gerado por `scripts/preparar_infraestrutura.py` |

Fontes e licenças: [docs/dados/fontes.md](../docs/dados/fontes.md). Estudo: [infraestrutura no caminho](../docs/pesquisa/infraestrutura-no-caminho.md).
