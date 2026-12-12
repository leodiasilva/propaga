# Specs do Propaga

Cada arquivo desta pasta diz o que uma parte da demo tem de fazer, o que fica de fora e como conferir. É o contrato entre a [visão](../docs/produto/visao.md), o código e os testes.

**Como nasceram.** Estas specs foram escritas em 12/12/2026, a partir do que já estava implementado, testado e documentado no repositório. Elas descrevem o comportamento entregue; não são o plano original, que está na [visão](../docs/produto/visao.md) (21/11/2026) e nas [decisões](../docs/produto/decisoes/). Daqui em diante, toda mudança de comportamento começa pela spec.

## Índice

| Spec | Área | Situação |
|---|---|---|
| [01](01-fogo-de-agora.md) | Fogo de agora: eventos, fogos pequenos e imagem de satélite | Entregue |
| [02](02-projecao.md) | Projeção: motor, cenários e animação | Entregue |
| [03](03-no-caminho.md) | Quem está no caminho e o aviso em texto | Entregue |
| [04](04-incendios-passados.md) | Incêndios passados | Entregue |
| [05](05-confianca.md) | Confiança: validação, limites e reprodução | Entregue |
| [06](06-sem-servidor.md) | Funcionamento sem servidor, reserva e celular | Entregue |
| [07](07-aceiros.md) | Simulador de aceiros | Entregue em 12/12, não validado contra incêndio real |
| [08](08-enviar-e-localizacao.md) | Aviso por WhatsApp e e-mail, e localização do aparelho | Entregue em 12/12 |
| [09](09-resumo-estadual-e-risco.md) | Resumo de Roraima e Risco de Fogo do INPE | Entregue em 12/12 |
| [10](10-envio-do-aviso.md) | Serviço opcional de envio do aviso | Entregue em 12/12; serviço publicado e ligado na demo |
| [11](11-busca-de-lugar.md) | Busca de lugar ou endereço | Entregue em 12/12 |
| [12](12-paginas-e-politicas.md) | Páginas de política, perguntas frequentes e sitemap | Entregue em 12/12 |

As specs 01 a 06 descrevem o que foi entregue na fase online (até 30/11/2026). As specs 07 a 12 são da final e foram escritas junto com o código ([ADR 0009](../docs/produto/decisoes/0009-final-modulos-novos-e-servico-de-envio.md)).

## Formato

Toda spec tem as mesmas seções:

- **Objetivo:** o que a pessoa consegue fazer, em uma frase.
- **Requisitos:** numerados (`R1`, `R2`...), cada um verificável.
- **Fora do escopo:** o que a demo não faz, de propósito.
- **Critérios de aceite:** como conferir, na tela ou por comando.
- **Onde está:** código, testes e decisões relacionadas.

## Regras que valem para todas

1. **Só dados públicos.** Nenhum dado pessoal, nenhum registro de incidente de órgão público ([fontes](../docs/dados/fontes.md)).
2. **Apoio à decisão, não previsão exata.** Toda projeção vem com a incerteza e com o aviso de uso.
3. **Vocabulário fixo:** cenário de referência, cenários adversos, dentro do dobro, alcance possível. O significado de cada termo está no [README](../README.md#palavras-usadas-aqui).
4. **Número publicado tem origem** num arquivo ou script do repositório.
5. **Só Roraima.**

## Como mudar uma spec

1. Edite o requisito ou acrescente um, com o motivo no commit.
2. Ajuste ou escreva o teste que o confere.
3. Mude o código.
4. Atualize o [CHANGELOG](../CHANGELOG.md) no mesmo commit. Decisão de stack, de medida ou de fonte de dados vai também para [docs/arquitetura.md](../docs/arquitetura.md).
