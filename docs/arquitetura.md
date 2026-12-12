# Arquitetura

Os dados públicos entram, o simulador projeta e a validação calibra os parâmetros.

```mermaid
flowchart LR
    D["Dados públicos<br/>Fogo ativo: Censipam e INPE<br/>Clima: Open-Meteo<br/>Solo: MapBiomas e WorldCover<br/>Relevo: TOPODATA"]
    P["Preparação<br/>Grade de células de 111 m<br/>Classe de combustível<br/>Altitude<br/>Vento e umidade por hora"]
    S["Simulador<br/>Taxa de propagação<br/>Hora de chegada<br/>Lavrado e floresta<br/>Seis cenários"]
    I["Interface<br/>Mapa e clique<br/>Projeção 3, 6 e 12 h<br/>O que está no caminho"]
    V["Validação<br/>Incêndios reais<br/>vistos por satélite"]
    D --> P --> S --> I
    V -- calibra os parâmetros --> S
```

## Etapas

1. **Dados públicos:** eventos de fogo e focos de calor, previsão do tempo, uso do solo, derrubada recente e relevo de Roraima ([fontes](dados/fontes.md)).
2. **Preparação:** os scripts de `scripts/` montam antes uma grade de células de 111 m, publicada como arquivos estáticos. Cada célula tem a classe de combustível (lavrado, floresta, pasto, campo úmido, derrubada recente ou não queima) e a altitude. O vento e a umidade por hora chegam na hora da simulação.
3. **Simulador:** taxa de propagação por célula e hora de chegada por caminho mínimo, com um modelo para o capim do lavrado e outro para a floresta ([ADR 0003](produto/decisoes/0003-motor-taxa-e-hora-de-chegada.md)). A partir da frente de fogo ou do ponto de ignição, gera as manchas de 3, 6 e 12 horas, com cenário de referência e cenários adversos.
4. **Interface:** mapa de Roraima, escolha de um evento de fogo real ou de um ponto por clique, projeção animada, área em hectares e lista do que está no caminho, em ordem de chegada.
5. **Validação:** compara a simulação com o avanço de incêndios reais vistos por satélite, calibra a velocidade de cada vegetação nos casos antigos e mede o acerto nos recentes, que a calibração não viu. O acerto aparece na tela ([ADR 0004](produto/decisoes/0004-calibracao-com-eventos-reais.md), [calibração](pesquisa/calibracao.md)).

## Stack

**Decidido em 21/11 ([ADR 0002](produto/decisoes/0002-stack-no-navegador.md)): opção B, tudo no navegador.** Vite, MapLibre GL 6 e Vitest, com a demo no GitHub Pages. Os testes rodam localmente (`npm test`). O único workflow é o que publica a demo (`.github/workflows/pages.yml`), que roda os testes e o build antes de gerar o artefato do Pages. O worker do MapLibre é empacotado pelo Vite (`?worker&url` em `src/main.js`), porque a versão 6 o procura ao lado do próprio módulo. A comparação abaixo fica como registro do que se pesou na escolha.

| | Opção A: motor em Python com API | Opção B: tudo no navegador, sem servidor |
|---|---|---|
| Motor | Python, exposto por uma API de simulação (o cronograma de 22/11 prevê "API de simulação") | JavaScript no navegador |
| Dados | Lidos pela API | Dados de Roraima preparados antes, servidos como arquivos estáticos |
| Mapa | MapLibre | MapLibre |
| Testes | Locais | Locais, com o Vitest. A opção previa também o GitHub Actions a cada commit, que não foi ligado: os testes só rodam lá dentro do workflow de publicação, antes do build |
| Demo | Precisa de hospedagem com backend | GitHub Pages: gratuito, link público sem login, sem servidor para cair |
| Testadores | Link da demo | Link do Pages; problemas reportados como issues no repositório |

