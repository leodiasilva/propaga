# Fogos pequenos e urbanos: o que o Painel do Fogo deixa de fora

Investigação e construção de 22/11/2026, a pedido do autor: "ele só coloca na tela eventos acima de 1 km² [...] e para nós isso não importa. Tem que ser todos os eventos". Teste feito no WFS do Censipam, uma requisição por vez. Medição repetível em `scripts/censipam/fogos_fora_dos_eventos.py`.

## Resposta curta

1. **O Propaga herdava dois cortes do Censipam,** porque a lista de fogos vinha só de `mv_evento_filtro`: o fogo com menos de 3 focos ou menos de 1 km² de buffers, e o fogo dentro da máscara de áreas urbanas e industriais.
2. **Dá para mostrar todos, pela camada `tb_firms` do próprio Censipam:** os focos brutos do VIIRS e do MODIS, sem os dois cortes, com filtro por caixa e por data, no servidor de que a demo já depende.
3. **Fica de fora, hoje, um foco em cada cinco.** Nas últimas 48 h em Roraima, 106 de 508 focos não pertenciam a nenhum evento e formavam 80 fogos pequenos. Na semana de pico de 2026, 67 dos 79 focos em área urbana não tinham evento.
4. **Feito:** `src/fogos_pequenos.js` agrupa esses focos em fogos pequenos, e `buscarDeteccoes` em `src/censipam.js` busca os dados. **Ainda não aparece na tela:** o trecho para colar está no fim deste documento.
5. **Limite que a tela tem de dizer:** estes fogos não passaram pelo filtro do Censipam e têm mais falso positivo; o motor nunca foi calibrado com fogo deste tamanho; e dentro da cidade a projeção não anda, porque a área urbana é "não queima" na grade de combustível.

## O que o Censipam corta

Do FAQ do Painel do Fogo (`docs/pesquisa/painel-do-fogo-censipam.md`):

| Corte | Regra | Pergunta |
|---|---|---|
| Tamanho | Um evento só nasce com 3 focos ou mais, em área rural, cujos buffers de 400 m se cruzam e somam 1 km² ou mais | 2, 6, 18 |
| Satélite | Só o VIIRS inicia um evento; o MODIS só acrescenta a um evento que já existe | 18, 20 |
| Máscara | Áreas "espúrias" de seis classes (edificadas ou urbanas, industriais, petrolíferas, mineração, vulcânicas e bancos de areia), com um buffer de 1 km. Os eventos totalmente contidos nela são desconsiderados | 8 |

São escolhas certas para um painel nacional de fogo em área rural, que precisa de pouco falso positivo. O FAQ informa que, em 2021, a máscara eliminou 1,5% dos eventos do painel, 68% deles em áreas edificadas e 28% em áreas industriais. Para o bombeiro e a defesa civil de um estado, o fogo de 20 ha e o fogo na borda da cidade são justamente os que pedem resposta cedo.

## As fontes testadas

