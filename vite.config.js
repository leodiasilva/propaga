import { configDefaults, defineConfig } from 'vitest/config'

// base relativa: a demo funciona em qualquer subcaminho do GitHub Pages
export default defineConfig({
  base: './',
  // o worker do MapLibre é um módulo ES
  worker: { format: 'es' },
  test: {
    // .claude/worktrees/ guarda cópias de trabalho inteiras do repositório:
    // sem esta linha, "npm test" na raiz roda os testes delas e infla a contagem
    exclude: [...configDefaults.exclude, '**/.claude/**'],
  },
})
