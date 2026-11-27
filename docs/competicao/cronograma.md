# Cronograma acelerado

**Ajustado em 22/11:** o motor e os dados andaram mais rápido que o previsto, e o autor deixa a máquina no projeto pelo menos 16 h por dia, com a GPU (RTX A4000) disponível. O congelamento passa de 25/11 para 27/11, para caber a calibração na GPU e o mapa de probabilidade. A demo pública deve subir assim que o autor autorizar o repositório, sem esperar o congelamento: vale a última versão enviada ao GitHub até 30/11, 23h59, e publicar cedo protege contra imprevistos.

| Quando | Entrega | Pronto quando | Situação |
|---|---|---|---|
| Sáb 21/11 | Inscrição do time Ignis Propaga | Tela de confirmação da fase online | feito |
| Sáb 21/11, bloco 1 (cerca de 1h) | Repositório `propaga` público no GitHub, licença aberta, README e pastas; esqueleto do app com mapa de Roraima | Primeiro commit feito e mapa abrindo localmente | feito localmente. Em 22/11 o repositório foi auditado para a publicação e o passo a passo está em [publicacao.md](publicacao.md); falta criar o repositório no GitHub e fazer o push, por ordem do autor |
| Sáb 21/11, bloco 2 (2 a 3h) | Dados de Roraima: uso do solo (MapBiomas), relevo e focos recentes (FIRMS); script que converte o uso do solo em classes de combustível | Mapa mostra savana, floresta e área aberta, e os focos de calor | uso do solo feito, com o ESA WorldCover no lugar do MapBiomas (acesso fechado); focos feitos, com o INPE no lugar do FIRMS. Ainda em 21/11: o uso do solo passou ao MapBiomas (coleção 11) dentro do Brasil e o relevo entrou pelo TOPODATA |
| Sáb 21/11, bloco 3 (2h) | Motor de simulação v0 ([ADR 0003](../produto/decisoes/0003-motor-taxa-e-hora-de-chegada.md)): grade de células, vento fixo, taxa de propagação por classe de combustível e hora de chegada, com testes básicos | A simulação gera uma mancha a partir de um ponto | feito: clique no mapa desenha as faixas de 3, 6 e 12 h, com combustível uniforme |
| Dom 22/11 | Vento e umidade reais por hora (Open-Meteo), declividade do relevo, regras distintas para lavrado e floresta; API de simulação | Uma chamada à API devolve a projeção de 3, 6 e 12 horas | feito: vento e umidade reais por hora, regras de lavrado e floresta e declividade (21/11); em 22/11, a secura da mata pelos dias sem chuva. Não há API: o motor roda no navegador (ADR 0002) |
| Seg 23/11 | Interface: clique no mapa, escolha de foco real, projeção animada; **primeira demo pública no ar** | O link abre sem login em outro dispositivo | interface adiantada em 21/11: clique no mapa e escolha de evento de fogo real (Censipam) feitos. Em 22/11: interface nova, régua do tempo e animação feitas, e o modo Incêndios passados aberto na tela. Demo pública no ar desde 27/11 |
| Ter 24/11 | Validação contra um evento passado real e calibração dos parâmetros | Métrica de acerto calculada e exibida na tela | feito em 21/11: 62% dentro do dobro no teste, contra 28% sem ajuste. Desde 22/11 a tela mostra o acerto por horizonte (até 3 h e de 6 a 12 h); os números em uso estão em `src/motor/calibracao.json` e congelam em 24/11 |
| Qua 25/11 | Camada do que está no caminho do fogo (comunidades, estradas, terras indígenas) e faixas de incerteza | A lista de itens em risco aparece após cada simulação | feito: lista de itens em risco (21/11) e faixas de incerteza com o pior caso medido nos incêndios reais (22/11: 87% de cobertura no teste) |
| Dom 22 a qui 26/11 | Dados novos (população, escolas, saúde, linhas de transmissão, última queima, cura por NDVI, GOES), correção do viés do vento e experimentos na GPU: motor em PyTorch provado igual ao do navegador, calibração rica, mapa de probabilidade e correção aprendida. Só entra o que baixar o erro de teste | Cada experimento com resultado documentado em `docs/pesquisa/` | feito: motor congelado em 23/11 na variante B, pela escolha final (menor erro perigoso nas secas de El Niño); piso de medida do satélite de 377 m; 72% dentro do dobro nos pares curtos acima do piso. Meia-vida, ciclo dia e noite e atrito de estradas testados e não adotados |
| Sex 27/11 | Integração final, README completo, polimento. **Congelar funcionalidades ao fim do dia** | Demo estável, testes e build passando | feito: revisão final em 27/11 (regulamento relido na versão do dia, histórico dos 137 commits varrido, demo de build conferida, 558 testes e build passando, [referências](../referencias.md) reunidas). **Publicado em 27/11:** repositório `leodiasilva/propaga` e demo em <https://leodiasilva.github.io/propaga/>, conferida no computador e no tamanho de celular |
| Sáb 28/11 | Vídeo (até 3 minutos), com o autor na câmera, teste da demo em janela anônima e em outro aparelho | Vídeo acessível sem login | pendente |
| Dom 29/11 | **Submissão no painel do time** | Confirmação de envio recebida | pendente |
| Seg 30/11 | Reserva: só correções de bug e reenvio, se necessário, antes das 23h59 | Nada novo entra | pendente |