| | `tb_firms` (Censipam) | `tb_deteccao` (Censipam) | CSV diário do INPE (o que a demo já lê em `src/focos.js`) |
|---|---|---|---|
| O que é | Um ponto por detecção: VIIRS (NOAA-20, NOAA-21, S-NPP) e MODIS (Aqua, Terra), no formato do NASA FIRMS | As mesmas detecções já agrupadas por passagem em polígonos (buffer de 400 m), com `npontos` | Focos de todos os satélites, inclusive GOES e METOP |
| Campos | `dt_aquisicao`, `dt_insercao`, `satelite`, `confidence`, `frp`, `daynight`, `version`, brilho, `scan` e `track` | `npontos`, `frp_avg`, `dt_aquisicao`, `satelite`, `modis_inicia`, `dt_insercao` | posição, hora, satélite, município, dias sem chuva, risco de fogo, FRP |
| `id_evento` | **Não traz.** Pertencer a um evento se decide pelo ponto dentro do polígono do evento, que a demo já tem | Não traz | Não traz |
| Máscara urbana | **Não tem:** 86 focos a até 6 km do centro de Boa Vista desde 06/2023 | não testado | Não tem: 172 no mesmo raio desde 01/2023 (39 do GOES-16) |
| Filtro por caixa e data | Sim (`BBOX` e `dt_aquisicao`, WFS 1.0.0) | Sim | Não: um arquivo do Brasil inteiro por dia |
| Roraima, últimas 24 h | 577 focos, 279 kB, 1,1 s | 294 polígonos, 421 kB, 1,4 s | 2,9 MB (hoje) mais 3,7 MB (ontem) |
| Roraima, últimas 48 h | 907 focos; 260 kB com os campos de que a demo precisa, 1,3 s | 451 polígonos, 648 kB, 5 s | os mesmos dois arquivos |
| Atraso | Versão definitiva (`NRT`): mediana de 3,3 h depois da passagem. Versão rápida (`URT`): de 5 min a 1,8 h | o mesmo | cerca de 3 h. Às 23h de 22/11 tinha 171 focos do NOAA-20 no dia; o `tb_firms` tinha 308 |
| Histórico | Desde 29/04/2020, 41 milhões de focos | Desde 29/04/2020 | arquivos diários |
| Chave e CORS | Sem chave, `Access-Control-Allow-Origin: *` | igual | sem chave, CORS aberto |

A camada das frentes que a demo já usa (`mv_deteccoes_classificadas`) não serve para isto: as 170 feições de Roraima têm todas `id_evento`.

**Escolha: `tb_firms`.** É a única que entrega o que falta (o foco bruto, sem máscara, filtrável por caixa) num pedido de 260 kB, no mesmo servidor dos eventos, e é mais completa e mais rápida no VIIRS do que o CSV do INPE. Os focos do INPE continuam na tela como camada opcional: trazem o GOES e o METOP, que o `tb_firms` não tem.

**Um cuidado com a repetição.** A versão rápida e a definitiva da mesma detecção ficam as duas na tabela, com a hora a 1 ou 2 minutos e a posição a até 100 m uma da outra. A regra adotada: mesmo satélite, até 3 minutos e até 150 m é a mesma detecção, e fica a definitiva. Dois pixels vizinhos do VIIRS distam 375 m. Sem isso, um foco isolado viraria "2 detecções" e perderia o aviso de falso positivo. Nas últimas 48 h a regra tirou 137 de 907 linhas.

## Quantos fogos ficam de fora

Só o que cai dentro do estado de Roraima. "Fogo pequeno" é o grupo de focos fora de todo evento cujos buffers de 400 m se tocam, sem o corte de área e sem a máscara. "Urbano" é o foco a até 250 m do centro de uma célula de 200 m da Grade Estatística do Censo 2022 (o IBGE usa células de 200 m nas áreas urbanas). Na semana de pico os fogos são agrupados dia a dia, e os eventos são os dos arquivos mensais de `mv_indicadores_queimadas`.

| | Últimas 48 h (22/11/2026) | Semana de pico de 2026 (27/02 a 05/03) |
|---|---|---|
| Focos únicos | 508 | 10.681 |
| Dentro de algum evento | 402 | 9.294 |
| **Fora de todo evento** | **106 (21%)** | **1.387 (13%)** |
| destes, a até 1 km de um evento (provável borda) | 21 | 303 |
| Focos em área urbana | 0 | 79 |
| **Focos urbanos sem evento** | 0 | **67 (85% dos urbanos)** |
| **Fogos pequenos** | **80** | **927** |
| com 1 detecção | 56 | 645 |
| com 2 detecções | 22 | 179 |
| com 3 ou mais | 2 (1 abaixo de 1 km²) | 103 (82 abaixo de 1 km²) |
| em área urbana | 0 | 32 |
| colados em evento (até 1 km) | 16 | 247 |
| a mais de 1 km de qualquer evento | 64 (19 com 2 ou mais detecções) | 680 (227 com 2 ou mais) |

