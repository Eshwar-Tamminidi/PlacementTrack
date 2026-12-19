import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  Search,
  SlidersHorizontal,
  Ellipsis,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'
import { statuses, priorities, modes, types, sources } from '../../../shared/schema'
import { matches } from '../../../shared/logic'
import { useApp, Avatar, Badge, format, Empty } from '../components/ui'
export function Filters({ f, set }) {
  const [expanded, show] = useState(false)
  function bind(key) {
    return { value: f[key] || '', onChange: (e) => set({ ...f, [key]: e.target.value }) }
  }
  const select = (key, name, options) => (
    <select aria-label={name} {...bind(key)}>
      <option value="">{name}</option>
      {options.map((o) => (
        <option key={o}>{o}</option>
      ))}
    </select>
  )
  return (
    <div className="stack">
      <div className="toolbar">
        <label className="search grow">
          <Search />
          <input
            aria-label="Search applications"
            placeholder="Search company, role or location"
            {...bind('q')}
          />
        </label>
        {select('status', 'All statuses', ['Active', ...statuses])}
        {select('priority', 'All priorities', priorities)}
        <button className="secondary" aria-expanded={expanded} onClick={() => show(!expanded)}>
          <SlidersHorizontal />
          Filters
        </button>
        {Object.values(f).some(Boolean) && (
          <button className="link" onClick={() => set({})}>
            Clear filters
          </button>
        )}
      </div>
      {expanded && (
        <div className="toolbar">
          {select('mode', 'All work modes', modes)}
          {select('source', 'All sources', sources)}
          {select('type', 'All types', types)}
          <label>
            From <input type="date" {...bind('from')} />
          </label>
          <label>
            To <input type="date" {...bind('to')} />
          </label>
        </div>
      )}
    </div>
  )
}
export function Priority({ value }) {
  return (
    <span className={'priority ' + value}>
      <i />
      {value}
    </span>
  )
}
export function Rows({ rows }) {
  const { open, details } = useApp()
  const [menu, set] = useState(null)
  if (!rows.length) return <Empty>No applications to show.</Empty>
  return (
    <div className="records" role="table" aria-label="Application records">
      {rows.map((a) => (
        <div key={a._id} className="record" role="row">
          <div role="cell" className="min-w-0">
            <button
              className="flex items-center gap-3 text-left min-w-0 max-w-full"
              onClick={() => details(a)}
            >
              <Avatar name={a.company} />
              <span className="truncate">
                <strong>{a.company}</strong>
                <small className="block truncate">{a.title}</small>
              </span>
            </button>
          </div>
          <span role="cell">{format(a.date, { dateStyle: 'medium' })}</span>
          <div role="cell">
            <Badge value={a.status} />
          </div>
          <div role="cell">
            <Priority value={a.priority} />
          </div>
          <div
            className="relative"
            role="cell"
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget)) set(null)
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') set(null)
            }}
          >
            <button
              className="icon"
              aria-label={'Actions for ' + a.company}
              onClick={() => set(menu === a._id ? null : a._id)}
            >
              <Ellipsis />
            </button>
            {menu === a._id && (
              <div className="popover">
                {['Application details', 'Edit application', 'Delete application'].map((title) => (
                  <button
                    key={title}
                    onClick={() => {
                      set(null)
                      open(title, a)
                    }}
                  >
                    {title}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  )
}
export function Applications() {
  const { rows } = useApp()
  const [params, setParams] = useSearchParams()
  const f = Object.fromEntries(params)
  const [page, pageTo] = useState(1),
    [sort, sortBy] = useState('date'),
    [dir, direction] = useState(-1)
  const filtered = rows
    .filter((a) => matches(a, f))
    .sort(
      (a, b) =>
        dir *
        (sort === 'priority'
          ? priorities.indexOf(a.priority) - priorities.indexOf(b.priority)
          : a[sort].localeCompare(b[sort])),
    )
  const pages = Math.max(1, Math.ceil(filtered.length / 10)),
    current = Math.min(pages, page)
  return (
    <section className="panel stack">
      <Filters
        f={f}
        set={(v) => {
          setParams(v, { replace: true })
          pageTo(1)
        }}
      />
      <div className="between">
        <p>{filtered.length} applications</p>
        <div className="flex items-center">
          <select aria-label="Sort by" value={sort} onChange={(e) => sortBy(e.target.value)}>
            {['date', 'company', 'title', 'priority', 'status'].map((k) => (
              <option key={k} value={k}>
                By {k}
              </option>
            ))}
          </select>
          <button className="icon" aria-label="Reverse sort" onClick={() => direction(-dir)}>
            <ArrowUpDown />
          </button>
        </div>
      </div>
      <div className="record head">
        <span>Company / Role</span>
        <span>Applied on</span>
        <span>Status</span>
        <span>Priority</span>
      </div>
      <Rows rows={filtered.slice(current * 10 - 10, current * 10)} />
      <div className="end">
        <button
          className="icon"
          aria-label="Previous page"
          disabled={current === 1}
          onClick={() => pageTo(current - 1)}
        >
          <ChevronLeft />
        </button>
        {current} / {pages}
        <button
          className="icon"
          aria-label="Next page"
          disabled={current === pages}
          onClick={() => pageTo(current + 1)}
        >
          <ChevronRight />
        </button>
      </div>
    </section>
  )
}
