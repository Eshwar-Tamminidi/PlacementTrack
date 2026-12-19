import { useState, useEffect, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { animate, motion, useReducedMotion } from 'framer-motion'
import {
  BriefcaseBusiness,
  Activity,
  ClipboardList,
  Video,
  Trophy,
  CircleX,
  ArrowRight,
  Download,
  Lightbulb,
  Plus,
} from 'lucide-react'
import { lazy, Suspense } from 'react'
import { useApp, colors, Empty } from '../components/ui'
import { metrics, day, events, matches } from '../../../shared/logic'
import { Rows } from './Applications'
import { EventList } from './Schedule'
const stats = [
  ['Total applications', '', BriefcaseBusiness, 1],
  ['Active', 'Active', Activity, 3],
  ['Assessments', 'Assessment', ClipboardList, 2],
  ['Interviews', 'Interview', Video, 6],
  ['Offers', 'Offer', Trophy, 4],
  ['Rejections', 'Rejected', CircleX, 5],
]
function Counter({ value }) {
  const ref = useRef(),
    reduced = useReducedMotion()
  useEffect(() => {
    if (reduced) return
    const animation = animate(0, value, {
      duration: 0.36,
      onUpdate: (n) => {
        if (ref.current) ref.current.textContent = Math.round(n)
      },
    })
    return () => animation.stop()
  }, [value, reduced])
  return <b ref={ref}>{value}</b>
}
export function Stats({ rows, go }) {
  const week = (n) => {
    const from = day(new Date(), -6 - 7 * n),
      to = day(new Date(), -7 * n)
    return rows.filter((a) => a.date >= from && a.date <= to)
  }
  const current = week(0),
    previous = week(1)
  return (
    <div className="stats">
      {stats.map(([label, status, Icon, color], i) => {
        const count = (list) => list.filter((a) => matches(a, { status })).length
        const delta = count(current) - count(previous)
        return (
          <motion.button
            key={label}
            className="panel stat"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.03, duration: 0.22 }}
            onClick={() => go(status)}
          >
            <span>
              <i style={{ '--tone': colors[color] }}>
                <Icon />
              </i>
              {label}
            </span>
            <span>
              <Counter value={count(rows)} />
              {previous.length > 0 && (
                <small title="Record count in the last 7 days vs. previous 7 days, by current status">
                  {delta > 0 ? '+' : ''}
                  {delta} vs prior 7d
                </small>
              )}
            </span>
          </motion.button>
        )
      })}
    </div>
  )
}
const Plot = lazy(() => import('../components/Plot'))
export function Charts(props) {
  return (
    <Suspense fallback={<div className="skeleton" />}>
      <Plot {...props} />
    </Suspense>
  )
}
export function Dashboard() {
  const { rows, user, now, open } = useApp(),
    navigate = useNavigate()
  const list = events(rows, now),
    upcoming = list.filter((e) => e.key === 'interview' && !e.past),
    deadlines = list.filter((e) => e.key !== 'interview')
  const m = metrics(rows)
  const hour = now.getHours()
  return (
    <div className="stack">
      <div className="between">
        <div>
          <h1>
            Good {hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening'},{' '}
            {user.name.split(' ')[0]}
          </h1>
          <p>Here’s your job search at a glance.</p>
        </div>
        <button className="primary quick" onClick={() => open('Add application')}>
          <Plus />
          Add application
        </button>
      </div>
      <Stats rows={rows} go={(s) => navigate('/applications' + (s ? '?status=' + s : ''))} />
      <Charts rows={rows} />
      <div className="two">
        {[
          ['Upcoming interviews', upcoming],
          ['Deadlines', deadlines],
        ].map(([title, items]) => (
          <section key={title} className="panel">
            <div className="between">
              <h2>{title}</h2>
              <Link className="link" to="/calendar">
                Calendar <ArrowRight />
              </Link>
            </div>
            <EventList list={items.slice(0, 4)} />
          </section>
        ))}
      </div>
      <section className="panel">
        <div className="between">
          <h2>Recent applications</h2>
          <Link className="link" to="/applications">
            View all <ArrowRight />
          </Link>
        </div>
        <Rows rows={rows.slice(0, 5)} />
      </section>
      <section className="panel stack">
        <h2 className="flex gap-2">
          <Lightbulb />
          Smart insights
        </h2>
        <p>
          {deadlines.filter((e) => e.overdue).length} overdue deadlines ·{' '}
          {deadlines.filter((e) => e.key === 'followUp' && e.date === day(now)).length} follow-ups
          today · {m.interviewRate}% of submitted applications reached interview.
        </p>
        <p>
          {
            rows.filter((a) => a.status === 'Applied' && !a.followUp && a.date <= day(now, -7))
              .length
          }{' '}
          applications are at least a week old and still applied without a follow-up scheduled.
        </p>
      </section>
    </div>
  )
}
function Bars({ title, data }) {
  const high = Math.max(...data.map((d) => d.value), 1)
  return (
    <section className="panel stack">
      <h2>{title}</h2>
      {!data.length && <Empty>No submitted applications</Empty>}
      {data.map((d) => (
        <div key={d.name}>
          <div className="between mb-2">
            {d.name}
            <strong>{d.value}</strong>
          </div>
          <div className="track">
            <div style={{ width: (100 * d.value) / high + '%' }} />
          </div>
        </div>
      ))}
    </section>
  )
}
export function Analytics() {
  const { rows } = useApp()
  const [from, start] = useState(''),
    [to, end] = useState('')
  const records = rows.filter((a) => matches(a, { from, to })),
    m = metrics(records)
  return (
    <div className="stack">
      <section className="panel toolbar">
        <label>
          From <input type="date" value={from} max={to} onChange={(e) => start(e.target.value)} />
        </label>
        <label>
          To <input type="date" value={to} min={from} onChange={(e) => end(e.target.value)} />
        </label>
        <button
          className="link"
          onClick={() => {
            start('')
            end('')
          }}
        >
          All time
        </button>
        <a
          className="secondary ml-auto"
          href={'/api/applications/export?' + new URLSearchParams({ from, to })}
          download
        >
          <Download />
          Export CSV
        </a>
      </section>
      {from && to && from > to ? (
        <p className="error">Start date must precede end date</p>
      ) : (
        <>
          <div className="two">
            {['Interview', 'Offer'].map((k, i) => (
              <section key={k} className="panel">
                <h2>{k} conversion</h2>
                <b className="text-3xl">{i ? m.offerRate : m.interviewRate}%</b>
                <p>
                  {i ? m.offers : m.interviews} of {m.submitted} submitted applications reached this
                  stage
                </p>
              </section>
            ))}
          </div>
          <Charts rows={records} end={to || day()} />
          <div className="two">
            <Bars
              title="Application funnel"
              data={[
                { name: 'Submitted', value: m.submitted },
                { name: 'Interviewed', value: m.interviews },
                { name: 'Offered', value: m.offers },
              ]}
            />
            <Bars title="Application sources" data={m.sources} />
            <Bars title="Work mode" data={m.modes} />
            <Bars title="Employment type" data={m.types} />
            <Bars title="Monthly submissions" data={m.months} />
          </div>
        </>
      )}
    </div>
  )
}