A opção B reduz o risco de a demo cair durante a avaliação, que é um dos riscos listados no regulamento. Ela surgiu quando se pensou em fazer tudo pela nuvem, mas também serve ao desenvolvimento local.

**Acrescentado em 12/12 ([ADR 0009](produto/decisoes/0009-final-modulos-novos-e-servico-de-envio.md)): um serviço pequeno de envio do aviso.** Mandar e-mail ou WhatsApp exige chave, e chave posta num site estático fica à vista de todos. O envio direto passa por um Cloudflare Worker publicado à parte (`servico-envio/`), que guarda as chaves como segredos; o site só conhece o endereço público dele (`src/config_envio.js`). A projeção não depende dele: com o serviço fora do ar ou o endereço vazio, a tela fica com os botões que abrem o WhatsApp e o e-mail da própria pessoa.

**Decisões da tarde de 12/12, com o motivo:**

- **Busca de endereço pelo Nominatim, do OpenStreetMap, e só depois da lista do próprio site** ([spec 11](../specs/11-busca-de-lugar.md)). A lista das 189 localidades já vem com o site e resolve a maior parte das buscas sem nada sair do aparelho. O Nominatim é gratuito, não pede chave e responde ao navegador; a consulta só acontece no envio do formulário, como a política de uso dele exige, e fica restrita à caixa de Roraima.
- **Páginas de política estáticas em `public/`,** sem JavaScript e com letra do sistema ([spec 12](../specs/12-paginas-e-politicas.md)). Um rastreador lê o texto inteiro sem rodar o simulador, a página pesa poucos kB e não faz nenhum pedido a terceiros.
- **Botões "WhatsApp" e "E-mail" pelo serviço de envio.** Com o serviço ligado, o Propaga manda o aviso (Evolution API e Resend) para o contato informado; antes, os botões só abriam o aplicativo da pessoa. Sem o serviço, o comportamento antigo continua.
- **Explicações atrás de botões de informação** (`details.info`, `src/ui/recolher.js`). A ficha tinha texto demais para a tela do celular. Usamos `<details>` e não dica de passar o mouse porque abre no toque e funciona com teclado e leitor de tela.
- **Testes em todo push** (`.github/workflows/ci.yml`). Antes os testes só rodavam no GitHub dentro da publicação, a partir do `main`.
- **Conferência com o Firecrawl** (`scripts/site/conferir_rastreio.mjs` e [docs/pesquisa/conferencia-do-site.md](pesquisa/conferencia-do-site.md)). O site é lido por rastreador de IA; conferir o que ele recebe mostrou o que faltava na página da fase online.

## Motor

**Decidido em 21/11 ([ADR 0003](produto/decisoes/0003-motor-taxa-e-hora-de-chegada.md)):** taxa de propagação em m/min por célula, forma elíptica, hora de chegada por caminho mínimo e conjunto de simulações para a incerteza. Substitui o autômato celular do plano original. A base está na [pesquisa dos sistemas de referência](pesquisa/sistemas-de-referencia.md).

### Como está implementado (v0, 21/11)