Leitura:

- **O corte de tamanho pesa mais que a máscara em número, e a máscara pesa mais em consequência.** A maior parte dos fogos de fora é de 1 ou 2 detecções no campo. Mas na cidade quase nada vira evento: 85% dos focos urbanos da semana de pico ficaram sem evento.
- **Dois em cada três fogos pequenos têm uma detecção só.** É onde o falso positivo mora. Por isso o aviso é parte do dado, e não enfeite.
- **Um em cada quatro ou cinco está colado num evento.** É quase sempre a borda do próprio evento, que o painel ainda não juntou ao polígono. O módulo marca esses casos com o evento vizinho, para a tela não os anunciar como fogo novo.
- **Há fogo de verdade entre eles:** em 48 h, 19 fogos com 2 ou mais detecções a mais de 1 km de qualquer evento; na semana de pico, 227.
- **Não medimos a taxa de falso positivo.** Não há verdade de campo aberta para isso. O que se sabe é que o Censipam mascara a cidade justamente porque ela é alta ali.

## O que foi construído

### `buscarDeteccoes` em `src/censipam.js`

Só acréscimo. `buscarDeteccoes(caixa, { horas = 48 })` pede o `tb_firms` da caixa, com tempo-limite de 15 s como as outras buscas, tira a repetição e devolve os focos no mesmo formato de `src/focos.js` (`lon`, `lat`, `hora`, `satelite`, `resolucao`, `frp`), mais `confianca` (`baixa`, `normal` ou `alta`) e `rapida` (verdadeiro enquanto só existe a versão de baixa latência). Falha de rede lança erro.

### `src/fogos_pequenos.js`

Funções puras, sem rede e sem mapa:

| Função | O que faz |
|---|---|
| `foraDosEventos(focos, eventos)` | Tira os focos que caem dentro do polígono de algum evento |
| `agruparFocos(focos, raioM = 400)` | Junta os focos cujos buffers se tocam (centros a até 800 m), em corrente, como nos eventos do Censipam |
| `fogosPequenos(focos, eventos, { celulasUrbanas })` | As duas anteriores e a descrição de cada fogo, do mais recente para o mais antigo |
| `celulasUrbanasDe(populacao)` | Tira da grade do censo, que a demo já carrega, as células de 200 m |
| `fogosParaGeoJSON(fogos)` | Um ponto por fogo, para a camada do mapa |
| `resumoDosFogos(fogos)` | Os números da contagem no topo |

Cada fogo tem:

| Campo | Significado |
|---|---|
| `id` | Estável enquanto o foco mais antigo do grupo existir |
| `lon`, `lat` | Centro (média dos focos) |
| `deteccoes`, `primeira`, `ultima`, `satelites`, `frpMax` | O que os satélites viram |
| `umaSo`, `aviso` | Com uma detecção só, `aviso` é "1 detecção: pode ser falso positivo" |
| `confiancaBaixa` | Verdadeiro quando todas as detecções têm confiança baixa |
| `urbano` | Alguma detecção a até 250 m de uma célula urbana |
| `eventoVizinho` | O `id_evento` a até 1 km, ou `null`: provável borda desse evento |
| `geometria` | `MultiPolygon` com o pixel de cada detecção (375 m no VIIRS, 1 km no MODIS), para servir de ignição à projeção |
| `focos` | As detecções do grupo |

### Conferência com dados reais

O código da demo rodou em Node contra o serviço (22/11, 23h25 UTC) e deu o mesmo que o script em Python, na caixa inteira de Roraima: 907 linhas, 770 focos únicos, 240 fora de evento, 170 fogos pequenos, 120 com uma detecção, 11 com 3 ou mais, 25 colados em evento. O agrupamento levou 50 ms. Os números da caixa são maiores que os da tabela acima porque a caixa pega pedaços da Venezuela, da Guiana, do Amazonas e do Pará.

## Limites

