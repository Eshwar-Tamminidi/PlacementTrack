import { it, expect } from 'vitest'
import { day, events, activity, metrics, matches } from '../../shared/logic.js'
import { csv } from '../src/applications.js'
it('handles empty denominators', () =>
  expect(metrics([])).toMatchObject({ offerRate: 0, interviewRate: 0, total: 0, months: [] }))
it('includes earlier interviews and excludes unsubmitted bookmarks', () => {
  const rows = [
    { status: 'Saved', date: '2025-01-01' },
    { status: 'Offer', date: '2025-01-02', history: [{ status: 'Interview' }] },
    { status: 'Applied', date: '2025-01-03' },
  ]
  expect(metrics(rows)).toMatchObject({ active: 1, submitted: 2, offerRate: 50, interviewRate: 50 })
  expect(activity(rows, 3, '2025-01-03').map((d) => d.count)).toEqual([0, 1, 1])
  expect(matches(rows[2], { to: '2025-01-02' })).toBe(false)
})
it('preserves date-only fields while crossing local midnight', () => {
  const now = new Date('2026-01-01T23:00:00Z')
  const list = events(
    [{ assessment: '2026-01-01', followUp: '2026-01-02', interview: '2026-01-01T23:30:00Z' }],
    now,
    'Asia/Kolkata',
  )
  expect(list.find((e) => e.key === 'interview').date).toBe('2026-01-02')
  expect(list.find((e) => e.key === 'assessment').overdue).toBe(true)
  expect(list.every((e) => e.notify)).toBe(true)
  expect(day('2024-03-01T12:00', -1)).toBe('2024-02-29')
})
it('excludes past interviews and closed applications from reminders', () => {
  expect(
    events([
      { status: 'Rejected', assessment: '2020-01-01' },
      { interview: '2020-01-01T00:00:00Z' },
    ]).filter((e) => e.notify),
  ).toHaveLength(0)
})
it('neutralizes formula prefixes after whitespace', () => {
  for (const v of [' +1', '@x', '\t=1', '-1', '＝cmd'])
    expect(csv([{ title: v }])).toContain("'" + v)
})