| Arquivo | Papel |
|---|---|
| `src/motor/parametros.js` | Classes de combustível e todos os coeficientes calibráveis, com a origem de cada um e o que foi conferido |
| `src/motor/taxa.js` | Taxa da cabeça do fogo (m/min) por classe e clima, e a taxa em cada direção da elipse |
| `src/motor/propagacao.js` | Hora de chegada por caminho mínimo (Dijkstra) e área queimada |
| `src/grade.js` | Escolhe a janela de simulação em torno do ponto clicado, alinhada à grade de combustível e deslocada a favor do vento |
| `src/combustivel.js` | Baixa e junta os blocos de combustível que a janela toca |
| `src/clima.js` | Busca a previsão horária do Open-Meteo e a converte no clima do motor |
| `src/censipam.js` | Busca eventos, frentes e alertas do Painel do Fogo do Censipam, com cópia local |
| `src/rasterizar.js` | Converte os polígonos das frentes em células da grade |
| `src/focos.js` | Busca e lê o CSV de focos de calor do INPE (camada opcional) |
| `scripts/preparar_combustivel.py` | Gera a grade de combustível a partir do MapBiomas (Brasil) e do ESA WorldCover (fora), rodando fora da demo |
| `src/mancha.js` | Cores das faixas de 3, 6 e 12 h e dos cenários adversos |
| `src/ui/chamas.js` | Contas da animação: cor de cada célula num instante e células da frente (funções puras, testadas) |
| `src/ui/animacao.js` | Desenha o fogo andando: a mancha numa camada de canvas do MapLibre e as chamas num canvas por cima do mapa |
| `src/ui/regua.js` | Régua do tempo: toca uma vez depois de cada simulação, pode ser arrastada; respeita o pedido de menos movimento |
| `src/ui/ficha.js` | Textos da ficha do fogo: o primeiro no caminho, as faixas e a lista em ordem de chegada (funções puras, testadas) |
| `src/ui/lista_fogos.js` | Lista dos fogos de agora na ficha inicial, com a localidade mais próxima de cada um (funções puras, testadas) |
| `src/ui/aviso_texto.js` | O aviso do fogo aberto em texto, para o botão "Copiar aviso" (função pura, testada) |
| `src/ui/som.js` | Som de fogo durante a reprodução, gerado no navegador (Web Audio), desligado por padrão |
| `src/regiao.js` | A caixa de Roraima e o recorte pelo contorno do estado: o teste "cai dentro?", o filtro dos fogos e a máscara que cobre o que fica fora |
| `scripts/censipam/guardar_painel.mjs` | Grava o retrato dos fogos que a demo usa quando o Censipam não responde (`public/dados/painel_reserva.json`) |
| `src/cenarios.js` | Os seis cenários (vento, umidade e fogo mais rápido) e o envelope dos cenários adversos |
| `src/simulador.worker.js` | Roda os cenários num Web Worker, sem travar a tela |
| `src/impacto.js` | O que está no caminho do fogo: localidades, terras indígenas, unidades de conservação, rodovias, e o carbono do lavrado em risco |
| `src/relevo.js` | Baixa e decodifica os blocos de altitude que a janela toca |
| `scripts/preparar_territorio.py` | Gera as camadas de território (Painel do Fogo e SIGGARR) |
| `scripts/preparar_infraestrutura.py` | Gera as camadas de população (Grade Estatística do Censo 2022), escolas (CNEFE 2022), saúde (CNES) e linhas de transmissão (EPE) ([pesquisa](pesquisa/infraestrutura-no-caminho.md)) |
| `scripts/preparar_relevo.py` | Gera a grade de altitude a partir do TOPODATA (INPE) |
| `scripts/calibracao/` | Monta os casos reais, mede o erro do avanço e calibra os ajustes do motor (ADR 0004) |

