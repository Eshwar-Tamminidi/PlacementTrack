import { active, statuses } from './schema.js'
export function day(date = new Date(), offset = 0) {
  const d = new Date(date)
  d.setDate(d.getDate() + offset)
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-')
}
export const localInput = (value) =>
  value ? day(value) + 'T' + new Date(value).toTimeString().slice(0, 5) : ''
export const matches = (a, f) =>
  ['priority', 'mode', 'type', 'source'].every((k) => !f[k] || a[k] === f[k]) &&
  (!f.status || (f.status === 'Active' ? active.includes(a.status) : a.status === f.status)) &&
  (!f.from || a.date >= f.from) &&
  (!f.to || a.date <= f.to) &&
  (!f.q ||
    [a.company, a.title, a.location].some((t) =>
      t?.toLowerCase().includes(f.q.trim().toLowerCase()),
    ))
export function group(rows, key) {
  const counts = new Map()
  for (const row of rows) {
    const name = row[key] || 'Unspecified'
    counts.set(name, (counts.get(name) || 0) + 1)
  }
  return [...counts].map(([name, value]) => ({ name, value }))
}
export const percent = (n, total) => (total ? Math.round((n * 1000) / total) / 10 : 0)
export function metrics(rows) {
  const submitted = rows.filter(
    (a) => a.status !== 'Saved' || a.history?.some((h) => h.status !== 'Saved'),
  )
  const reached = (status) =>
    submitted.filter((a) => a.status === status || a.history?.some((h) => h.status === status))
      .length
  const distribution = statuses.map((name) => ({
    name,
    value: rows.filter((a) => a.status === name).length,
  }))
  const interviews = reached('Interview'),
    offers = reached('Offer')
  return {
    total: rows.length,
    active: rows.filter((a) => active.includes(a.status)).length,
    distribution,
    submitted: submitted.length,
    interviews,
    offers,
    interviewRate: percent(interviews, submitted.length),
    offerRate: percent(offers, submitted.length),
    sources: group(submitted, 'source'),
    modes: group(submitted, 'mode'),
    types: group(submitted, 'type'),
    months: group(
      submitted.map((a) => ({ month: a.date.slice(0, 7) })),
      'month',
    ).sort((a, b) => a.name.localeCompare(b.name)),
  }
}
export function activity(rows, days, end = day()) {
  const counts = new Map()
  for (const a of rows)
    if (a.status !== 'Saved' || a.history?.some((h) => h.status !== 'Saved'))
      counts.set(a.date, (counts.get(a.date) || 0) + 1)
  return Array.from({ length: days }, (_, i) => {
    const date = day(end + 'T12:00', i - days + 1)
    return { date, count: counts.get(date) || 0 }
  })
}
export function events(rows, now = new Date(), zone) {
  const formatter = zone && new Intl.DateTimeFormat('sv-SE', { timeZone: zone })
  const dateOf = (d) => (formatter ? formatter.format(new Date(d)) : day(d))
  const today = dateOf(now),
    soon = day(today + 'T12:00', 3)
  return rows
    .filter((a) => !['Rejected', 'Withdrawn'].includes(a.status))
    .flatMap((a) =>
      Object.entries({
        interview: 'Interview',
        assessment: 'Assessment',
        followUp: 'Follow-up',
        preparation: 'Preparation',
      }).flatMap(([key, label]) => {
        if (!a[key]) return []
        const timed = key === 'interview'
        const stamp = timed ? new Date(a[key]).toISOString() : a[key]
        const date = timed ? dateOf(stamp) : stamp
        const past = timed ? new Date(stamp) < now : date < today
        const overdue = !timed && past
        return [
          {
            id: [a._id, key, stamp, overdue ? 'late' : 'due'].join('_'),
            application: a._id,
            company: a.company,
            title: a.title,
            key,
            label,
            date,
            stamp,
            past,
            overdue,
            notify: overdue || (!past && date <= (key === 'followUp' ? today : soon)),
          },
        ]
      }),
    )
    .sort((a, b) => a.stamp.localeCompare(b.stamp))
}
