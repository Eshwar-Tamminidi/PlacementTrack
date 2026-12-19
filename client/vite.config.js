import { defineConfig } from 'vite'
import { parse } from 'dotenv'
import fs from 'node:fs'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'
import path from 'node:path'
const root = path.resolve(import.meta.dirname, '..')
const envFile = path.join(root, '.env')
const port = process.env.PORT || (fs.existsSync(envFile) && parse(fs.readFileSync(envFile)).PORT) || 4100
export default defineConfig({
  plugins: [react(), tailwind()],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          forms: ['react-hook-form', 'zod', '@hookform/resolvers/zod'],
          motion: ['framer-motion'],
        },
      },
    },
  },
  server: {
    port: 5173,
    strictPort: true,
    fs: {
      allow: [import.meta.dirname, path.join(root, 'shared'), path.join(root, 'node_modules')],
      deny: ['.env', '.env.*', '**/.git/**', '**/.data/**', '**/server/**'],
    },
    proxy: { '/api': 'http://127.0.0.1:' + port },
  },
})
