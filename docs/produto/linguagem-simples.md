# Linguagem simples no Propaga

Revisão de 12/12/2026. O Propaga fala com gente que nunca usou o site e não conhece termos de combate a incêndio, de mapa ou de meteorologia. Este documento guarda as regras da revisão, os canais revistos e exemplos de antes e depois.

Os exemplos usam os dados dos testes (`src/ui/aviso_texto.test.js`). Não são avisos de um incêndio em curso.

## Regras

1. **Primeiro o que a pessoa precisa saber:** onde fica o fogo, o que ele pode alcançar e quando. Quanto o fogo pode crescer vem depois.
2. **Frases curtas, voz ativa, uma ideia por frase.**
3. **Sigla e termo técnico são explicados na primeira vez.** Exemplos: "1 ha, ou hectare, é um quadrado de 100 m de lado"; "a cabeça do fogo (a parte que avança mais rápido)"; cenário de referência é a simulação que usa a previsão do tempo como está; cenários adversos supõem vento diferente do previsto, ar mais seco ou fogo mais rápido.
4. **Só a faixa de 3 horas é projeção.** As de 6 e 12 horas são alcance possível, e o texto diz isso com essas palavras.
5. **Chegada é possibilidade, não hora marcada.** Com janela, o texto diz "pode chegar entre…". O fogo pode chegar antes da hora mais cedo, e o texto diz isso.
6. **A incerteza vai junto com o texto que sai do site.** O aviso copiado ou enviado é lido longe da tela: leva o que é experimental, a janela de chegada e a frase de segurança.
7. **Sem dados ao vivo, a tela diz o que aconteceu, a data e a fonte:** "Os dados ao vivo estão indisponíveis. O mapa mostra os registros de [data e hora], da fonte [nome]."
8. **A tela descreve e não manda.** Nenhum texto dá instrução de evacuação, de rota de fuga ou de posicionamento de equipe.
9. **O vocabulário do projeto não muda:** cenário de referência, cenários adversos, dentro do dobro, alcance possível.
10. **Números, datas e limites ficam como estavam.** A revisão mexe na forma de dizer, não no que é dito.

A frase de segurança não foi alterada: "Não use para posicionar equipe nem rota de fuga: o vento pode virar, e o fogo pode passar dos cenários adversos. Direção, área e horários de chegada não foram validados para uso operacional: leia como alcance possível." O serviço de envio só aceita avisos que tragam o começo dela ("Não use para posicionar equipe nem rota de fuga").

## Canais revistos

| Canal | Onde fica | O que mudou |
|---|---|---|
| Texto copiado e compartilhado ("Copiar aviso", WhatsApp, E-mail e envio direto) | `src/ui/aviso_texto.js` | Reescrito: nova ordem, chegada com a hora do relógio de Boa Vista e o dia, termos explicados, projeção de 3 horas separada do alcance possível |
| E-mail, assunto | `src/envio_regras.js` (regra), `src/ui/enviar_aviso.js` (botão E-mail), `servico-envio/src/index.js` (envio direto) | Um assunto só nos dois caminhos: diz que é simulação e onde fica o fogo |
| E-mail, corpo | o mesmo texto do aviso | O corpo é o aviso compartilhado. No botão E-mail, o aviso que não cabe no endereço é cortado em linha inteira, e a frase de segurança fica |
| Avisos da tela: dados ao vivo indisponíveis | `src/main.js` (topo e lista), `src/ui/resumo_estadual.js` | Dizem o que aconteceu, a data dos registros e a fonte |
| Avisos da ficha: chegada e velocidade | `src/ui/ficha.js`, `src/main.js` | "pode chegar entre…" no destaque e na lista; "O fogo começa em…"; cabeça do fogo explicada; "metros por minuto" |
| Avisos dos fogos pequenos e urbanos | `src/ui/fogos_pequenos_tela.js` | "falso alarme" no lugar de "falso positivo", como a aba Confiança já dizia; "o modelo não foi ajustado" no lugar de "o motor não foi calibrado" |
| Lista dos fogos de agora | `src/ui/lista_fogos.js` | Lida e mantida |
| Mensagens de erro | `src/ui/erros.js`, `src/localizacao.js`, `src/ui/envio_servico.js`, `src/ui/envio_direto_tela.js`, `src/envio_regras.js`, `servico-envio/src/index.js` | Lidas e mantidas: já dizem o que houve e o que a pessoa pode fazer. A mensagem de serviço fora do ar ainda mostra o código do erro entre parênteses, para quem for relatar o problema |

