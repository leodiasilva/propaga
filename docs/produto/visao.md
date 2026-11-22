# Visão do produto

O Propaga projeta para onde o fogo vai em 3, 6 e 12 horas, a partir de um foco de calor em Roraima, e mostra o que está no caminho.

Origem: documento de planejamento "Hack Brasil 2026 — Simulador de propagação de incêndios em Roraima" (claude.ai, 21/11/2026).

## A ideia

O usuário clica no mapa ou escolhe um foco real de satélite. O sistema cruza vento, umidade, relevo e tipo de vegetação, desenha a mancha projetada e lista as comunidades, estradas e terras indígenas dentro dela.

Roraima tem dois regimes de fogo muito diferentes, e o simulador usa parâmetros distintos para cada um:

| Regime | Comportamento | O que manda |
|---|---|---|
| Lavrado (savana) | Capim seco queima rápido | Vento, que decide a direção |
| Floresta | Fogo rasteiro avança devagar | Umidade da serrapilheira |

Quase nenhum outro projeto da trilha deve fazer essa distinção.

## Público

Brigadistas, defesa civil e bombeiros, que precisam decidir para onde mandar a equipe.

## Posicionamento

É **apoio à decisão**, não previsão exata. Por isso a interface mostra a incerteza com faixas de projeção (cenário provável e pior caso), em vez de uma linha única. A validação contra queimadas passadas deixa isso claro.

## Enquadramento na trilha

O projeto concorre na trilha **Meio ambiente e economia verde**, porque sua função principal é monitoramento ambiental e climático, um dos exemplos listados no regulamento (item 5.2).

- **Exclusão a evitar:** o tema ambiental não pode ser só rótulo ou recurso acessório. Aqui o incêndio florestal é o problema central, então o enquadramento é sólido.
- **Regra de foco (itens 5.3 e 5.4):** o problema e o público precisam estar dentro da trilha. O projeto não pode parecer um app de logística de emergência. O argumento é conservação e redução de dano ambiental.
- **Risco (item 5.5):** se o júri achar que o projeto não se enquadra, pode avaliá-lo em outra trilha ou torná-lo inelegível para a final e os prêmios. A descrição e o vídeo devem falar de área de vegetação protegida, biodiversidade e emissões evitadas, não só de resposta operacional.

## Escopo do MVP

Em 9 dias, o MVP entrega um fluxo completo e funcionando: escolher um ponto de ignição, simular e ver o impacto. O júri avalia execução e demo, então menos recursos bem acabados valem mais que muitos pela metade.

| Prioridade | Funcionalidade | Entra no MVP? |
|---|---|---|
| 1 | Mapa com o ponto de ignição escolhido pelo clique ou por um foco real de satélite | Sim |
| 2 | Grade de combustível por classe (savana, floresta, área aberta) a partir do uso do solo | Sim |
| 3 | Vento e umidade por hora, com previsão de curto prazo | Sim |
| 4 | Efeito do relevo (declividade) na velocidade | Sim |
| 5 | Projeção animada em 3, 6 e 12 horas, com área estimada em hectares | Sim |
| 6 | Validação: comparação com um evento passado real, com a métrica de acerto exibida | Sim |
| 7 | Comunidades, estradas e terras indígenas dentro da área projetada | Sim, se sobrar tempo |
| 8 | Briefing em português gerado por IA a partir do resultado | Extra |
| 9 | Alertas por Telegram ou WhatsApp | Fora do MVP |

**Regra de corte:** o que não estiver funcionando na sexta (27/11) sai do escopo (movida de 25/11 em 22/11). Validação e demo no ar valem mais que qualquer recurso extra.
