import { defineConfig } from '@playwright/test'
import { randomUUID } from 'node:crypto'
const env = {
  PORT: '4199',
  APP_ORIGIN: 'http://localhost:5199',
  MONGODB_URI: 'mongodb://127.0.0.1:27017/pt_test_' + randomUUID(),
  NODE_ENV: 'test',
  JWT_SECRET: randomUUID(),
}
export default defineConfig({
  testDir: 'e2e',
  workers: 1,
  timeout: 60000,
  use: {
    baseURL: env.APP_ORIGIN,
    channel: process.env.PW_CHANNEL || 'chrome',
    reducedMotion: 'reduce',
  },
  webServer: [
    {
      command: 'node server/tests/instance.js',
      url: 'http://127.0.0.1:4199/api/health',
      env,
      gracefulShutdown: { signal: 'SIGTERM', timeout: 4000 },
    },
    { command: 'npx vite client --port 5199', url: env.APP_ORIGIN, env },
  ],
})
