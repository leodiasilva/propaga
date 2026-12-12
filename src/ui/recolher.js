// Menos texto à vista: os parágrafos de explicação de um bloco ficam atrás de um
// botão de informação (um <details>), que abre no toque. Os números, o primeiro
// no caminho e o aviso de segurança continuam sempre visíveis.

/**
 * Recolhe os filhos diretos de `bloco` que casam com `seletor` num <details> com o título dado.
 * Refaz sozinho sempre que o bloco é redesenhado.
 * @param {HTMLElement} bloco
 * @param {string} seletor filhos diretos a recolher (use :scope > …)
 * @param {string} titulo o texto do botão de informação
 */
export function recolherExplicacoes(bloco, seletor, titulo) {
  if (!bloco) return
  const aplicar = () => {
    const alvos = [...bloco.querySelectorAll(seletor)].filter((no) => !no.closest('details.info'))
    if (alvos.length === 0) return
    const caixa = document.createElement('details')
    caixa.className = 'info'
    const resumo = document.createElement('summary')
    resumo.textContent = titulo
    caixa.append(resumo)
    alvos[0].before(caixa)
    caixa.append(...alvos)
  }
  new MutationObserver(aplicar).observe(bloco, { childList: true })
  aplicar()
}
