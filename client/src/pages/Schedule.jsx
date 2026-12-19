import { useState } from 'react'
import { ChevronLeft, ChevronRight, ExternalLink } from 'lucide-react'
import { events, day } from '../../../shared/logic'
import { useApp, Empty, format, time, Badge } from '../components/ui'
import { PagedList } from '../components/PagedList'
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
function TaskPanel({ title, items, children }) {
  return (
    <section className="panel tasks" aria-label={title}>
      <div className="between">
        <h2>
          {title} <small>({items.length})</small>
        </h2>
        {children}
      </div>
      <PagedList label={title} items={items}>
        {(visible) => <EventList list={visible} />}
      </PagedList>
    </section>
  )
}
export function Calendar() {
  const { rows, now, details } = useApp()
  const [date, set] = useState(day(now))
  const [singleDay, setSingleDay] = useState(false)
  const list = events(rows, now)
  const monthKey = date.slice(0, 7)
  const period = singleDay ? date : monthKey
  const first = new Date(monthKey + '-01T12:00')
  function selectDay(value) {
    set(value)
    setSingleDay(true)
  }
  function month(delta) {
    set(day(new Date(first.getFullYear(), first.getMonth() + delta, 1)))
    setSingleDay(false)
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
            <button className="secondary" onClick={() => selectDay(day(now))}>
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
            const onDay = list.filter((e) => e.date === d)
            return (
              <div
                key={d}
                className={
                  (d === date ? 'picked ' : '') +
                  (d.slice(0, 7) !== date.slice(0, 7) ? 'muted' : '')
                }
              >
                <button aria-label={d} aria-pressed={date === d} onClick={() => selectDay(d)}>
                  {Number(d.slice(-2))}
                </button>
                {onDay.slice(0, 2).map((e) => (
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
                {onDay.length > 2 && (
                  <button className="link" onClick={() => selectDay(d)}>
                    +{onDay.length - 2} more
                  </button>
                )}
              </div>
            )
          })}
        </div>
        <input
          className="agenda"
          type="date"
          aria-label="Choose day"
          value={date}
          onChange={(e) => e.target.value && selectDay(e.target.value)}
        />
      </section>
      <div className="two">
        <TaskPanel
          key={period}
          title={singleDay ? format(date, { dateStyle: 'long' }) : 'Month tasks'}
          items={list.filter((e) => e.date.startsWith(period))}
        >
          {singleDay && (
            <button className="link" onClick={() => setSingleDay(false)}>
              All month
            </button>
          )}
        </TaskPanel>
        <TaskPanel title="Agenda & overdue" items={list.filter((e) => !e.past || e.overdue)} />
      </div>
    </div>
  )
}
