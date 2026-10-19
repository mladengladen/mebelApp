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
    // Allow Cloudflare quick tunnels (and similar) for phone preview
    allowedHosts: true,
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
    },
  },
})
