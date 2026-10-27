import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const rootDir = path.dirname(fileURLToPath(import.meta.url))

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(rootDir, './src'),
    },
  },
  server: {
    port: 5173,
    // Email links are http://localhost:5173/verify-email. If this port is taken,
    // Vite must fail instead of silently moving (e.g. to 5174) while mail still points here.
    strictPort: true,
    // Allow Cloudflare quick tunnels (and similar) for phone preview
    allowedHosts: true,
    // XHR/fetch proxy only. Do not put email deep links at /api/… on this origin —
    // full-page browser navigation through the proxy can fail with ERR_EMPTY_RESPONSE.
    proxy: {
      '/api': {
        target: 'http://localhost:5080',
        changeOrigin: true,
      },
      '/health': {
        target: 'http://localhost:5080',
        changeOrigin: true,
      },
      '/hangfire': {
        target: 'http://localhost:5080',
        changeOrigin: true,
      },
      '/openapi': {
        target: 'http://localhost:5080',
        changeOrigin: true,
      },
      '/media': {
        target: 'http://localhost:5080',
        changeOrigin: true,
      },
      '/sitemap.xml': {
        target: 'http://localhost:5080',
        changeOrigin: true,
      },
      '/robots.txt': {
        target: 'http://localhost:5080',
        changeOrigin: true,
      },
    },
  },
})
