# Propaga: regras do Claude

Simulador de propagação de incêndios em Roraima (projeções de 3, 6 e 12 h), feito para o **Hack Brasil 2026**, trilha Meio ambiente e economia verde. Prazo final: **30/11/2026, 23h59 (Brasília)**. Visão em `docs/produto/visao.md`, regras em `docs/competicao/regulamento.md`, plano em `docs/competicao/cronograma.md` (a pasta `docs/competicao/` é só local, fora do git desde 29/11).

Este repositório será **público**. Tudo o que entra aqui o júri e qualquer pessoa leem.

## Regras da competição (valem mais que conveniência)

1. **Nada de código de outros sistemas da casa.** IGNIS, SIGEO e os demais são privados ou institucionais; copiar código deles pode desclassificar o projeto. Código aberto que já era público antes de 04/11/2026 pode entrar, com atribuição e sem o histórico original.
2. **Nada de dado de órgão público ou de incidente real** (CBMRR, Defesa Civil, banco do IGNIS). Só dados abertos ([fontes](docs/dados/fontes.md)) ou sintéticos.
3. **Sem fork e sem histórico importado.** Todos os commits nascem neste repositório.
4. **Nenhum commit depois de 30/11/2026, 23h59**, até a final de 12/12. Na final presencial de 12/12/2026 os commits foram liberados pela organização, e o trabalho daquele dia está no CHANGELOG.
5. Nada de infraestrutura, endereço, usuário ou senha dos servidores da casa no repositório. A demo roda em hospedagem gratuita própria.

## Como trabalhar

- **Regra de corte:** o escopo do MVP está em `docs/produto/visao.md`. O que não estiver funcionando na sexta (27/11) sai do escopo (data movida de 25/11 em 22/11).
- Commits pequenos e frequentes, com mensagem em português: o histórico faz parte do que o júri vê.
- Sempre que possível, mantenha a demo pública no ar a partir de 23/11. Antes de cada envio, teste em janela anônima.
- Toda decisão de stack, de métrica ou de fonte de dados vai para `docs/arquitetura.md`, com o motivo.
- O CHANGELOG e a situação no `docs/competicao/cronograma.md` são atualizados no mesmo commit.
- O modelo é apoio à decisão: a interface sempre mostra a incerteza (cenário de referência e cenários adversos; até 29/11, "cenário provável" e "pior caso") e a validação.