## Frentes abertas em 22/11

Trabalho em paralelo, com uma sessão por frente. Situação em 23/11, 10h. O que falta até o congelamento está na seção seguinte.

| Frente | Pronto quando | Situação |
|---|---|---|
| Pré-publicação | Repositório auditado; README, fontes e arquitetura no estado real; roteiro de publicação escrito | **encerrada.** Nenhum segredo, dado pessoal ou código de outro sistema no histórico. Falta só a ordem de publicar |
| Camadas do mapa-base | Rios, igarapés e estradas visíveis sobre o uso do solo | **encerrada** |
| Registros de combate na calibração ([ADR 0005](../produto/decisoes/0005-dados-de-combate-na-calibracao.md)) | Teste de valor com critérios fixados antes | **encerrada:** resultado negativo; a ADR continua não adotada |
| Ensaio de jurado | Demo aberta do zero, nos dois modos, no computador e no celular, com a lista de defeitos | **feito** numa cópia isolada. As três falhas de rede (bloco que falha e fica guardado, bloco ausente devolvido como página, busca sem tempo-limite) foram corrigidas com teste. Dos defeitos de tela, os cinco que confundem estão corrigidos; o polimento vai até 26/11. Falta repetir na demo hospedada |
| Reconstituição de incêndios passados ([desenho](../produto/reconstituicao.md), [ADR 0006](../produto/decisoes/0006-reconstituicao-por-passagem.md)) | Critérios do desenho | **feito:** núcleo, catálogo, busca por ID e por dia, modo na tela, 8 eventos de vitrine com cicatriz do Sentinel-2, polimento do ensaio e medida agregada recalculada com o motor congelado. Falta a vitrine abrir sem o Censipam (ver abaixo) |
| Motor: projeção de 6 e 12 h | Só entra o que baixar o erro de teste, pela regra fixada antes | **encerrada em 23/11:** motor congelado na variante B, sem meia-vida. O avanço observado entre passagens tem um piso de medida do satélite (377 m), e a projeção de 6 a 12 h continua exagerando; a tela e o README dizem esse limite. Só entra correção de defeito |
| Sentinel-2 do Painel do Fogo ([estudo](../pesquisa/sentinel2-painel-do-fogo.md)) | Dizer onde as camadas servem, com teste real | **estudo feito:** a camada só guarda a imagem mais recente; serve para o fogo de agora, não para o passado. A camada de imagem recente está na tela e as imagens dos eventos ficam guardadas em disco. A mesma frente levantou os [fogos pequenos e urbanos](../pesquisa/fogos-pequenos-e-urbanos.md), que viraram camada. **Encerrada** |
| Teses, dissertações e artigos ([documento](../pesquisa/teses-e-artigos.md)) | Dez perguntas respondidas com fonte conferida | **encerrada:** revista pela condição de El Niño (medida de ano normal não vale como teto nem como limiar) |
| Mapa de probabilidade na GPU | Viável até 26/11 | **fica para depois do concurso:** o motor em PyTorch dá o mesmo resultado que o do navegador ([motor-gpu.md](../pesquisa/motor-gpu.md)), mas é cerca de 30 vezes mais lento por caso |
| Experimento da mata à noite ([documento](../pesquisa/experimento-mata-a-noite.md)) | Regra de adoção fixada antes de medir | **encerrada em 23/11:** resultado negativo; a projeção de 6 a 12 h continua como limite conhecido |
| Tela e incêndios passados | Defeitos dos dois ensaios de jurado corrigidos, vitrine sem rede e acerto apresentado como combinado | **encerrada em 24/11:** 498 testes passando. Ficam para a publicação o ensaio na demo hospedada e num celular de verdade |

## O que falta até o congelamento (27/11)

Em ordem de prioridade. Situação em 26/11, à noite: resta a publicação (item 5), com o ensaio na demo hospedada e num celular de verdade. O vídeo e a submissão seguem o calendário de cima.