- **Mais falso positivo.** Estes fogos não passaram pelo filtro do Censipam. Dentro da cidade, um foco pode ser telhado quente, indústria, queima controlada ou reflexo. Com uma detecção só, pode ser ruído do sensor.
- **O motor nunca foi calibrado com fogo deste tamanho.** A calibração e a validação usam eventos do Censipam, de 100 ha para cima. A projeção de um fogo pequeno dá uma ideia de direção e alcance, e não uma hora de chegada.
- **Na cidade a projeção não anda.** A grade de combustível marca a área urbana como "não queima" (MapBiomas, classe 24). Um fogo dentro da cidade aparece no mapa como posição; a projeção só propaga se ele estiver na borda, em terreno com vegetação. A ficha tem de dizer isso em vez de mostrar uma mancha vazia.
- **Posição.** O foco do VIIRS tem erro de até um pixel (375 m), e o do MODIS, de 1 km. A geometria de ignição cobre o pixel inteiro.
- **Atraso.** Cerca de 3 h depois da passagem na versão definitiva; a rápida, quando existe, chega em minutos.
- **Borda de evento.** Um foco a poucos metros fora do polígono conta como fogo pequeno; por isso a marca `eventoVizinho`.
- **Um servidor só.** Se o Censipam cair, caem os eventos e os fogos pequenos juntos. Os focos do INPE continuam como segunda fonte, e `fogosPequenos` aceita os focos de qualquer uma das duas.
- **Medição.** Um recorte de 48 h e uma semana. O agrupamento da semana é dia a dia, então um fogo de três dias conta três vezes.

## Decisão

Mostrar todos os fogos: os eventos do Censipam, como hoje, e por cima deles os fogos pequenos e urbanos, tirados do `tb_firms`, com símbolo próprio, ligados por padrão e com o aviso de falso positivo sempre visível. O foco isolado entra, marcado. A camada de focos do INPE continua opcional e desligada.

O que fica com o autor: se o fogo colado em evento aparece (a sugestão é mostrar em tom mais fraco, com o texto "provável borda do evento N"), e se a contagem do topo soma os fogos pequenos aos eventos ou fica ao lado.

## Trecho para a tela

Não editei `src/main.js`, `src/ui/` nem `index.html`. O que colar:

**`index.html`, no painel de camadas, depois da legenda dos eventos:**

```html
<label class="chave">
  <input id="fogos-pequenos" type="checkbox" checked />
  Fogos pequenos e urbanos (fora do filtro do Censipam)
</label>
<ul class="legenda" aria-label="Legenda dos fogos pequenos e urbanos">
  <li><span class="amostra amostra-anel"></span>2 detecções ou mais</li>
  <li><span class="amostra amostra-anel amostra-anel-fraco"></span>1 detecção: pode ser falso positivo</li>
</ul>
<p id="fogos-pequenos-info" class="nota"></p>
<p class="nota">Focos de calor das últimas 48 h que não viraram evento no Painel do Fogo: fogo com menos de 1 km² ou dentro de área urbana. Não passaram pelo filtro do Censipam e têm mais falso positivo, sobretudo dentro da cidade.</p>
```

**`src/estilo.css`** (o anel distingue o fogo pequeno do evento, que é mancha e ponto cheio):

```css
.amostra-anel { background: #fff; border: 3px solid #b3261e; border-radius: 50%; box-sizing: border-box; }
.amostra-anel-fraco { border-width: 1.5px; opacity: 0.7; }
```

**`index.html`, em "Sobre os dados":**

```html
<li>Fogos pequenos e urbanos: focos de calor do VIIRS e do MODIS (NASA FIRMS), pelo Painel do Fogo, Censipam, agrupados pelo Propaga. Não passam pelo filtro de eventos do Censipam.</li>
```

**`src/main.js`, imports:**

```js
import { buscarDeteccoes } from './censipam.js' // junte ao import que já existe
import { celulasUrbanasDe, fogosParaGeoJSON, fogosPequenos, resumoDosFogos } from './fogos_pequenos.js'
```

