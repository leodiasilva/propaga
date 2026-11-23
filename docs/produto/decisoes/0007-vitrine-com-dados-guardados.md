# ADR 0007: a vitrine de incêndios passados abre com dados guardados no site

**Data:** 23/11/2026 · **Situação:** aceita em 23/11/2026 (ordem do autor, repassada pela coordenação do projeto: a vitrine tem de abrir sem o Censipam) · Complementa a [ADR 0006](0006-reconstituicao-por-passagem.md)

## Contexto

Os oito eventos de vitrine são o que o júri abre primeiro. Cada um dependia, ao vivo, de dois serviços de terceiros: as passagens do Painel do Fogo (Censipam, WFS) e o vento e a chuva da época (Open-Meteo). Se um dos dois estivesse fora do ar, lento ou bloqueado na rede de quem avalia, a vitrine mostraria um erro no lugar do fogo andando. Esses eventos já terminaram: as passagens e o clima da época não mudam.

## Decisão

1. **Cada evento da vitrine tem um pacote** em `public/dados/reconstituicao/pacotes/<id>.json` com as observações (passagens já agrupadas, com o perímetro de cada uma), a umidade da mata e as quatro séries horárias do clima (vento, direção, umidade do ar, temperatura), sem repetir as datas das horas. O formato e a volta para a lista de climas estão em `src/reconstituicao/pacote.js`. Tamanho: 1,5 MB no total para os oito, cerca de 100 KB comprimidos; o navegador só baixa o pacote do evento aberto.
2. **Para os oito, o pacote vale antes da rede**, e não só quando a rede falha. Motivo: o resultado é idêntico (item 3), a abertura não espera tempo-limite nenhum (até 12 s por serviço) e a demo não tem um caminho de falha para o júri encontrar. Pacote ausente ou ilegível: a reconstituição segue pela rede como antes. Os demais eventos não mudam.
3. **O pacote só é gravado se reproduz a rede.** `scripts/reconstituicao/montar_pacotes.mjs` busca o evento na rede, monta o pacote, passa-o por texto e de volta, reconstitui o evento das duas formas e compara as medidas das duas leituras; diferença, mesmo pequena, e o pacote não é gravado. Conferido em 23/11 para os oito. Os números não foram arredondados.
4. **A ficha diz que os dados são guardados**: "dados guardados em 23/11" logo abaixo do título e uma frase na seção da fonte. O dia é o da gravação do pacote.
5. **Quando regenerar:** se a lista da vitrine mudar ou se o Censipam reprocessar um evento. O comando é `node scripts/reconstituicao/montar_pacotes.mjs [ids]`.

## O que continua dependendo da rede

A imagem de satélite recente (Sentinel-2 do Censipam, camada opcional, desligada por padrão), os eventos de fogo ativo, os fogos pequenos e a previsão de vento da Projeção. Sem rede, cada um some com o seu aviso, como já era. A busca de outros eventos por ID ou por dia precisa do Painel do Fogo.

## Alternativas descartadas

- **Rede primeiro, pacote na falha.** Mais fiel à ideia de "ao vivo", mas obriga a esperar o tempo-limite quando o serviço pendura, e o resultado é o mesmo.
- **Guardar a resposta bruta de cada serviço.** Maior e dependia do formato de cada serviço; o pacote guarda só o que o cálculo usa.
