import { beforeAll, afterAll, describe, it, expect } from 'vitest'
import request from 'supertest'
import mongoose from 'mongoose'
import { randomUUID } from 'node:crypto'
import { day } from '../../shared/logic.js'
let app
beforeAll(async () => {
  process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/pt_test_' + randomUUID()
  process.env.JWT_SECRET = randomUUID()
  process.env.NODE_ENV = 'test'
  app = (await import('../src/app.js')).app
  await (await import('../src/config.js')).connect()
})
afterAll(async () => {
  if (/^pt_test_[a-f0-9-]{36}$/.test(mongoose.connection.name))
    await mongoose.connection.dropDatabase()
  await mongoose.disconnect()
})
const account = (email = randomUUID() + '@example.org', password = randomUUID()) => ({
  name: 'Test Person',
  email,
  password,
  confirm: password,
})
const record = {
  company: 'Acme',
  title: 'Engineer',
  status: 'Applied',
  priority: 'High',
  date: day(),
  followUp: day(),
}
const agent = () => request.agent(app).set('X-PlacementTrack', '1')
async function signup(data = account()) {
  const user = agent()
  const response = await user.post('/api/auth/register').send(data).expect(201)
  expect(response.headers['set-cookie'][0]).toMatch(/HttpOnly.*SameSite=Lax/)
  expect(response.body.data.hash).toBeUndefined()
  return user
}
const path = '/api/applications'
async function add(user, data = record) {
  const res = await user.post(path).send(data).expect(201)
  return path + '/' + res.body.data._id
}
describe('sessions', () => {
  it('rejects anonymous reads, missing CSRF headers and foreign origins', async () => {
    await request(app).get(path).expect(401)
    await request(app).post('/api/auth/demo').expect(403)
    await agent().post('/api/auth/demo').set('Origin', 'https://other.example').expect(403)
  })
  it('registers, rejects duplicates, logs out and authenticates again', async () => {
    const data = account(),
      user = await signup(data)
    await user.get('/api/auth/me').expect(200)
    await user
      .post('/api/auth/register')
      .send({ ...data, email: data.email.toUpperCase() })
      .expect(409)
    await user.post('/api/auth/logout').expect(200)
    await user.get('/api/auth/me').expect(401)
    await user.post('/api/auth/login').send({ email: data.email, password: 'wrong' }).expect(401)
    await user
      .post('/api/auth/login')
      .send({ email: data.email, password: data.password })
      .expect(200)
    expect((await user.get(path)).body.data.total).toBe(0)
  })
  it('updates profile and invalidates older sessions on password change', async () => {
    const data = account(),
      first = await signup(data),
      second = agent()
    await second
      .post('/api/auth/login')
      .send({ email: data.email, password: data.password })
      .expect(200)
    await first.patch('/api/users/profile').send({ name: 'Updated' }).expect(200)
    const next = randomUUID()
    await first
      .patch('/api/users/password')
      .send({ current: data.password, password: next, confirm: next })
      .expect(200)
    await second.get(path).expect(401)
    expect((await first.get('/api/auth/me')).body.data.name).toBe('Updated')
  })
  it('isolates demos', async () => {
    const a = agent(),
      b = agent()
    for (const user of [a, b]) await user.post('/api/auth/demo').expect(201)
    const { items, total } = (await a.get(path)).body.data
    expect(total).toBe(25)
    await b.get(path + '/' + items[0]._id).expect(404)
  })
})
describe('applications', () => {
  it('validates ids, enums, dates, ownership fields and links', async () => {
    const user = await signup()
    await user.get(path + '/bad').expect(400)
    for (const patch of [
      { status: 'Bad' },
      { company: '' },
      { date: '2025-02-29' },
      { owner: 'another' },
      { meeting: 'javascript:alert(1)' },
      { title: { $ne: null } },
    ])
      await user
        .post(path)
        .send({ ...record, ...patch })
        .expect(400)
    await user.get(path + '?from=2025-03-01&to=2025-01-01').expect(400)
  })
  it('updates only owned records and keeps a single history entry per transition', async () => {
    const a = await signup(),
      b = await signup(),
      url = await add(a)
    for (const method of ['get', 'patch', 'delete']) await b[method](url).expect(404)
    await b
      .patch(url + '/status')
      .send({ status: 'Offer' })
      .expect(404)
    await a.patch(url).send({ title: 'New role', status: 'Interview' }).expect(200)
    for (let i = 0; i < 2; i++)
      await a
        .patch(url + '/status')
        .send({ status: 'Offer' })
        .expect(200)
    const { body } = await a.get(url).expect(200)
    expect(body.data.title).toBe('New role')
    expect(body.data.history.map((h) => h.status)).toEqual(['Applied', 'Interview', 'Offer'])
    expect((await a.get('/api/analytics')).body.data.interviewRate).toBe(100)
    await a.delete(url).expect(200)
    await a.get(url).expect(404)
  })
  it('paginates and filters including literal punctuation and date endpoints', async () => {
    const user = await signup()
    await add(user)
    await add(user, { ...record, date: '2020-01-01', company: 'A[1]' })
    expect((await user.get(path + '?limit=1&page=2')).body.data).toMatchObject({
      total: 2,
      page: 2,
      pages: 2,
    })
    expect(
      (await user.get(path).query({ q: '[1]', from: '2020-01-01', to: '2020-01-01' })).body.data
        .total,
    ).toBe(1)
    expect((await user.get('/api/dashboard/summary')).body.data.total).toBe(2)
    expect((await user.get('/api/dashboard/activity?days=7')).body.data.at(-1).count).toBe(1)
  })
  it('persists notification read state and removes obsolete reminders', async () => {
    const user = await signup(),
      url = await add(user)
    const notices = async () =>
      (
        await user
          .get('/api/notifications')
          .set('X-Time-Zone', Intl.DateTimeFormat().resolvedOptions().timeZone)
      ).body.data
    const [note] = await notices()
    expect(note.read).toBe(false)
    await user
      .patch('/api/notifications/' + note.id + '/read')
      .set('X-Time-Zone', Intl.DateTimeFormat().resolvedOptions().timeZone)
      .expect(200)
    expect(await notices()).toEqual([{ ...note, read: true }])
    await user.patch(url).send({ followUp: '' }).expect(200)
    expect(await notices()).toEqual([])
  })
  it('exports only owned data with safe spreadsheet cells', async () => {
    const user = await signup()
    await add(user, { ...record, company: '=SUM(1,2)', notes: 'a "quote"\nnext' })
    const result = await user.get(path + '/export').expect(200)
    expect(result.text).toContain("'=SUM(1,2)")
    expect(result.text).toContain('a ""quote""\nnext')
  })
})