- **Vizinhança de 96 direções** (raio de 6 células). O caminho mínimo só anda nas direções dos vizinhos, então a mancha é um polígono inscrito na elipse real. Com 16 direções e vento de 15 km/h a área saía 41% menor que a teórica; com 96, o erro fica entre 1% e 8%.
- **O tempo de cada passo soma o combustível de todas as células atravessadas.** Uma faixa estreita de mata atrasa o fogo e uma barreira de uma célula o segura, inclusive em diagonal.
- **Desempenho:** janela de 801 × 801 células de 111 m (89 km de lado). De 20 a 480 ms por simulação, conforme o vento. O conjunto de simulações vai precisar de um Web Worker.
- **Combustível real** desde 21/11: MapBiomas (coleção 11, 2025) dentro do Brasil e ESA WorldCover 2021 fora dele, com a floresta cortada nos últimos 24 meses (DETER e PRODES) como classe à parte ([detalhes](dados/fontes.md)).
- **Clima por hora** desde 21/11: o motor recebe um clima para cada hora. Cada passo do fogo usa o clima da hora em que acontece; se não termina dentro da hora, o que falta segue no ritmo da hora seguinte. Assim o fogo desacelera à noite, quando a umidade sobe.
- **Evento sem frente recente** (`frentesDoEvento` em `src/censipam.js`): sem frente das últimas 24 horas, a simulação parte só da frente mais nova que o painel ainda guarda; sem frente nenhuma registrada, o polígono inteiro do evento entra como área em chamas no começo e não há área já queimada. Nos dois casos a ficha e o texto copiado avisam. Esses pontos de partida não foram validados.
- **Ignição pela frente de fogo** desde 21/11: ao escolher um evento do Censipam, o fogo parte de todas as células da frente das últimas 24 horas, e a área que o evento já atingiu vira área sem combustível. Sem isso, com o vento soprando sobre a área queimada, a projeção "requeimava" o próprio evento.
- **Declividade** desde 21/11: cada passo do fogo usa a diferença de altitude entre as duas células. No aclive a velocidade dobra a cada 10 graus; no declive cai, tendendo à metade; o ângulo é limitado a 20 graus (McArthur, 1967; Sullivan e outros, 2014). Fora do Brasil, onde o TOPODATA não cobre, o terreno é tratado como plano.
- **Incerteza** desde 21/11, medida desde 22/11: seis cenários por simulação. O de referência usa a previsão como veio; quatro variam o vento em velocidade (de 0,8 a 1,25 vez) e direção (20 graus para cada lado) e a umidade do capim, dentro do erro da previsão; o sexto é o fogo duas vezes mais rápido que o típico calibrado, com a mata queimando pela borda. Os cenários adversos é o que algum cenário alcança. Decisão pelo espalhamento medido nos incêndios reais: só as variações do tempo cobriam 59% dos avanços observados, e o conjunto atual cobre 81% no treino e 87% no teste ([calibração](pesquisa/calibracao.md)).
- **Secura da mata pelos dias sem chuva** desde 22/11, como padrão da tela: a umidade da serrapilheira cai de 30% (dia de chuva) a 8% (12 dias sem chuva) e passa do limiar de queima com cerca de 4 dias. O limiar vem dos incêndios de Roraima comparados com o fundo dos dias sem chuva do INPE: o fogo em mata passa a aparecer mais que o esperado a partir de 4 a 7 dias. No navegador, desde 26/11, os dias sem chuva vêm do próprio INPE, a fonte da calibração: o número de dias sem chuva que o Programa Queimadas grava em cada foco de calor, nos focos a até cerca de 11 km do ponto (WFS do TerraBrasilis, camada do mês), o do dia mais recente com foco, mais os dias passados até ontem (`src/secura_inpe.js`). Sem foco perto ou sem resposta do INPE, a reserva é a chuva dos últimos 30 dias do Open-Meteo, com dia chuvoso acima de 3 mm. A nota da mata diz de qual das duas veio o número. **Motivo:** nos fogos ativos de 22 a 25/11/2026, a contagem do Open-Meteo deu a mata como úmida em 48 de 234 fogos-dia em que o INPE contava 4 dias ou mais (mediana de 21), com mediana geral de 8 dias contra 18; a calibração e os números da aba Confiança foram medidos com os dias do INPE, e a tela usava outra fonte ([calibração](pesquisa/calibracao.md#os-dias-sem-chuva-da-tela-nos-fogos-de-novembro-2611)). As opções "úmida" e "seca" continuam na tela.
- **Sem enfraquecimento do fogo,** desde 23/11 (variante B): o cenário de referência supõe o fogo ativo o tempo todo. A meia-vida, em uso provisório em 22/11, melhorava o acerto de 6 a 12 h reproduzindo a incerteza de posição do satélite e errava para menos nos incêndios que seguem ativos ([calibração](pesquisa/calibracao.md)). O motor ainda aceita opções testadas e não adotadas, e a demo não usa nenhuma: meia-vida (`ajustes.decaimento`), ciclo dia e noite (`ajustes.ciclo`), atrito de estradas e rios (`ajustes.linhas`) e última queima (`ajustes.queima`) ([o que não entrou](pesquisa/nao-adotados.md)).
- **Umidade do capim:** fica a relação de McArthur. A alternativa pelo déficit de pressão de vapor foi calibrada e errou mais no teste (0,81 contra 0,65).
- **Tempo desde a última queima (MapBiomas Fogo), testado em 22/11 e não adotado.** A recuperação da carga do capim depois da queima tirou só de 0,002 a 0,005 do erro no teste e não mudou a fração dentro do dobro. O motor aceita o ajuste (`ajustes.queima`, opcional), mas a demo não o usa.
- **Cura do capim pelo NDVI do MODIS, testada em 22/11 e não adotada.** O verdor relativo do pixel de 250 m segue as plantas lenhosas do lavrado, não o capim. Calibrado, errou quase o dobro no teste (1,16 contra 0,65). Fica a cura fixa de 95% ([calibração](pesquisa/calibracao.md)).
- **Impacto** desde 21/11: localidades contam como atingidas quando o fogo chega a 500 m delas; terras indígenas e unidades de conservação, quando alguma célula dentro delas é alcançada, com a área atingida; rodovias, pela primeira célula do traçado alcançada. O carbono é só o do lavrado, pela faixa de 551 a 1.474 kg por hectare medida em Roraima. Desde 22/11, escolas e unidades de saúde contam como as localidades (500 m), e linhas de transmissão como as rodovias. A população vem da Grade Estatística do Censo 2022, publicada como lista de células (centro, lado e pessoas) em vez de raster: são só 15 mil células com gente (344 kB), e cada uma conta na fração da sua área que o fogo alcança. Escolas vêm do CNEFE 2022 porque o Catálogo de Escolas do INEP bloqueia acesso automatizado; linhas de transmissão vêm do Webmap da EPE porque o serviço de download do SIGEL (ANEEL) estava fora do ar.
- **Limitações atuais:** vento igual em toda a janela (a previsão é a do ponto de ignição); simular a partir de um foco antigo começa "agora", não na hora da detecção; o carbono de floresta não é estimado, porque não há fator medido aberto para Roraima.
- **Reserva dos fogos** desde 26/11: a ordem é a rede, depois a cópia do navegador ou o retrato publicado com o site (o mais novo dos dois). Quem abre a demo pela primeira vez com o Censipam fora do ar vê os fogos do retrato, com a data na tela. Com cópia ou retrato, a idade de cada detecção conta desde o instante em que a cópia foi tirada. O retrato é gravado de novo antes de cada envio.
- **Recorte pelo estado** desde 26/11: uma máscara cobre tudo o que fica fora do contorno de Roraima (uso do solo, relevo, estradas e mapa-base), os eventos, alertas e fogos pequenos são filtrados pelo centro, e o clique só simula dentro do estado. A grade de combustível continua cobrindo a faixa de fronteira, então um fogo de dentro ainda pode avançar para fora.
- **Uso previsto,** desde 26/11: priorizar o que avisar e proteger, não posicionar equipes nem escolher rota de fuga. O vento no local muda de repente e a previsão não vê isso, e os cenários adversos deixou de alcançar o avanço real em 13% dos casos de teste. Por isso há um aviso junto de cada projeção, e as faixas e chegadas depois de 3 h saem como alcance possível, porque nos testes de 6 a 12 h a projeção exagera.
- **Resumo de Roraima e Risco de Fogo do INPE** desde 12/12 ([spec 09](../specs/09-resumo-estadual-e-risco.md)): a ficha inicial soma o que o Painel do Fogo já entregou (eventos, área, alertas) e conta os eventos ativos com o centro a até 5 km de terra indígena, unidade de conservação ou localidade; a distância é pelo centro porque medir pelo perímetro de cada evento custaria mais e o resumo só orienta o que abrir primeiro. O Risco de Fogo entra como camada opcional de contexto, de um arquivo estático com a data na tela, porque o servidor do INPE só entrega o NetCDF de 11 MB; não entra no motor.

## Decisões que estavam em aberto

Nenhuma continua aberta. Ficam aqui com o que foi decidido e onde está o motivo.

| Decisão | O que ficou | Onde está |
|---|---|---|
| Medida da validação (chamada de "acerto" até 29/11; ver [ADR 0008](produto/decisoes/0008-revisao-da-validacao-e-limites-de-uso.md)) | O avanço do fogo: a fração dos casos em que o avanço simulado fica entre a metade e o dobro do observado, e o erro logarítmico médio do avanço, que é o que a calibração minimiza. A sobreposição de áreas (Sørensen), prevista na ADR, foi medida e descartada: fica perto de zero porque os focos novos de uma passagem aparecem em pontos isolados da borda | [ADR 0004](produto/decisoes/0004-calibracao-com-eventos-reais.md) e [calibração](pesquisa/calibracao.md) |
| Qual evento passado real usar | Nenhum evento escolhido à mão. A validação usa todos os pares de observações seguidas dos eventos do Painel do Fogo em Roraima, de junho de 2023 a novembro de 2026, com os casos a partir de julho de 2025 reservados para o teste | [ADR 0004](produto/decisoes/0004-calibracao-com-eventos-reais.md) e [calibração](pesquisa/calibracao.md) |
| Como apresentar a validação (29/11) | A projeção é a de 3 horas; 6 e 12 horas são alcance possível. A tela e o README dizem "dentro do dobro" em vez de "acerto", com o número de incêndios, o intervalo e os limites: uma constante de 377 m supera o motor nessa medida, e direção e forma não foram validadas. Motor e números não mudam | [calibracao.md](pesquisa/calibracao.md), seção "O que a medida prova" |
| Avaliação em incêndios futuros (29/11) | Regra escrita e registrada em commit antes de medir: cobertura das detecções novas, área projetada e comparação com um anel de mesma área, com intervalo por evento. O resultado entra no README e na tela como sair | [acompanhamento-ao-vivo.md](pesquisa/acompanhamento-ao-vivo.md) |
| Resolução da grade | Células de 0,001 grau (cerca de 111 m), numa janela de 801 × 801 células por simulação. A [ADR 0003](produto/decisoes/0003-motor-taxa-e-hora-de-chegada.md) deixou o tamanho para ser ajustado ao tempo de resposta; o valor adotado e o desempenho medido estão na seção Motor, acima | [ADR 0003](produto/decisoes/0003-motor-taxa-e-hora-de-chegada.md) e [fontes](dados/fontes.md) |

## Peso dos arquivos publicados (12/12/2026)

Decisão tomada na final, depois de o júri apontar o peso dos arquivos de `public/`.

- **Só redução sem perda.** A imagem do uso do solo (`visao.png`) virou PNG de paleta, com os mesmos pixels, e os JSON são publicados sem espaços. Motivo: os blocos de relevo e de vegetação guardam dado nos pixels, e qualquer mudança neles mudaria o resultado do simulador e os números da validação.
- **O relevo fica como está.** A compressão sem perda ganharia menos de 2% em 46 MB de binários; baixar a resolução mudaria as projeções.
- **MapLibre num arquivo separado** do código do Propaga, para o navegador reaproveitar a cópia guardada quando só o código muda.
- **Teto como teste.** `src/peso.test.js` falha se um arquivo de `public/` passar de 1,2 MB, se os dados da primeira carga passarem de 2,03 MB (0,61 MB na rede) ou se um JSON tiver espaços. Os tetos são o medido em 12/12/2026 com folga pequena. Os números estão no README, seção "Peso e carregamento".
