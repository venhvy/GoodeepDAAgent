import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  server: {
    port: 5173,
    host: '0.0.0.0',
    cors: true,
    strictPort: false,
    hmr: {
      host: 'data.aipyq.com',
      port: 5173
    },
    proxy: {
      '/api': {
        target: 'http://localhost:8001',
        changeOrigin: true,
        secure: false
      }
    },
    allowedHosts: [
      'aisql.goodeep.com',
      'aisql.iooceo.com',
      'data.aipyq.com',
      'localhost'
    ]
  },
  build: {
    outDir: 'dist'
  },
  preview: {
    port: 5173,
    host: '0.0.0.0'
  }
})