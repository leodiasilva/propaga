# Sentinel-2 no Painel do Fogo: o que as camadas são e onde ajudam o Propaga

Investigação de 22/11/2026. Pergunta do dono: as camadas "Sentinel 2 - Fogo Ativo" e "Sentinel 2 - Composição cor-verdadeira" do Painel do Fogo do Censipam ajudam o Propaga? Teste feito no GeoServer do Censipam, sem chave, com eventos reais de Roraima. O script da medição é `scripts/censipam/sentinel2_painel.py`; as capturas ficam em `dados/trabalho/sentinel2_painel/` (fora do git).

**Situação: parcial.** Estão respondidas as duas perguntas que a reconstituição precisa para a decisão de 23/11, 12h. A triagem em todos os eventos ativos e a recomendação por frente entram no próximo commit.

## Resposta curta para a reconstituição (decisão de 23/11)

1. **A camada não entrega imagem de data passada.** É um mosaico só com a imagem mais recente de cada órbita. O parâmetro `TIME` é aceito e ignorado, e não há dimensão de tempo no serviço. Para o evento 6484309 (16 a 22/02/2026) a camada devolve a imagem de 20/11/2026, 271 dias depois do fim do fogo: não há cicatriz, e 25% do perímetro está sob nuvem.
2. **A cicatriz aparece, e bem, quando a passagem cai durante ou logo depois do fogo.** No evento 7223179 (ao norte de Boa Vista), a imagem de 20/11/2026 às 14h27 UTC, 10 horas depois da primeira detecção, mostra a área queimada em marrom escuro e a frente acesa como uma linha laranja, a 20 m. O perímetro do Censipam cobre bem mais que o queimado.
3. **Consequência.** A camada não substitui a triagem própria de cicatriz para os eventos passados da vitrine (fevereiro e março de 2026, 2024, 2025). Ela serve para os eventos **das últimas duas semanas**: a imagem de fundo com a cicatriz e, se a captura for guardada no dia, a cicatriz de eventos de novembro de 2026. Para o passado, a fonte continua sendo a cena do próprio Sentinel-2 (Earth Search ou Brazil Data Cube), com imagem de antes e de depois.

## O que as camadas são

O painel pede as duas ao próprio GeoServer do Censipam, por WMS, sem chave. Não há serviço de terceiro (Sentinel Hub, Copernicus ou Planetary Computer) na frente: o Censipam baixa as cenas, monta o mosaico e publica.

| | Fogo ativo | Cor verdadeira |
|---|---|---|
| Nome no painel | Sentinel 2 - Fogo Ativo | Sentinel 2 - Composição cor-verdadeira |
| Camada | `painel_do_fogo:sentinel_swir` | `painel_do_fogo:sentinel_tci` |
| Endereço | `https://panorama.sipam.gov.br/geoserver/painel_do_fogo/wms` (o painel usa `/geoserver/wms`) | o mesmo |
| Tipo | Imagem (WMS e WCS); mosaico de arquivos (`ImageMosaic`), 3 bandas de 8 bits já realçadas | o mesmo |
| Composição | R = B11, G = B8A, B = B4 (FAQ do painel). Falsa cor com infravermelho de ondas curtas; **não é detecção vetorial** | R, G e B naturais |
| Resolução | 20 m (0,000181°) | 10 m (0,00009°) |
| Cobertura | Brasil inteiro e a faixa de fronteira (até 7,2° N) | a mesma |
| Tempo | **Só a imagem mais recente de cada órbita.** Sem dimensão de tempo; `TIME` é ignorado (a resposta é idêntica byte a byte); os arquivos do mosaico não têm data no nome | o mesmo |
| Data de cada pedaço | Camada vetorial `painel_do_fogo:sentinel2_footprint` ("grade de datas"): um polígono por órbita relativa, com `dt_passagem` em GMT-3. Em 22/11 eram 43 órbitas; as 7 que cobrem Roraima tinham imagens de 17 a 21/11 | a mesma |
| Atualização | Diária, segundo o FAQ (pergunta 30); o painel recarrega a camada a cada 3 h. Em 22/11 às 21h UTC a imagem mais nova de Roraima era a de 21/11, 14h47 UTC: a passagem do dia 22, se houve, ainda não estava | o mesmo |
| Revisita | 5 dias por órbita; com as órbitas vizinhas, de 1 a 5 dias conforme o lugar. Passagem perto de 10h30 local (14h30 UTC) | a mesma |
| Nuvem | Sem máscara: a nuvem aparece na imagem (branca na cor verdadeira, branco-azulada no SWIR) | o mesmo |
| Chave, token, referer | Não exige. Respondeu igual sem `Origin` e sem `Referer` | o mesmo |
| CORS | `Access-Control-Allow-Origin: *` em `GetMap`, testado com `Origin` de outro endereço | o mesmo |
| Licença | O serviço declara `Fees: NONE` e `AccessConstraints: NONE`. O FAQ orienta o uso do WMS em SIG e não traz termo de uso. O dado de origem é Copernicus Sentinel, livre com atribuição | a mesma |

