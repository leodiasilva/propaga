import { configDefaults, defineConfig } from 'vitest/config'

// base relativa: a demo funciona em qualquer subcaminho do GitHub Pages
export default defineConfig({
  base: './',
  // o worker do MapLibre é um módulo ES
  worker: { format: 'es' },
  build: {
    rolldownOptions: {
      output: {
        // O MapLibre (quase todo o JavaScript da página) sai num arquivo próprio. Ele só muda quando a
        // biblioteca muda: quem volta ao site depois de uma atualização do Propaga reaproveita a cópia
        // que o navegador guardou e baixa de novo só o código do Propaga. Os endereços públicos não mudam.
        codeSplitting: {
          groups: [{ name: 'maplibre', test: /node_modules[\\/]maplibre-gl[\\/]/ }],
        },
      },
    },
  },
  test: {
    // .claude/worktrees/ guarda cópias de trabalho inteiras do repositório:
    // sem esta linha, "npm test" na raiz roda os testes delas e infla a contagem
    exclude: [...configDefaults.exclude, '**/.claude/**'],
  },
})