**`src/main.js`, no objeto `el`:**

```js
fogosPequenos: $('fogos-pequenos'),
fogosPequenosInfo: $('fogos-pequenos-info'),
```

**`src/main.js`, a carga.** Chamar depois de `carregarPainel()` e, de preferência, depois de a população carregar (sem ela, nenhum fogo é marcado como urbano):

```js
// fogos pequenos e urbanos das últimas 48 h: o que o Censipam viu e não virou evento
let fogos = []

async function carregarFogosPequenos() {
  if (!painel) return
  let deteccoes
  try {
    deteccoes = await buscarDeteccoes(CAIXA_RORAIMA)
  } catch {
    el.fogosPequenosInfo.textContent = 'Não foi possível carregar os fogos pequenos agora.'
    return
  }
  fogos = fogosPequenos(deteccoes, painel.eventos, {
    celulasUrbanas: populacao ? celulasUrbanasDe({ celulas: populacao }) : [],
  })
  mapa.addSource('fogos-pequenos', { type: 'geojson', data: fogosParaGeoJSON(fogos) })
  mapa.addLayer({
    id: 'fogos-pequenos',
    type: 'circle',
    source: 'fogos-pequenos',
    layout: {
      visibility: visibilidade(el.fogosPequenos),
      // o fogo com mais detecções fica por cima
      'circle-sort-key': ['get', 'deteccoes'],
    },
    paint: {
      // anel: branco por dentro, borda da cor do fogo. O evento é mancha e ponto cheio.
      'circle-radius': ['interpolate', ['linear'], ['zoom'], 5, ['case', ['get', 'umaSo'], 3, 4.5], 10, ['case', ['get', 'umaSo'], 5, 7.5]],
      'circle-color': '#ffffff',
      'circle-opacity': ['case', ['get', 'umaSo'], 0.6, 0.95],
      'circle-stroke-color': COR.brasa,
      'circle-stroke-width': ['case', ['get', 'umaSo'], 1.5, 3],
      // uma detecção só e fogo colado em evento ficam mais fracos
      'circle-stroke-opacity': ['case', ['any', ['get', 'umaSo'], ['get', 'juntoDeEvento']], 0.6, 1],
    },
  })
  const r = resumoDosFogos(fogos)
  const fora = r.total - r.juntoDeEvento
  el.fogosPequenosInfo.textContent =
    `${inteiro.format(r.total)} fogos fora dos eventos nas últimas 48 h: ${inteiro.format(r.comDuasOuMais)} com 2 detecções ou mais, ` +
    `${inteiro.format(r.comUmaDeteccao)} com 1 só` +
    (r.urbanos ? `, ${inteiro.format(r.urbanos)} em área urbana` : '') +
    (r.juntoDeEvento ? `. ${inteiro.format(r.juntoDeEvento)} estão colados num evento.` : '.')
  // contagem no topo, ao lado da dos eventos
  el.eventosInfo.textContent += ` Mais ${inteiro.format(fora)} ${fora === 1 ? 'fogo pequeno' : 'fogos pequenos'} fora do filtro do Censipam.`
}
```

E, junto das outras chaves:

```js
ligarChave(el.fogosPequenos, ['fogos-pequenos'])
```

**`src/main.js`, em `escolherOrigem`, depois do alerta e antes do foco do INPE:**

```js
const noFogoPequeno = feicaoSob(evento.point, ['fogos-pequenos'], 8)
if (noFogoPequeno) {
  const fogo = fogos.find((f) => f.id === noFogoPequeno.properties.id)
  if (fogo) return { tipo: 'fogo-pequeno', fogo }
}
```

**`src/main.js`, em `prepararOrigem`, antes do caso do foco:**

