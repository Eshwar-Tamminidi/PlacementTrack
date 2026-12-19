import { useState } from 'react'
import { ChevronLeft, ChevronRight, ExternalLink } from 'lucide-react'
import { events, day } from '../../../shared/logic'
import { useApp, Empty, format, time, Badge } from '../components/ui'
export function EventList({ list }) {
  const { rows, details, now } = useApp()
  return list.length ? (
    list.map((e) => {
      const a = rows.find((r) => r._id === e.application)
      if (!a) return null
      const timed = e.key === 'interview'
      const minutes = Math.ceil((new Date(e.stamp) - now) / 60000)
      return (
        <div className="event" key={e.id}>
          <button onClick={() => details(a)}>
            <span>
              <strong>{a.company}</strong>
              <small>{a.title}</small>
              <small>
                {e.label} {timed && a.interviewType}
              </small>
            </span>
            <span className="text-right">
              {format(e.date)} {timed && time(e.stamp)}
              {e.overdue && <small className="error">Overdue</small>}
              {timed && !e.past && (
                <small>
                  in{' '}
                  {minutes < 60
                    ? minutes + 'm'
                    : Math.floor(minutes / 60) + 'h ' + (minutes % 60) + 'm'}
                </small>
              )}
            </span>
          </button>
          {timed && a.meeting && (
            <a
              className="icon"
              target="_blank"
              rel="noreferrer"
              aria-label="Meeting link"
              href={a.meeting}
            >
              <ExternalLink />
            </a>
          )}
        </div>
      )
    })
  ) : (
    <Empty>No events scheduled.</Empty>
  )
}
export function Calendar() {
  const { rows, now, details } = useApp()
  const [date, set] = useState(day(now))
  const list = events(rows, now)
  const first = new Date(date.slice(0, 7) + '-01T12:00')
  function month(delta) {
    set(day(new Date(first.getFullYear(), first.getMonth() + delta, 1)))
  }
  return (
    <div className="stack">
      <section className="panel stack">
        <div className="between">
          <h2>{format(date, { month: 'long', year: 'numeric' })}</h2>
          <div className="end">
            <button className="icon" aria-label="Previous month" onClick={() => month(-1)}>
              <ChevronLeft />
            </button>
            <button className="secondary" onClick={() => set(day(now))}>
              Today
            </button>
            <button className="icon" aria-label="Next month" onClick={() => month(1)}>
              <ChevronRight />
            </button>
          </div>
        </div>
        <div className="calendar">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
            <small key={d}>{d}</small>
          ))}
          {Array.from({ length: 42 }, (_, i) => {
            const d = day(first, i - first.getDay())
            return (
              <div
                key={d}
                className={
                  (d === date ? 'picked ' : '') +
                  (d.slice(0, 7) !== date.slice(0, 7) ? 'muted' : '')
                }
              >
                <button aria-label={d} aria-pressed={date === d} onClick={() => set(d)}>
                  {Number(d.slice(-2))}
                </button>
                {list
                  .filter((e) => e.date === d)
                  .map((e) => (
                    <button
                      key={e.id}
                      title={e.label + ' · ' + e.company + (e.overdue ? ' · Overdue' : '')}
                      onClick={() => details(rows.find((a) => a._id === e.application))}
                    >
                      <Badge value={e.label} />
                      <span className={e.overdue ? 'error' : ''}>
                        {e.overdue ? 'Overdue · ' : ''}
                        {e.company}
                      </span>
                    </button>
                  ))}
              </div>
            )
          })}
        </div>
        <input
          className="agenda"
          type="date"
          aria-label="Choose day"
          value={date}
          onChange={(e) => e.target.value && set(e.target.value)}
        />
      </section>
      <div className="two">
        <section className="panel">
          <h2>{format(date, { dateStyle: 'long' })}</h2>
          <EventList list={list.filter((e) => e.date === date)} />
        </section>
        <section className="panel">
          <h2>Agenda & overdue</h2>
          <EventList list={list.filter((e) => !e.past || e.overdue)} />
        </section>
      </div>
    </div>
  )
}