O envio de e-mail em si (provedor, chaves, limites) ficou fora desta revisão.

### O que não foi revisto nesta rodada

- Os textos da aba Confiança (`src/validacao.js`) e os avisos de El Niño e da mata (`src/ui/avisos.js`). Levam números da validação e avisos de limite, e pedem uma revisão com mais calma. Falta explicar "El Niño" e "NOAA" na primeira vez.
- A ficha dos incêndios passados, o Risco de Fogo e os aceiros (`src/ui/ficha_passado.js`, `risco_fogo.js`, `aceiro_tela.js`).
- Os textos fixos do `index.html`. Na parte lida (o topo, a tela inicial e as abas da ficha) não houve mudança; o painel de camadas e a busca dos incêndios passados não foram lidos.
- A sigla Censipam (Centro Gestor e Operacional do Sistema de Proteção da Amazônia) ainda aparece sem explicação na tela.

## Antes e depois

### 1. Aviso na tela: dados ao vivo indisponíveis

No resumo de Roraima, no topo da ficha inicial.

Antes:

> **Roraima na cópia de 11/12, 18:05** Censipam fora do ar: estes números não são ao vivo.

Depois:

> **Roraima em 11/12, 18:05** Os dados ao vivo estão indisponíveis. O mapa mostra os registros de 11/12, 18:05, da fonte Painel do Fogo (Censipam), guardados neste navegador.

Na barra do topo, antes: "Censipam fora do ar: fogos de 11/12, 18:05". Depois: "Dados ao vivo indisponíveis. Registros de 11/12, 18:05, do Painel do Fogo (Censipam)".

Quando os registros vêm do retrato publicado com o site, o fim da frase é "publicados junto com o site".

### 2. Avisos da ficha: chegada, velocidade e fogos pequenos

| Antes | Depois |
|---|---|
| entre 9 h 10 (nos cenários adversos) e 11 h (referência) | pode chegar entre 9 h 10 (nos cenários adversos) e 11 h (no cenário de referência) |
| a partir de 2 h, nos cenários adversos; fora do cenário de referência em 12 h | pode chegar a partir de 2 h, só nos cenários adversos; no cenário de referência, o fogo não chega em 12 h |
| Ignição em pasto ou lavoura. A cabeça do fogo chega a 11 m/min. | O fogo começa em pasto ou lavoura. A cabeça do fogo, que é a parte que avança mais rápido, chega a 11 metros por minuto. |
| 1 detecção: pode ser falso positivo | 1 detecção: pode ser falso alarme |

### 3. Mensagem compartilhada

Antes:

```text
PROPAGA · simulação de fogo (experimental: apoio à decisão, não previsão exata)
A 15 km de Tezão (Bonfim)
Evento 7215602, ativo · 14,6 km² em 8 dias · última detecção há 12 h
Projeção feita em 26/11/2026, às 21h30 (hora de Boa Vista).

Avanço no cenário de referência: +342 ha em 3 h. Alcance possível: +911 ha em 6 h e +2.025 ha em 12 h. Cenários adversos em 12 h: +5.157 ha.

No caminho, pela hora mais cedo:
1. Muriru (Terra indígena): entre 9 h 10 (nos cenários adversos) e 11 h (referência)
2. Vila Nova (Localidade): a partir de 11 h 40, nos cenários adversos; fora do cenário de referência em 12 h

Moradores recenseados na área em 12 h (Censo 2022): 120 no cenário de referência; até 900 nos cenários adversos.
Vento de 11 km/h do leste, 33 °C, umidade do ar de 51%.

Não use para posicionar equipe nem rota de fuga: o vento pode virar, e o fogo pode passar dos cenários adversos. Direção, área e horários de chegada não foram validados para uso operacional: leia como alcance possível.
```