```js
if (origem.tipo === 'fogo-pequeno') {
  const f = origem.fogo
  const quando =
    f.deteccoes === 1
      ? `em ${horaLocal(f.ultima, DIA_E_HORA)}`
      : `de ${horaLocal(f.primeira, DIA_E_HORA)} a ${horaLocal(f.ultima, DIA_E_HORA)}`
  return {
    // o pixel de cada detecção: 375 m no VIIRS, 1 km no MODIS
    geometrias: [f.geometria],
    ponto: { lon: f.lon, lat: f.lat },
    texto: `<h2 class="origem-titulo">Fogo pequeno, fora do filtro do Censipam</h2>
      <p class="nota">${f.deteccoes === 1 ? '1 detecção' : `${inteiro.format(f.deteccoes)} detecções`} (${f.satelites
        .map(descreverSatelite)
        .join(', ')}), ${quando}.</p>
      ${f.umaSo ? `<p class="alerta">${f.aviso}.</p>` : ''}
      ${f.eventoVizinho !== null ? `<p class="nota">Fica a menos de 1 km do evento ${f.eventoVizinho}: é provável que seja a borda dele.</p>` : ''}
      ${
        f.urbano
          ? '<p class="alerta">Fica em área urbana. Pode ser telhado quente, indústria ou queima controlada, e a projeção não anda dentro da cidade: o modelo só propaga em vegetação.</p>'
          : ''
      }
      <p class="nota">Este fogo não virou evento no Painel do Fogo, por ter menos de 1 km² ou por estar em área urbana, e não passou
      pelo filtro do Censipam. O modelo nunca foi calibrado com fogo deste tamanho: leia a projeção como direção e alcance, e não como hora de chegada.</p>`,
  }
}
```

**Textos, reunidos** (a frente da tela pode ajustar a forma, mas não o conteúdo):

| Onde | Texto |
|---|---|
| Nome da camada | Fogos pequenos e urbanos (fora do filtro do Censipam) |
| Nota da camada | Focos de calor das últimas 48 h que não viraram evento no Painel do Fogo: fogo com menos de 1 km² ou dentro de área urbana. Não passaram pelo filtro do Censipam e têm mais falso positivo, sobretudo dentro da cidade. |
| Fogo de 1 detecção | 1 detecção: pode ser falso positivo |
| Fogo urbano | Fica em área urbana. Pode ser telhado quente, indústria ou queima controlada, e a projeção não anda dentro da cidade: o modelo só propaga em vegetação. |
| Fogo colado em evento | Fica a menos de 1 km do evento N: é provável que seja a borda dele. |
| Toda ficha de fogo pequeno | O modelo nunca foi calibrado com fogo deste tamanho: leia a projeção como direção e alcance, e não como hora de chegada. |
| Falha da busca | Não foi possível carregar os fogos pequenos agora. |

## Como repetir

```
python scripts/censipam/fogos_fora_dos_eventos.py --horas 48
python scripts/censipam/fogos_fora_dos_eventos.py --de 2026-02-27 --ate 2026-03-05
```

Precisa de `shapely`. O período passado usa os arquivos mensais de `dados/brutos/censipam/` (baixados por `scripts/calibracao/baixar_censipam.py`). O resultado vai para `dados/trabalho/fogos_pequenos/` (fora do git), com a lista dos fogos.

## Fontes

- Censipam, [FAQ do Painel do Fogo](https://panorama.sipam.gov.br/painel-do-fogo/perguntas_frequentes.html), perguntas 2, 6, 8, 18 e 20, e 33 a 37 (focos de baixa latência).
- Censipam, GeoServer do Painel do Fogo: camadas `tb_firms`, `tb_deteccao`, `mv_deteccoes_classificadas` e `mv_evento_filtro`, consultadas em 22/11/2026.
- NASA, [FIRMS](https://firms.modaps.eosdis.nasa.gov/): origem dos focos do VIIRS e do MODIS e do formato da tabela.
- INPE, Programa Queimadas: CSV diário de focos, lido em 22/11/2026.
- IBGE, Grade Estatística do Censo Demográfico 2022: células de 200 m nas áreas urbanas.
