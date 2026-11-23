# ADR 0001: o projeto do Hack Brasil é o simulador de propagação

**Data:** 21/11/2026 · **Situação:** aceita

## Contexto

O autor tem vários sistemas próprios (IGNIS, Fluxo, Demanda, rastreio de viaturas, frota de drones), mas o regulamento proíbe copiar código anterior que não fosse público. Com 9 dias de prazo, a orientação foi escolher um único projeto e entregar uma versão pequena e funcionando. O foco escolhido foi meio ambiente e incêndios florestais.

## Opções avaliadas

| Ideia | Ponto forte | Por que não foi a escolha |
|---|---|---|
| Triagem de focos com briefing por agente de IA (cruza focos, vento, vegetação e comunidades e gera uma fila priorizada) | Impacto claro: equipes pequenas não conseguem atender todos os focos | Fica perto do "mapa de focos", a ideia mais repetida da trilha |
| Verificação por drone, do foco ao plano de voo (waypoints exportáveis) | Une satélite, drone e decisão, e é raro em hackathon | Depende de integração com hardware e alonga o escopo |
| **Simulador de propagação para Roraima** | Pontua bem em implementação técnica e na apresentação; explora os dois regimes de fogo de RR | Escolhida |
| Alerta comunitário de baixa conectividade (Telegram, WhatsApp, PWA offline) | Impacto social forte | É difícil provar que funciona sem expor dados pessoais reais |
| Avaliação rápida de área queimada (Sentinel-2) | Útil depois do fogo | Resultado visual menos impactante |

A combinação sugerida na conversa original era triagem mais drone. O autor preferiu o simulador.

## Decisão

Construir o **Propaga**, simulador de propagação de incêndios em Roraima, na trilha Meio ambiente e economia verde. A triagem e o briefing por IA entram, no máximo, como extras (item 8 do MVP), e os alertas ficam fora.

## Consequências

- O risco é o modelo parecer simplificado demais. Por isso ele é apresentado como apoio à decisão, com faixas de incerteza e validação contra queimadas reais.
- O código é escrito do zero num repositório novo; nada vem do IGNIS.
- As ideias descartadas ficam registradas aqui para depois da competição.
