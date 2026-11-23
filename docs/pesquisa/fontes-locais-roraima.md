# Fontes locais de Roraima

Pesquisa de 21/11/2026 no SIGGARR da FEMARH e nas publicações da Embrapa Roraima, indicados pelo autor. Os arquivos baixados estão em `dados/brutos/siggarr/`, fora do git.

## 1. SIGGARR (FEMARH)

Endereço: [siggarr.femarh.rr.gov.br](https://siggarr.femarh.rr.gov.br/). Sistema de Informação Geográfica e Gestão Ambiental de Roraima. O mapa é público, sem login, e cada camada tem botão de download em GeoJSON, KML, SHP e Excel. As camadas saem de `index.php?r=dados&c=<nome>.geojson`.

### Camadas de fogo

| Camada | Conteúdo conferido | Uso no Propaga |
|---|---|---|
| **Cicatriz de queimada** (`view_inpe_cicatriz_queimada`) | 40.741 polígonos, de 02/08/2023 a 09/11/2026, em 222 datas de observação. Origem: alertas do INPE em área não florestal, pelos satélites AMAZONIA-1 e CBERS-4A (câmera WFI). Cada polígono tem data de observação e área | **Validação e calibração.** É a cicatriz datada que faltava: mede área queimada, não área de influência |
| **Queima prescrita** (`ibama_queima_prescrita`) | 629 pontos, de 20/08/2024 a 01/02/2025. Traz data, executor (brigada de queima prescrita, comunidade ou brigada), região (Raposa, Pedra Branca, Serra da Moça, São Marcos, Malacacheta, Araçá), objetivo, condição da vegetação e área estimada | Separar queima planejada de incêndio. Verdade de campo para a tipificação em Roraima |
| **Área licenciada para uso do fogo** (`controle_queimadas_AAAA`, pontos de 2023 a 2026; `vw_queimadas_area`, polígonos de 2026) | 444 autorizações em 2026 e 291 em 2024, com período autorizado, atividade (restos de cultura, restos de exploração, pasto) e área | Marcar eventos que coincidem com queima autorizada |
| **Focos de queimadas (48 h)** | 615 focos, repassados do INPE | Já temos pela fonte original |

Cicatrizes por ano:

| Ano | Polígonos | Área somada |
|---|---|---|
| 2023 (a partir de agosto) | 8.902 | 5.030 km² |
| 2024 | 9.326 | 7.026 km² |
| 2025 | 9.180 | 4.096 km² |
| 2026 (até 09/11) | 13.333 | 7.830 km² |

Em 2026 há 58 datas de observação, com intervalo típico de 2 a 5 dias na estação seca. A área mediana de um polígono é 0,2 km²; o maior tem 196 km².

### Camadas de base

| Camada | Conteúdo | Uso |
|---|---|---|
| **Rodovias** | 1.295 trechos: 212 federais, 194 estaduais e **889 municipais (vicinais)**, com revestimento | Barreira ao fogo e o que está no caminho. As vicinais não existem na base federal do Censipam |
| **Localidades** | 189 comunidades e vilas, com município e fonte (IBGE, FAB) | Comunidades no caminho do fogo |
| Terras indígenas, unidades de conservação estaduais e federais, projetos de assentamento, sedes municipais | Polígonos e pontos | O que está no caminho |
| FBDS: rios de margem simples e dupla, massa d'água, nascentes | Hidrografia fina | Barreiras que a grade de 111 m não vê |
| FBDS: fitofisionomia e uso do solo | Floresta e cerrado | Conferência do combustível |
| Curvas de nível, drenagem | Relevo e rede de drenagem | Apoio |
| Imagens: Sentinel-2, CBERS-4A, Landsat, RapidEye, ALOS | Mosaicos de fundo | Só visualização |

### Limitações e cuidados

- **Não é lido direto pelo navegador:** o servidor não envia o cabeçalho que libera o acesso de outros sites. O uso é por script de preparação, que gera arquivos estáticos.
- **Tamanho:** a camada de cicatrizes tem 141 MB em GeoJSON. Fica fora do git; o Propaga publica só o recorte de que precisar.
- **Dado pessoal:** as camadas de licenciamento trazem nome do imóvel, endereço e número de processo. O Propaga usa só geometria, período e atividade. Nomes e processos não vão para o repositório nem para a tela.
- **Resolução:** as cicatrizes vêm da câmera WFI, com pixel de 64 m. Polígonos pequenos podem faltar. O intervalo entre observações depende de céu limpo.
- **Termos de uso:** o portal é público e oferece download, mas não achei licença escrita. Confirmar com a FEMARH antes de publicar derivados.
- **Classe do alerta:** o nome completo da camada é "Alerta de Desmatamento não Floresta, cicatriz de queimada". Cobre vegetação não florestal (lavrado). Cicatriz dentro de floresta não aparece aqui.

### O que isso muda no plano de calibração (ADR 0004)

1. **As cicatrizes datadas entram como segunda verdade de campo**, ao lado dos perímetros do Censipam. O Censipam dá o avanço em horas, com buffer de 400 m; a cicatriz dá a área realmente queimada, a cada poucos dias.
2. **Dá para medir o quanto o buffer do Censipam superestima** em Roraima, comparando a área de influência de um evento com a cicatriz do mesmo lugar.
3. **Os casos de queima prescrita e de queima licenciada saem do treino** ou são marcados. Fogo conduzido por brigada não se comporta como incêndio livre, e ensinaria o modelo a propagar menos.
4. **As vicinais e os rios finos viram barreiras** na grade de combustível.

## 2. Embrapa Roraima

Endereço: [busca de publicações da Embrapa Roraima](https://www.embrapa.br/en/web/roraima/busca-de-publicacoes). A busca por "fogo" devolveu 9 publicações. Li só os resumos na página de cada uma; os textos completos estão nos repositórios Alice e Infoteca-e e ainda não foram lidos.

| Publicação | Ano | Por que interessa | Texto completo |
|---|---|---|---|
| Reis, Xaud, Xaud, Barni e outros. *Monitoramento de material combustível vegetal em áreas de risco de incêndios florestais no território sul de Roraima, município de Rorainópolis* | 2020 | Mede a umidade da serrapilheira em floresta de Roraima na estação seca, junto com temperatura e umidade do ar, em pontos com e sem histórico de fogo. É o dado local para trocar a escolha "mata úmida ou seca" por uma estimativa | [Alice, doc 1144596](http://www.alice.cnptia.embrapa.br/alice/handle/doc/1144596) |
| Messias, Xaud, Xaud e outros (INPE e Embrapa). *Monitoramento DETER em Áreas de Vegetação Não-Florestal na Amazônia Brasileira* | 2024 | Descreve o método dos alertas em vegetação não florestal, que é a origem da camada de cicatrizes do SIGGARR. Leitura obrigatória antes de usar as cicatrizes na validação | [página da publicação](https://www.embrapa.br/busca-de-publicacoes/-/publicacao/1182955/monitoramento-deter-em-areas-de-vegetacao-nao-florestal-na-amazonia-brasileira) |
| Citó, Xaud, Pequeno, Barbosa, Castilho, Barni e Xaud. *Distribuição espaço-temporal das cicatrizes de fogo em florestas da região sul de Roraima* | 2024 | Mapeia onde e quando o fogo entra na floresta no sul do estado. Explica o mecanismo: a queimada de pasto ou roça escapa e vira incêndio de sub-bosque; a repetição torna os incêndios mais intensos | [Infoteca-e, doc 1182965](http://www.infoteca.cnptia.embrapa.br/infoteca/handle/doc/1182965) |
| Silva, Xaud, Oliveira e outros. *Monitoramento de parâmetros meteorológicos de risco de fogo em ecossistemas florestais na região do Apiaú, Roraima* | 2006 | Medições de campo de risco de fogo em floresta | [Infoteca-e, doc 1112281](http://www.infoteca.cnptia.embrapa.br/infoteca/handle/doc/1112281) |
| Militão e Castilho. *Flamabilidade de espécies herbáceas em áreas de campinarana no Parque Nacional do Viruá* | 2024 | Flamabilidade medida de plantas de campinarana, vegetação do sul de Roraima que nossa grade trata como campo úmido ou lavrado | [Alice, doc 1176261](http://www.alice.cnptia.embrapa.br/alice/handle/doc/1176261) |
| Xaud, Carvalho, Xaud e outros. *Avaliação de espécies herbáceas como aceiros verdes contra fogo acidental em Roraima* | 2007 | Aceiros verdes testados no estado; útil para a regra de barreiras | Alice |
| Costa, Candido e outros. *Uso do fogo em pastagens naturais* | 2011 | Contexto do uso do fogo em pasto nativo | Alice |
| Crisóstomo, Xaud e outros. *Caracterização fitossociológica para o monitoramento de florestas atingidas por incêndios florestais na região sul de Roraima* | 2020 | Efeito do fogo na floresta; serve ao argumento de impacto | Alice |

Os nomes que se repetem são Haron Xaud, Maristela Xaud e Paulo Barni, os mesmos que a pesquisa de artigos já tinha apontado. São os pesquisadores de referência em fogo em Roraima e um contato natural para o autor.

### O que aproveitar

1. **Umidade da serrapilheira medida em Roraima** (Reis et al., 2020). Hoje o motor usa o limiar de 23% de um estudo do Pará. Ler o texto completo e extrair a relação entre umidade do ar e umidade da serrapilheira.
2. **Método das cicatrizes do DETER não floresta** (Messias et al., 2024), para saber o que a camada do SIGGARR vê e o que deixa passar.
3. **Mecanismo da passagem do fogo do pasto para a floresta** (Citó et al., 2024): reforça a regra "a mata é barreira até secar" e dá o texto para o vídeo.

## 3. Dados de combate do CBMRR (IGNIS)

O autor sugeriu usar os pontos de combate registrados no IGNIS. O valor é real: eles diriam quais eventos foram combatidos, que é o viés que a calibração não consegue ver.

**Usados uma única vez, em 22/11/2026, num teste fora do repositório, com resultado negativo; nada deles entrou no produto, na calibração nem na demo** (ver a ADR 0005). Correção de 21/11/2026: o texto oficial do regulamento não veda dado real de incidente. O item 6.9 proíbe expor dado pessoal real de terceiros na demo, e os itens 6.5 e 11.3 exigem que o time tenha o direito de usar o que submete. A proibição mais ampla estava na regra 2 do `CLAUDE.md` deste projeto, escrita a partir de um resumo. A [ADR 0005](../produto/decisoes/0005-dados-de-combate-na-calibracao.md) propõe as condições de uso.

Texto anterior, mantido como registro: a regra 2 do `CLAUDE.md` deste projeto proíbe dado do CBMRR e do banco do IGNIS. O caminho limpo, se o autor quiser seguir, tem duas condições: autorização do CBMRR por escrito e consulta à organização (oi@hackbrasil.com) sobre o uso de dado institucional só na calibração, fora da demo e do repositório. Uma alternativa sem esse risco é a camada de notificações de combate que o Censipam já publica no Painel do Fogo (pergunta 14 do FAQ), se ela estiver disponível no serviço público.
