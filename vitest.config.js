import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
export default defineConfig({
  plugins: [react()],
  test: { include: ['{client,server}/**/*.test.{js,jsx}'], testTimeout: 15000 },
})
