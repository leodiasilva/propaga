# Visão do produto

O Propaga projeta o avanço do fogo em 3 horas e o alcance possível em 6 e 12 horas, a partir de um foco de calor em Roraima, e mostra o que está no caminho.

Este documento guarda a ideia e o escopo como foram escritos no primeiro dia (21/11/2026), com a situação de cada item em 23/11. O que a demo faz hoje está no [README](../../README.md).

## A ideia

O usuário clica no mapa ou escolhe um foco real de satélite. O sistema cruza vento, umidade, relevo e tipo de vegetação, desenha a mancha projetada e lista as comunidades, estradas e terras indígenas dentro dela.

O fogo se comporta de formas muito diferentes no lavrado e na floresta, e o simulador usa parâmetros distintos para cada um:

| Regime | Comportamento | O que manda |
|---|---|---|
| Lavrado (savana) | Capim seco queima rápido | Vento, que decide a direção |
| Floresta | Fogo rasteiro avança devagar | Umidade da serrapilheira |

Essa distinção é o ponto de partida do projeto: um modelo único, feito para outro bioma, erra nos dois.

## Público

Brigadistas, defesa civil e bombeiros, que precisam decidir o que avisar e proteger primeiro.

Revisto em 26/11: o Propaga serve para priorizar, não para posicionar equipes nem escolher rota de fuga. O vento no local muda de repente, a previsão não vê isso, e o fogo pode passar dos cenários adversos.

## Posicionamento

É **apoio à decisão**, não previsão exata. Por isso a interface mostra a incerteza com faixas de projeção (cenário de referência e cenários adversos), em vez de uma linha única. A validação contra queimadas passadas deixa isso claro.

## Enquadramento na trilha

O projeto concorre na trilha **Meio ambiente e economia verde**, porque sua função principal é monitoramento ambiental e climático, um dos exemplos listados no regulamento (item 5.2).

- **Exclusão a evitar:** o tema ambiental não pode ser só rótulo ou recurso acessório. Aqui o incêndio florestal é o problema central, então o enquadramento é sólido.
- **Regra de foco (itens 5.3 e 5.4):** o problema e o público precisam estar dentro da trilha. O projeto não pode parecer um app de logística de emergência. O argumento é conservação e redução de dano ambiental.
- **Risco (item 5.5):** se o júri achar que o projeto não se enquadra, pode avaliá-lo em outra trilha ou torná-lo inelegível para a final e os prêmios. A descrição e o vídeo devem falar de área de vegetação protegida, biodiversidade e emissões evitadas, não só de resposta operacional.

## Escopo do MVP

Em 9 dias, o MVP entrega um fluxo completo e funcionando: escolher um ponto de ignição, simular e ver o impacto. O júri avalia execução e demo, então menos recursos bem acabados valem mais que muitos pela metade.

| Prioridade | Funcionalidade | Entra no MVP? | Situação em 23/11 |
|---|---|---|---|
| 1 | Mapa com o ponto de ignição escolhido pelo clique ou por um foco real de satélite | Sim | Feito, com os eventos de fogo do Censipam e os fogos pequenos e urbanos |
| 2 | Grade de combustível por classe (savana, floresta, área aberta) a partir do uso do solo | Sim | Feito, com o MapBiomas e a derrubada recente do INPE |
| 3 | Vento e umidade por hora, com previsão de curto prazo | Sim | Feito |
| 4 | Efeito do relevo (declividade) na velocidade | Sim | Feito |
| 5 | Projeção animada em 3, 6 e 12 horas, com área estimada em hectares | Sim | Feito, com cenário de referência e cenários adversos |
| 6 | Validação: comparação com um evento passado real, com a medida da validação exibida (chamada de "acerto" até 29/11) | Sim | Feito e ampliado: 13.826 casos reais, acerto na tela e o modo Incêndios passados |
| 7 | Comunidades, estradas e terras indígenas dentro da área projetada | Sim, se sobrar tempo | Feito, com escolas, unidades de saúde, linhas de transmissão, população e janela de chegada |
| 8 | Briefing em português gerado por IA a partir do resultado | Extra | Não feito |
| 9 | Alertas por Telegram ou WhatsApp | Fora do MVP | Fora |

**Regra de corte:** o que não estiver funcionando na sexta (27/11) sai do escopo (movida de 25/11 em 22/11). Validação e demo no ar valem mais que qualquer recurso extra.
