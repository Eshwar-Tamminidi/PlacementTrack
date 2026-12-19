import { Router } from 'express'
import { Application, Notification } from './models.js'
import { id, fail, send } from './http.js'
import { active, application, filters, statusSchema } from '../../shared/schema.js'
export const apps = Router()
export function query(owner, f) {
  const match = { owner }
  for (const key of ['priority', 'status', 'source', 'mode', 'type'])
    if (f[key]) match[key] = f[key]
  if (f.status === 'Active') match.status = { $in: active }
  if (f.from || f.to)
    match.date = { ...(f.from ? { $gte: f.from } : {}), ...(f.to ? { $lte: f.to } : {}) }
  if (f.q) {
    const literal = new RegExp(f.q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')
    match.$or = ['company', 'title', 'location'].map((k) => ({ [k]: literal }))
  }
  return match
}
const fields = Object.keys(application.shape)
function cell(v) {
  let str = v instanceof Date ? v.toISOString() : String(v ?? '')
  if (/^(?:\s*[=+@\-＝＋－＠]|[\t\r\n])/.test(str)) str = "'" + str
  return '"' + str.replaceAll('"', '""') + '"'
}
export const csv = (rows) =>
  [fields, ...rows.map((a) => fields.map((k) => a[k]))]
    .map((row) => row.map(cell).join(','))
    .join('\r\n')
apps.get('/export', async (req, res) => {
  const rows = await Application.find(query(req.user.id, filters.parse(req.query))).lean()
  res.attachment('applications.csv').type('text/csv').send(csv(rows))
})
apps.get('/', async (req, res) => {
  const f = filters.parse(req.query),
    match = query(req.user.id, f),
    dir = f.order === 'asc' ? 1 : -1
  const [items, total] = await Promise.all([
    Application.find(match, '-owner -expiresAt')
      .sort({ [f.sort]: dir, _id: dir })
      .skip((f.page - 1) * f.limit)
      .limit(f.limit)
      .lean(),
    Application.countDocuments(match),
  ])
  send(res, { items, total, page: f.page, pages: Math.ceil(total / f.limit), limit: f.limit })
})
const clean = (doc) => {
  const obj = doc.toObject()
  delete obj.owner
  delete obj.expiresAt
  return obj
}
apps.post('/', async (req, res) => {
  const data = application.parse(req.body)
  const doc = await Application.create({
    ...data,
    owner: req.user.id,
    expiresAt: req.user.expiresAt,
    history: [{ status: data.status }],
  })
  send(res, clean(doc), 201)
})
apps.param('id', async (req, res, next, value) => {
  req.record = await Application.findOne({ _id: id(value), owner: req.user.id })
  if (!req.record) fail(404, 'Application not found')
  next()
})
apps.get('/:id', (req, res) => send(res, clean(req.record)))
function update(schema) {
  return async (req, res) => {
    const patch = schema.parse(req.body)
    if (patch.status && patch.status !== req.record.status)
      req.record.history.push({ status: patch.status })
    req.record.set(patch)
    send(res, clean(await req.record.save()))
  }
}
apps.patch(
  '/:id',
  update(application.partial().refine((o) => Object.keys(o).length > 0, 'No fields provided')),
)
apps.patch('/:id/status', update(statusSchema))
apps.delete('/:id', async (req, res) => {
  await req.record.deleteOne()
  await Notification.deleteMany({ owner: req.user.id, application: req.record.id })
  send(res, null)
})
