import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Loaded only by the dev server, so a build never opens the database
const backend = {
  name: 'backend',
  async configureServer(server) {
    const { backendForDev } = await import('./server/dev.js')
    backendForDev(server)
  },
}

export default defineConfig({
  plugins: [react(), tailwindcss(), backend],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  server: {
    host: '0.0.0.0',
    port: 5173,
    strictPort: true,
  },
})
