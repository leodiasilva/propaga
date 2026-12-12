# Spec 04: incêndios passados

**Situação:** entregue.

## Objetivo

Qualquer pessoa escolhe um incêndio que já aconteceu em Roraima e vê o fogo andar de novo no mapa, ao lado do que o satélite registrou, para conferir o modelo com os próprios olhos.

## Requisitos

- **R1.** O modo "Incêndios passados" fica a um clique da tela inicial.
- **R2.** Um evento pode ser escolhido pelo número do Painel do Fogo ou pelo dia. O catálogo tem 5.727 eventos de Roraima.
- **R3.** A simulação anda com o vento e a umidade da época do incêndio, não com a previsão de hoje.
- **R4.** A tela mostra, lado a lado, o que o motor simulou e o que o satélite registrou em cada passagem.
- **R5.** A tela diz que o contorno do Painel do Fogo é uma área de influência em volta das detecções, e não a área queimada.
- **R6.** Doze casos de destaque abrem com dados guardados no próprio site (passagens e clima da época), sem depender do Censipam nem do Open-Meteo.
- **R7.** Nos casos de destaque, o pacote guardado vale antes da rede. Pacote ausente ou ilegível: a reconstituição segue pela rede.
- **R8.** Nos casos de destaque, a simulação anda por cima da imagem do Sentinel-2 de depois do fogo, com a cicatriz medida nessa imagem.
- **R9.** As medidas de cada reconstituição e a medida agregada aparecem na tela, com o que elas comparam.
- **R10.** A reconstituição roda num Web Worker.

## Fora do escopo

- Incêndios de fora de Roraima ou anteriores ao que o Painel do Fogo guarda.
- Dizer a hora exata em que cada ponto queimou: o satélite só dá o intervalo entre duas passagens.
- Usar registro de combate ou outro dado institucional ([ADR 0005](../docs/produto/decisoes/0005-dados-de-combate-na-calibracao.md)).

## Critérios de aceite

- Abrir um caso de destaque com a rede das fontes bloqueada: a reconstituição roda e a imagem de satélite aparece.
- Buscar um evento pelo número: a reconstituição abre com as passagens daquele evento.
- A ficha mostra as medidas e a nota sobre a área de influência.
- `npm test` passa, incluindo `src/reconstituicao/*.test.js`, entre eles `sem_rede.test.js`.

## Onde está

| O quê | Arquivo |
|---|---|
| Fluxo da reconstituição | `src/reconstituicao/reconstituir.js`, `executar.js`, `corrida.js` |
| Passagens e observações do satélite | `src/reconstituicao/passagens.js`, `observacoes.js`, `observado.js` |
| Clima da época | `src/reconstituicao/clima_passado.js` |
| Medidas | `src/reconstituicao/medidas.js`, `agregada.js` |
| Catálogo, casos de destaque e pacotes | `src/reconstituicao/catalogo.js`, `vitrine.js`, `pacote.js` |
| Worker | `src/reconstituicao/reconstituicao.worker.js` |
| Tela | `src/ui/passado.js`, `src/ui/ficha_passado.js`, `src/ui/imagem_tela.js` |
| Dados guardados | `public/dados/reconstituicao/`, gerado por `scripts/reconstituicao/` |

Decisões: [ADR 0006](../docs/produto/decisoes/0006-reconstituicao-por-passagem.md) (reconstituição por passagem), [ADR 0007](../docs/produto/decisoes/0007-vitrine-com-dados-guardados.md) (dados guardados). Desenho completo: [reconstituicao.md](../docs/produto/reconstituicao.md). Cicatriz: [cicatriz-sentinel2.md](../docs/pesquisa/cicatriz-sentinel2.md).
