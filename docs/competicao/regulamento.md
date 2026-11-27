# Hack Brasil 2026: regras e checklist

Hackathon nacional e gratuito, com uma fase online e uma final presencial em São Paulo. A organizadora é a AI TECH SPACE LLC (EUA). Não é sorteio nem exige pagamento: quem decide é só o júri. Fonte: [regulamento](https://hackbrasil.com/regulamento).

- Participam pessoas físicas com 18 anos ou mais; empresas não se inscrevem como time.
- Times de 1 a 4 pessoas, com **uma única submissão por time** e uma trilha por projeto.
- Trilhas: meio ambiente, cultura, educação, saúde, pagamentos e finanças, cibersegurança, e logística e automação.
- O uso de IA (agentes, copilotos, LLMs) é permitido e recomendado.
- As ferramentas são de livre escolha. **Nenhuma ferramenta de patrocinador é obrigatória**, Firecrawl inclusive. Tecnologia só conta dentro do critério de implementação técnica.
- O projeto continua sendo do time.

Tudo precisa estar pronto até **30/11/2026, 23h59 (horário de Brasília)**. A inscrição é gratuita e não tem seletiva: [hackbrasil.com/inscricao](https://hackbrasil.com/inscricao). A submissão é feita no [painel do time](https://hackbrasil.com/painel/entrar). Dúvidas sobre o regulamento: oi@hackbrasil.com.

Vale a última versão enviada dentro do prazo, então dá para submeter cedo e reenviar se algo melhorar.

## Datas

| Data | Evento |
|---|---|
| 04/11/2026, 21h | Início: só valem commits feitos a partir daqui |
| 30/11/2026, 23h59 | Fim da submissão. O repositório fica congelado até a final |
| 02/12/2026 | Anúncio dos finalistas |
| 04/12/2026, 23h59 | Prazo para os finalistas confirmarem presença |
| 12/12/2026 | Final presencial em São Paulo, com todos os integrantes. Viagem e hospedagem por conta dos participantes |
| 15/12/2026 | O repositório precisa ficar público pelo menos até esta data |

## Inscrição (feita em 21/11/2026)

O time **Ignis Propaga** está inscrito na fase online, por enquanto com um integrante. Integrantes podem ser incluídos pelo painel até 30/11. O Discord do evento tem mentoria diária. A tela de confirmação diz que a fase online "começa em 4 de novembro", texto que parece desatualizado; o prazo de 30/11 do regulamento continua valendo.

- [x] Ter 18 anos ou mais e ser brasileiro (no Brasil ou no exterior), ou estrangeiro residente ou com visto brasileiro válido
- [x] Definir o time, de 1 a 4 pessoas, cada uma em um único time
- [x] A pessoa responsável se inscreve e informa os dados dos demais, declarando que eles concordam
- [x] Confirmar o recebimento do e-mail de confirmação e do convite do Discord (se não chegar, olhar o spam e a aba Promoções)

## Rascunho no painel (e-mail da organização de 27/11/2026)

O rascunho aprovado libera os cupons de créditos dos parceiros (item 10.3). Não é condição para concorrer, mas pede o mesmo que a submissão final, só que antes:

- [x] Repositório público no GitHub (<https://github.com/leodiasilva/propaga>), com um README que explique o problema, a solução e como rodar
- [ ] Vídeo de cerca de 3 minutos (YouTube, Loom, Vimeo ou Google Drive, público ou não listado) em que **cada integrante aparece na câmera explicando a ideia**. Segundo a organização, é o motivo da maioria das recusas. O regulamento só pede "o produto funcionando" (item 7.2), mas o vídeo do Propaga passa a abrir com o autor na câmera ([roteiro](roteiro-video.md))
- [x] Página pública do projeto, em HTTPS e com título: <https://leodiasilva.github.io/propaga/>, conferida em 27/11 (o `index.html` tem `<title>Propaga</title>`)
- [ ] Clicar em "Enviar para revisão" e, depois, não clicar em "Salvar" de novo

Tudo pode ser trocado na submissão final, até 30/11, 23h59.

## Repositório

- [x] Repositório **novo e público** no GitHub, sem fork e sem histórico importado: `leodiasilva/propaga`, criado em 21/11/2026 e publicado em 27/11 com todos os commits
- [x] Todos os commits feitos depois de 04/11/2026, 21h
- [ ] Público pelo menos até 15/12
- [x] Licença que permita ao júri ler, executar e testar o código (open source é recomendado)

## Campos da submissão

- [ ] Nome do projeto
- [ ] Frase de apresentação
- [ ] Descrição do projeto
- [ ] Trilha: Meio ambiente e economia verde
- [ ] Link de cada repositório no GitHub
- [ ] Link da demo funcionando, no ar durante toda a avaliação
- [ ] Vídeo de até 3 minutos, acessível sem login, mostrando o produto funcionando, em português ou inglês
- [ ] Aceite do regulamento e autorização para compartilhar os dados do time e do projeto (sem isso, a submissão não é enviada)

## Critérios de avaliação

O júri dá de 0 a 10 em quatro critérios, todos com o mesmo peso:

| Critério | Como o Propaga pontua |
|---|---|
| Execução técnica | Fluxo completo funcionando de ponta a ponta, com a demo no ar |
| Implementação técnica | Arquitetura e código: motor de taxa de propagação com hora de chegada por caminho mínimo e conjunto de cenários ([ADR 0003](../produto/decisoes/0003-motor-taxa-e-hora-de-chegada.md)), dois regimes de fogo, calibração e validação com incêndios reais, tudo no navegador, com testes automatizados |
| Impacto | Vegetação protegida, biodiversidade, emissões evitadas e o que está no caminho do fogo |
| Comunicação | Vídeo de até 3 minutos e apresentação |

Os 5 melhores de cada trilha, com pelo menos 20 de 40 pontos, vão para a final, onde as notas são refeitas.

**Prêmios:** US$ 6 mil em dinheiro (Convex), além de créditos e serviços de patrocinadores.

**Contexto para a comunicação:** em novembro começa a época de fogo em Roraima, então o tema está atual. O mapa de focos de calor deve ser a ideia mais repetida na trilha; o Propaga se diferencia por projetar o avanço e por tratar o lavrado e a floresta de formas diferentes.

## Riscos e o que fazer

O maior risco é ser desclassificado por descumprir uma regra, mais do que uma falha técnica.

| Risco | O que fazer |
|---|---|
| Fork ou histórico anterior no repositório | Criar o repositório do zero; nunca importar histórico de projetos antigos |
| Reaproveitar código privado anterior | Não copiar. Código aberto que já era público antes do evento pode entrar, com atribuição e sem o histórico original |
| Expor dado pessoal real de terceiros na demo (item 6.9) | A demo não mostra nome, documento, endereço nem outro dado de pessoa. Camadas com nome de imóvel ou de responsável ficam fora |
| Submeter algo que o time não tem o direito de usar (itens 6.5 e 11.3) | Cada fonte de dado tem a licença ou a autorização registrada em `docs/dados/fontes.md` |
| Licença que impeça o júri de ler ou testar | Usar licença aberta e manter o repositório público até 15/12 |
| Demo fora do ar durante a avaliação (item 7.3) | O júri pode então avaliar só pelo vídeo e pelo código. Hospedagem estável, teste em outro dispositivo e o vídeo como reserva |
| Fazer commits depois de 30/11 (itens 7.1 e 8.4) | Na fase online vale o último commit enviado ao GitHub até 30/11, 23h59. Para os finalistas, o repositório fica congelado até a final; commit nesse período pode desclassificar |
| Projeto não se enquadrar na trilha | Falar de conservação e monitoramento ambiental, não só de resposta operacional |
| Modelo parecer previsão exata | Apresentar como apoio à decisão, com faixas de incerteza e a validação |
| Conflito com trabalho institucional | Se algum dado ou código vier de órgão público, confirmar antes se pode ser usado |

## O que o texto do regulamento diz de fato

Leitura do texto completo em 21/11/2026 (versão atualizada em 18/11/2026). Corrige o resumo anterior, que vinha de segunda mão e era mais restritivo do que o texto em um ponto e menos preciso em outros.

**Releitura em 27/11/2026, na versão atualizada nesse dia.** Os itens abaixo seguem valendo com o mesmo texto. A versão nova deixa explícitos o enquadramento na trilha (5.4 e 5.5), a licença (6.6), o prazo do repositório público (6.7) e os temas proibidos (6.8), acrescentados à tabela. Nada do que mudou cria restrição para o Propaga. O júri é anunciado até 30/11, e o jurado com vínculo com um integrante não avalia o time (9.4).

| Item | O que diz | O que muda para o Propaga |
|---|---|---|
| 5.2, 5.4 e 5.5 | A trilha de meio ambiente cobre projetos "cuja função principal é reduzir impacto ambiental, conservar recursos naturais", e cita "monitoramento ambiental e climático" e "ferramentas de apoio à pesquisa ambiental". O problema e o público precisam estar dentro da trilha; o enquadramento é condição para concorrer, não nota | O Propaga reduz a área de vegetação queimada e as emissões, monitora o fogo e serve à pesquisa (validação aberta, incêndios passados). Na descrição e no vídeo, falar de vegetação protegida, terras indígenas, unidades de conservação e carbono, não só de resposta operacional |
| 6.6 | Licença que impeça o júri de ler, executar e testar desclassifica; open source é recomendado | Código MIT e dados com a licença de cada fonte: atende |
| 6.7 | Repositório público e acessível pelo menos até 15/12; privado ou apagado antes disso perde a avaliação | Não mexer na visibilidade até 15/12 |
| 6.8 | Lista de temas proibidos (conteúdo adulto, drogas, armas, ódio, malware, apostas) | Nenhum se aplica |
| 6.1 | Todo o código entregue fica em repositório público no GitHub criado depois de 04/11, 21h, com todos os commits a partir daí. **Todo o código desenvolvido durante o evento precisa estar nesses repositórios** | Os scripts de preparação de dados e de calibração também entram no repositório. Já estão |
| 6.2 | Código anterior não público, "inclusive código privado do próprio time", não pode ser copiado. Código aberto que já era público pode, sem o histórico e com a origem no commit | Nada do IGNIS nem de outro sistema da casa |
| 6.5 | Bibliotecas, APIs e código aberto podem ser usados, respeitadas as licenças. "O time declara que tem o direito de usar tudo o que submete" | Vale também para dados: licença ou autorização de cada fonte |
| 6.9 | "As demos não podem expor dados pessoais reais de terceiros" | **A restrição é a dado pessoal, e na demo.** O texto não proíbe dado real de incidente, nem dado de órgão público |
| 7.1 | Vale a última versão enviada no prazo. O júri avalia o repositório no último commit enviado até 30/11, 23h59 | Commits locais não contam: é preciso enviar ao GitHub |
| 7.3 e 7.4 | Se a demo estiver fora do ar, o júri pode avaliar só pelo vídeo e pelo código. Os jurados não são obrigados a instalar nem a executar o projeto | O vídeo e o README carregam a avaliação se a demo falhar |
| 8.4 | Entre o fim da submissão e a final, os repositórios dos finalistas ficam congelados | Sem commit depois de 30/11 |
| 9.1 | Execução técnica: "se o produto funciona e está completo". Implementação: arquitetura, qualidade do código, escolha e uso das tecnologias. Impacto: efeito sobre o problema e o público da trilha. Comunicação: o vídeo, na fase online | A validação medida pesa em implementação; o que está no caminho do fogo pesa em impacto |
| 9.5 | Desempate: maior nota em execução técnica, depois em impacto | Produto funcionando e completo vale mais que um recurso a mais |
| 11.3 | O time garante que o projeto não viola direitos de terceiros | Dado de órgão exige autorização do órgão |
| 12.2 | Desclassifica quem descumprir o regulamento, os termos ou a lei | Inclui a lei de proteção de dados |
| 14.1 | Depois de 04/11 as alterações do regulamento só corrigem erros ou cumprem a lei, e não criam restrição nova | As regras acima não devem mudar |