| # | O quê | Pronto quando |
|---|---|---|
| 1 | Vitrine dos incêndios passados abrindo sem o Censipam | Os 8 eventos abrem com a rede do Censipam bloqueada, com o rótulo da data dos dados guardados. **Feito em 23/11** ([ADR 0007](../produto/decisoes/0007-vitrine-com-dados-guardados.md)): para os 8 da vitrine o pacote guardado vale antes da rede |
| 2 | Segundo ensaio de jurado | Demo aberta do zero numa cópia isolada, nos dois modos, no computador e no celular, sem defeito que confunda. **Ensaio feito em 23/11** num clone limpo: no computador nada trava e a vitrine abre sem rede; no celular, a folha cobre o mapa nos Incêndios passados e o painel de camadas abre sem altura. Dez defeitos que confundem (o principal: provável de +0 ha ao lado de pior caso de milhares de hectares) e cinco de polimento foram corrigidos no mesmo dia, com teste (492 testes). Falta repetir na demo hospedada e num celular de verdade |
| 3 | Roteiro do vídeo e texto da submissão | Números iguais aos do `calibracao.json` e recursos novos citados. **Feito em 23/11**, com a área queimada de 2024 conferida no Relatório Anual do Fogo 2024 do MapBiomas e os 72% acima do piso de medida na frente dos 62% |
| 4 | Limpeza da árvore antes de publicar | Nada de rascunho, sobra ou texto interno na árvore final; histórico mantido. **Feito em 23 e 24/11:** README revisto para leigos e especialistas, índice do que foi testado e não entrou ([nao-adotados.md](../pesquisa/nao-adotados.md)), termos internos de trabalho retirados e e-mail dos commits trocado pelo endereço noreply |
| 5 | Publicação e teste da demo hospedada | Link aberto sem login em janela anônima e no celular. Espera a ordem do autor |
| 6 | Dados novos na quinta (26/11) | Eventos do Censipam baixados de novo e catálogo regenerado. **Feito em 26/11:** novembro baixado de novo (3.739 passagens) e catálogo com 5.727 eventos, até 26/11 (eram 5.651). O motor e a calibração não mudam: estão congelados desde 23/11 |
| 7 | Tempo de abertura medido | Medido e anotado. **Feito em 26/11**, no build local (`npm run preview`), com o registrador horário rodando na mesma máquina e os arquivos do site já no cache do navegador: a lista de fogos e a contagem de eventos aparecem 0,8 s depois de abrir. Os casos de destaque dos incêndios passados abrem a animação em 1 a 10 s. Num navegador novo, sem cache, a mesma versão de build abriu a lista em 1,0 s e a primeira projeção em 2,2 s, com 3 MB transferidos. A medida que vale para o júri é a da demo hospedada, pela rede: fica para a publicação |
| 8 | Captura agendada das imagens do Sentinel-2 | Roda sozinha junto do registrador horário. **Feito em 23/11:** a cada 3 horas, como processo à parte ([como religar](../pesquisa/acompanhamento-ao-vivo.md#como-religar-depois-de-reiniciar-a-máquina)) |
| 9 | Aviso de segurança e horizonte de 6 a 12 h apresentado como alcance | Aviso junto de cada projeção, no computador e no celular; textos sem prometer apoio a posicionamento de equipe. **Feito em 26/11** (502 testes) |
| 10 | Tela para quem abre sem explicação | Lista de fogos com o lugar, voltar, Roraima inteira a um clique, textos enxutos e ficha sem barra de rolagem, no computador e no celular; convite "E se pegar fogo aqui?", vicinais e relevo sombreado no mapa. **Feito em 26/11** (530 testes) |
| 13 | Reserva sem o Censipam, "Copiar aviso", recorte por Roraima, som e capturas no README | A tela abre com fogos mesmo com o Censipam fora do ar e sem cópia; o aviso copia; o mapa mostra só o estado; o README abre com três capturas. **Feito em 26/11** (548 testes) |
| 12 | Logo | A grade de células do simulador no topo, no ícone da aba e no README. **Feito em 26/11** |
| 11 | Imagem de satélite da cicatriz nos casos de destaque | Os casos de destaque abrem com a imagem do Sentinel-2 de depois do fogo por baixo da simulação, sem depender de serviço externo. **Feito em 26/11**, com quatro dos maiores incêndios de 2024, 2025 e 2026 acrescentados (12 casos) |
| 14 | Pesquisa pedida pelo parecer da pesquisadora | Regra dos 4 dias retestada, leituras de Xaud e Barni, comparação com o Global Fire Atlas. **Feito em 26/11, à noite:** a regra se mantém em 2026 e na mata de borda e de interior; nenhuma fonte dá a curva de secagem em Roraima; o Atlas confirma que o horizonte longo é alcance e que a área do Painel do Fogo é de influência. Achado: os dias sem chuva da tela (Open-Meteo) erram para o lado úmido nos fogos de novembro; corrigido no ramo `secura-pelo-inpe`: a tela lê os dias sem chuva do INPE |

## Dados reais

No ambiente de nuvem do claude.ai, Open-Meteo e FIRMS não responderam e o MapBiomas devolveu 403. O desenvolvimento é **local**. Se algum download falhar aqui também, a saída é prepará-lo pelo GitHub Actions ou baixar manualmente.

## Para ir mais rápido

- Faça commits pequenos e frequentes: o histórico é parte do que o júri vê.
- Publique a demo assim que o repositório for autorizado, sem esperar o congelamento.
- Use o Claude Code em paralelo, com um agente nos dados e outro no motor de simulação.
- **Regra de corte:** o que não estiver funcionando na sexta (27/11) sai do escopo. Validação e demo no ar valem mais que qualquer recurso extra.
