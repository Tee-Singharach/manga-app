import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// MangaDex rejects proxied requests that carry a browser User-Agent,
// so the proxy identifies itself honestly.
const proxyHeaders = { 'user-agent': 'manga-reader-dev/1.0' }

const imageProxyConfig = (remotePath) => ({
  target: 'https://uploads.mangadex.org',
  changeOrigin: true,
  secure: false,
  rewrite: (path) => path.replace(new RegExp(`^/api${remotePath}`), remotePath),
  headers: proxyHeaders,
  // The browser adds a localhost Referer, which MangaDex answers with a hotlink
  // placeholder. The server-side handlers in api/ do not send one either.
  configure: (proxy) => {
    proxy.on('proxyReq', (proxyReq) => proxyReq.removeHeader('referer'));
  },
});

export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    strictPort: true,
    proxy: {
      // More specific paths must come before /api to match first
      '/api/covers':     imageProxyConfig('/covers'),
      '/api/data-saver': imageProxyConfig('/data-saver'),
      '/api/data':       imageProxyConfig('/data'),
      '/api': {
        target: 'https://api.mangadex.org',
        headers: proxyHeaders,
        changeOrigin: true,
        secure: false,
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
  },
})
