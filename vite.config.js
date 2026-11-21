import { defineConfig } from 'vite'

// base relativa: a demo funciona em qualquer subcaminho do GitHub Pages
export default defineConfig({
  base: './',
  // o worker do MapLibre é um módulo ES
  worker: { format: 'es' },
})
