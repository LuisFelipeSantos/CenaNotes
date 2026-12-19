import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { handler } from './api/generate.js'

function register(server) {
  server.middlewares.use('/api/generate', handler)
}

export default defineConfig({
  plugins: [react(), {
    name: 'cenanotes-local-api',
    configureServer: register,
    configurePreviewServer: register,
  }],
})
