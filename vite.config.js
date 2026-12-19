import react from '@vitejs/plugin-react'
import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import { handler } from './api/generate.js'

const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'))

function register(server) {
  server.middlewares.use('/api/generate', handler)
}

export default defineConfig(({ mode }) => ({
  // No GitHub Pages o site fica em /NomeDoRepositorio/. Localmente, na raiz.
  base: process.env.BASE_PATH || '/',
  define: {
    __APP_VERSION__: JSON.stringify(version),
    // `vite build --mode demo` gera o site de demonstração, só com o modo Local.
    'import.meta.env.VITE_DEMO': JSON.stringify(mode === 'demo' ? 'true' : ''),
  },
  plugins: [react(), {
    name: 'cenanotes-local-api',
    configureServer: register,
    configurePreviewServer: register,
  }],
}))
