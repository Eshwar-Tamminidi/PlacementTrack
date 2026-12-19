import express from 'express'
import helmet from 'helmet'
import cors from 'cors'
import cookieParser from 'cookie-parser'
import mongoose from 'mongoose'
import path from 'node:path'
import { APP_ORIGIN, production } from './config.js'
import { auth } from './auth.js'
import { apps } from './applications.js'
import { reports } from './reports.js'
import { errors, send, fail } from './http.js'
export const app = express()
if (production) app.set('trust proxy', 1)
app.use(
  helmet(),
  cors({ origin: APP_ORIGIN, credentials: true }),
  cookieParser(),
  express.json({ limit: '40kb' }),
)
app.use('/api', (req, res, next) => {
  res.set('Cache-Control', 'no-store')
  if (
    !['GET', 'HEAD'].includes(req.method) &&
    (req.get('X-PlacementTrack') !== '1' || (req.get('Origin') && req.get('Origin') !== APP_ORIGIN))
  )
    fail(403, 'Request origin rejected')
  next()
})
app.get('/api/health', (req, res) =>
  send(
    res,
    { connected: mongoose.connection.readyState === 1 },
    mongoose.connection.readyState === 1 ? 200 : 503,
  ),
)
app.use('/api', auth)
app.use('/api/applications', apps)
app.use('/api', reports)
app.use('/api', () => fail(404, 'Unknown endpoint'))
if (production) {
  const dist = path.resolve(import.meta.dirname, '../../client/dist')
  app.use(express.static(dist))
  app.get('/{*path}', (req, res) => res.sendFile(path.join(dist, 'index.html')))
}
app.use(errors)
