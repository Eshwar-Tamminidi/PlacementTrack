import { Router } from 'express'
import { rateLimit } from 'express-rate-limit'
import jwt from 'jsonwebtoken'
import bcrypt from 'bcrypt'
import { randomUUID } from 'node:crypto'
import { User, Application } from './models.js'
import { production, JWT_SECRET } from './config.js'
import { send, fail } from './http.js'
import { login, register, profile, changePassword } from '../../shared/schema.js'
import { sample } from '../../shared/sample.js'
const cookie = { httpOnly: true, sameSite: 'lax', secure: production, path: '/' }
function view({ name, email, demo, _id }) {
  return { name, email: demo ? 'Demo workspace' : email, demo, _id }
}
function session(res, user, status = 200) {
  const seconds = user.demo ? Math.max(1, Math.floor((user.expiresAt - Date.now()) / 1000)) : 604800
  const token = jwt.sign({ sub: String(user._id), v: user.version }, JWT_SECRET, {
    expiresIn: seconds,
    algorithm: 'HS256',
  })
  res.cookie('pt', token, { ...cookie, maxAge: seconds * 1000 })
  send(res, view(user), status)
}
export async function authenticate(req, res, next) {
  let claims
  try {
    claims = jwt.verify(req.cookies.pt, JWT_SECRET, { algorithms: ['HS256'] })
  } catch {
    fail(401, 'Please sign in again')
  }
  req.user = await User.findOne({ _id: claims.sub, version: claims.v })
  if (!req.user || req.user.expiresAt <= new Date()) fail(401, 'Session expired')
  next()
}
export async function createDemo() {
  const expiresAt = new Date(Date.now() + 86400000)
  const user = await User.create({
    name: 'Alex Morgan',
    email: randomUUID() + '@demo.invalid',
    demo: true,
    expiresAt,
  })
  await Application.insertMany(sample().map((row) => ({ ...row, owner: user.id, expiresAt })))
  return user
}
const limit = rateLimit({
  windowMs: 900000,
  limit: 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many attempts. Try again in 15 minutes.' },
})
export const auth = Router()
auth.post('/auth/register', limit, async (req, res) => {
  const { name, email, password } = register.parse(req.body)
  session(res, await User.create({ name, email, hash: await bcrypt.hash(password, 12) }), 201)
})
auth.post('/auth/login', limit, async (req, res) => {
  const { email, password } = login.parse(req.body)
  const user = await User.findOne({ email, demo: { $ne: true } }).select('+hash')
  if (!user || Buffer.byteLength(password) > 72 || !(await bcrypt.compare(password, user.hash)))
    fail(401, 'Incorrect email or password')
  session(res, user)
})
auth.post('/auth/demo', limit, async (req, res) => session(res, await createDemo(), 201))
auth.post('/auth/logout', (req, res) => {
  res.clearCookie('pt', cookie)
  send(res, null)
})
auth.get('/auth/session', async (req, res) => {
  try {
    await authenticate(req, res, () => send(res, view(req.user)))
  } catch (e) {
    if (e.status !== 401) throw e
    send(res, null)
  }
})
auth.use(authenticate)
auth.get('/auth/me', (req, res) => send(res, view(req.user)))
auth.patch('/users/profile', async (req, res) => {
  req.user.name = profile.parse(req.body).name
  send(res, view(await req.user.save()))
})
auth.patch('/users/password', limit, async (req, res) => {
  if (req.user.demo) fail(403, 'Unavailable in demo mode')
  const { current, password } = changePassword.parse(req.body)
  const user = await User.findById(req.user.id).select('+hash')
  if (Buffer.byteLength(current) > 72 || !(await bcrypt.compare(current, user.hash)))
    fail(400, 'Check your current password')
  user.hash = await bcrypt.hash(password, 12)
  user.version++
  session(res, await user.save())
})