Depois:

```text
PROPAGA · simulação de fogo em Roraima. É experimental: ajuda a decidir, não é previsão exata.
A 15 km de Tezão (Bonfim)
Evento 7215602, ativo · 14,6 km² em 8 dias · última detecção há 12 h
Simulação feita em 26/11/2026, às 21h30 (hora de Boa Vista).

O que o fogo pode alcançar primeiro:
1. Muriru (Terra indígena): pode chegar entre 06h40 e 08h30 de 27/11
2. Vila Nova (Localidade): pode chegar a partir de 09h10 de 27/11, só nos cenários adversos
A hora mais cedo é a dos cenários adversos (vento diferente do previsto, ar mais seco ou fogo mais rápido). A mais tarde é a do cenário de referência (a previsão do tempo como está). O fogo pode chegar antes. Depois de 00h30 de 27/11, que são 3 horas de simulação, as chegadas são alcance possível, não projeção.

Quanto o fogo pode crescer no cenário de referência (1 ha, ou hectare, é um quadrado de 100 m de lado):
Em 3 horas, mais 342 ha (projeção).
Em 6 horas, mais 911 ha, e em 12 horas, mais 2.025 ha (alcance possível, não projeção).
Nos cenários adversos, mais 5.157 ha em 12 horas.

Moradores na área que o fogo pode alcançar em 12 horas: 120 no cenário de referência; até 900 nos cenários adversos. São moradores contados no Censo 2022 (IBGE), não pessoas atingidas.
Tempo na hora da simulação: vento de 11 km/h vindo do leste, 33 °C, umidade do ar de 51%.

Não use para posicionar equipe nem rota de fuga: o vento pode virar, e o fogo pode passar dos cenários adversos. Direção, área e horários de chegada não foram validados para uso operacional: leia como alcance possível.
```

O que mudou e por quê:

- A lista do que o fogo pode alcançar subiu para o começo.
- A chegada vem com a hora do relógio e o dia. Antes vinha só o tempo contado desde a simulação ("entre 9 h 10 e 11 h"), que fora do site pode ser lido como hora do dia.
- Os dois cenários e o hectare são explicados onde aparecem primeiro.
- A mensagem diz a partir de que hora as chegadas deixam de ser projeção.
- A linha dos moradores diz que são moradores contados no Censo, não pessoas atingidas, como a tela já dizia.

### 4. E-mail

O projeto tem e-mail por dois caminhos: o botão "E-mail", que abre o programa de e-mail da pessoa com o aviso pronto, e o envio direto pelo serviço de envio (`servico-envio/`).

Assunto, antes: "Propaga · simulação de fogo: A 15 km de Tezão (Bonfim)" no botão e "Aviso do Propaga: simulação de fogo" no serviço, igual para qualquer fogo.

Assunto, depois, nos dois caminhos:

```text
Simulação de fogo do Propaga: A 15 km de Tezão (Bonfim)
```

Corpo: a mensagem compartilhada do item 3, sem mudança de um canal para o outro. No envio direto ela vai inteira. No botão "E-mail" o endereço tem limite de tamanho (1.800 caracteres já codificados): este exemplo passa do limite e é cortado depois da lista do que o fogo pode alcançar, em linha inteira, com reticências. O começo e a frase de segurança ficam.

O serviço de envio já publicado só passa a usar o assunto novo depois de ser publicado de novo.
