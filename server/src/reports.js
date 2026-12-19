import { Router } from 'express'
import { z } from 'zod'
import { Application, Notification } from './models.js'
import { query } from './applications.js'
import { filters } from '../../shared/schema.js'
import { events, metrics, activity } from '../../shared/logic.js'
import { send, fail } from './http.js'
export const reports = Router()
const find = (req, f) =>
  Application.find(query(req.user.id, f), '-notes -description -contact -owner').lean()
reports.get(['/analytics', '/dashboard/summary'], async (req, res) =>
  send(res, metrics(await find(req, filters.parse(req.query)))),
)
reports.get('/dashboard/activity', async (req, res) => {
  const { days, end } = z
    .object({ days: z.enum(['7', '30', '90']).default('30'), end: z.iso.date().optional() })
    .parse(req.query)
  send(res, activity(await find(req, {}), Number(days), end))
})
async function calendar(req) {
  const zone = req.get('X-Time-Zone') || 'UTC'
  try {
    new Intl.DateTimeFormat('en', { timeZone: zone })
  } catch {
    fail(400, 'Invalid time zone')
  }
  const rows = await Application.find(
    {
      owner: req.user.id,
      status: { $nin: ['Rejected', 'Withdrawn'] },
      $or: [
        { interview: { $type: 'date' } },
        ...['followUp', 'assessment', 'preparation'].map((key) => ({ [key]: { $gt: '' } })),
      ],
    },
    'company title status interview followUp assessment preparation',
  ).lean()
  return events(rows, new Date(), zone)
}
reports.get('/calendar/events', async (req, res) => send(res, await calendar(req)))
async function notices(req) {
  const list = (await calendar(req)).filter((e) => e.notify)
  const keys = await Notification.distinct('key', {
    owner: req.user.id,
    key: { $in: list.map((e) => e.id) },
  })
  const read = new Set(keys)
  return list.map((e) => ({ ...e, read: read.has(e.id) }))
}
reports.get('/notifications', async (req, res) => send(res, await notices(req)))
reports.patch(['/notifications/read-all', '/notifications/:id/read'], async (req, res) => {
  const list = (await notices(req)).filter((e) => !req.params.id || req.params.id === e.id)
  if (req.params.id && !list.length) fail(404, 'Reminder no longer available')
  const writes = list
    .filter((e) => !e.read)
    .map((e) => ({
      updateOne: {
        filter: { owner: req.user._id, key: e.id },
        update: { $setOnInsert: { application: e.application, expiresAt: req.user.expiresAt } },
        upsert: true,
      },
    }))
  if (writes.length) await Notification.bulkWrite(writes)
  send(res, null)
})
