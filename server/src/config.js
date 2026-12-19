import dotenv from 'dotenv'
import mongoose from 'mongoose'
dotenv.config({ quiet: true })
export const { JWT_SECRET, MONGODB_URI, PORT = 4100, NODE_ENV } = process.env
export const APP_ORIGIN = (
  process.env.APP_ORIGIN ||
  process.env.RENDER_EXTERNAL_URL ||
  'http://localhost:5173'
).replace(/\/$/, '')
export const production = NODE_ENV === 'production'
if (!MONGODB_URI || !JWT_SECRET || JWT_SECRET.length < 32)
  throw Error('Configure MONGODB_URI and a random JWT_SECRET (32+ characters)')
if (production && !APP_ORIGIN.startsWith('https://'))
  throw Error('Production requires an HTTPS APP_ORIGIN')
export async function connect() {
  await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 5000 })
  await Promise.all(Object.values(mongoose.models).map((m) => m.init()))
}
