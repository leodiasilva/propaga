# Spec 01: fogo de agora

**Situação:** entregue.

## Objetivo

Quem abre a demo vê onde há fogo em Roraima agora e escolhe um fogo para simular, sem ter de procurar no mapa.

## Requisitos

- **R1.** A tela abre com a lista dos fogos de agora, os ativos e maiores primeiro, cada um com a localidade mais próxima.
- **R2.** O mapa mostra os eventos de fogo, as frentes das últimas 24 horas e os alertas de possível novo evento, lidos ao vivo do Painel do Fogo do Censipam.
- **R3.** Os focos de calor do INPE são uma camada opcional, com o sensor e a resolução de cada foco.
- **R4.** A camada "Fogos pequenos e urbanos" agrupa as detecções que o painel oficial deixa de fora (menos de 3 focos ou de 1 km², e áreas urbanas) e permite simular a partir delas.
- **R5.** Todo fogo pequeno ou urbano vem com o aviso de que uma detecção isolada pode ser falso alarme.
- **R6.** A imagem de satélite mais recente do lugar (Sentinel-2, pelo Censipam) pode ser ligada, com a data da passagem à vista.
- **R7.** Um clique num fogo da lista ou do mapa abre a projeção dele ([spec 02](02-projecao.md)). "Todos os fogos" volta à lista, e um botão do mapa mostra Roraima inteira.
- **R8.** Só aparecem fogos de dentro de Roraima: eventos, alertas e fogos pequenos são filtrados pelo contorno do estado.
- **R9.** A idade de cada detecção aparece na tela. Quando os dados vêm de cópia ou de retrato, a idade conta desde o instante em que a cópia foi tirada ([spec 06](06-sem-servidor.md)).

## Fora do escopo

- Detectar fogo. A demo só mostra o que os satélites e o Censipam já detectaram.
- Fogo fora de Roraima.
- Confirmar em campo se a detecção é fogo de verdade.

## Critérios de aceite

- Abrir a demo: a lista aparece sem nenhum clique, com lugar e tamanho de cada fogo.
- Ligar a camada de fogos pequenos e urbanos: aparecem detecções fora dos eventos, com o aviso de falso alarme ao abrir uma.
- Ligar a imagem de satélite com o mapa aproximado: a imagem aparece com a data da passagem.
- Nenhum fogo é desenhado fora do contorno do estado.

## Onde está

| O quê | Arquivo |
|---|---|
| Eventos, frentes e alertas | `src/censipam.js` |
| Focos de calor do INPE | `src/focos.js` |
| Fogos pequenos e urbanos | `src/fogos_pequenos.js`, `src/ui/fogos_pequenos_tela.js` |
| Lista dos fogos | `src/ui/lista_fogos.js` |
| Imagem de satélite | `src/ui/imagem_satelite.js` |
| Recorte pelo estado | `src/regiao.js` |

Testes: os arquivos `.test.js` ao lado de cada um. Estudos: [painel do fogo](../docs/pesquisa/painel-do-fogo-censipam.md), [fogos pequenos e urbanos](../docs/pesquisa/fogos-pequenos-e-urbanos.md), [Sentinel-2](../docs/pesquisa/sentinel2-painel-do-fogo.md).