Outras camadas do painel carregam uma chave na configuração (as do programa Brasil MAIS, com login). Não foram usadas nem registradas aqui.

## Teste em eventos reais (22/11/2026)

Oito eventos de Roraima: o 6484309, de fevereiro, e sete dos maiores ativos ou em observação. A imagem é a da órbita 53, de 20/11/2026 às 14h27 UTC (10h27 em Boa Vista). "Queimado" é a parte dos pixels válidos com a cor de cicatriz fresca no SWIR; "fogo" é a contagem de pixels de 10 m com o B11 muito acima do B8A. As medidas saem de imagem de 8 bits já realçada e servem de triagem; a conferência é visual.

| Evento | Período do fogo (UTC) | Imagem em relação ao fogo | Nuvem no perímetro | Queimado dentro / fora | Fogo ativo (pixels dentro) |
|---|---|---|---|---|---|
| 6484309 | 16 a 22/02 | 271 dias depois do fim | 25% | 0% / 0% | 0 |
| 7223179 | 20/11 04h38 a 21/11 17h | 10 h depois do início | 0% | 26% / 7% | 866 |
| 7220994 | 19/11 16h56 a 22/11 | 22 h depois do início | 15% | 11% / 2% | 24 |
| 7219065 | 19/11 04h55 a 21/11 | 1,4 dia depois do início | 0% | 6% / 7% | 101 |
| 7216909 | 18/11 17h13 a 21/11 | 1,9 dia depois do início | 0% | 0% / 1% | 72 |
| 7186671 | 09/11 a 21/11 | 11 dias depois do início | 15% | 0% / 0% | 120 |
| 7183589 | 08/11 a 19/11 | 21 h depois do fim | 99% | não se vê | 0 |
| 7175036 | 06/11 a 19/11 | 1,4 dia depois do fim | 1% | 0% / 0% | 0 |

Leitura parcial: em 5 dos 7 eventos recentes a imagem caiu durante o fogo e mostra pixels de frente acesa; 6 dos 7 têm o perímetro quase sem nuvem. A cor de cicatriz só se separa do entorno onde o fogo é de capim e recente (7223179, 7220994); solo exposto e cicatriz antiga têm cor parecida, e por isso a cor sozinha, sem imagem de antes, não dá uma cicatriz confiável por limiar.

## Fontes

- Censipam, GeoServer do Painel do Fogo: `GetCapabilities` de WMS, WFS e WCS do workspace `painel_do_fogo`, lidos em 22/11/2026.
- Censipam, [FAQ do Painel do Fogo](https://panorama.sipam.gov.br/painel-do-fogo/perguntas_frequentes.html), pergunta 30 e tabela de camadas (composição R(11) G(8A) B(4), revisita de 5 dias).
- Configuração de camadas do próprio painel (`https://panorama.sipam.gov.br/painel-do-fogo/`), lida no navegador em 22/11/2026.
