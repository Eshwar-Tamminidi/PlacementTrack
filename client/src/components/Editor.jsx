import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Pencil, Trash2 } from 'lucide-react'
import {
  application,
  statuses,
  priorities,
  modes,
  types,
  sources,
  interviews,
} from '../../../shared/schema'
import { day, events, localInput } from '../../../shared/logic'
import { useApp, Field, Modal, Badge, format, time, ErrorText } from './ui'
const groups = {
  'Job details': [
    ['type', 'Employment type', types],
    ['mode', 'Work mode', modes],
    ['location', 'Location'],
    ['source', 'Source', sources],
    ['salary', 'Salary or stipend'],
    ['currency', 'Currency'],
    ['posting', 'Job posting URL', 'url'],
    ['description', 'Job description', 'textarea'],
  ],
  'Dates & interviews': [
    ['followUp', 'Follow-up', 'date'],
    ['assessment', 'Assessment deadline', 'date'],
    ['preparation', 'Interview preparation', 'date'],
    ['interview', 'Interview time', 'datetime-local'],
    ['interviewType', 'Interview type', interviews],
    ['meeting', 'Meeting URL', 'url'],
  ],
  'Recruiter & notes': [
    ['recruiter', 'Recruiter name'],
    ['contact', 'Recruiter email', 'email'],
    ['notes', 'Personal notes', 'textarea'],
  ],
}
const essentials = [
  ['company', 'Company'],
  ['title', 'Job title'],
  ['date', 'Application date', 'date'],
  ['status', 'Status', statuses],
  ['priority', 'Priority', priorities],
]
const schema = application.extend({
  interview: z.string().transform((v) => (v ? new Date(v).toISOString() : '')),
})
const norm = (s) => s?.trim().toLowerCase()
export function Editor({ record, close }) {
  const { rows, save } = useApp()
  const [error, set] = useState('')
  const defaults = {
    date: day(),
    status: 'Applied',
    priority: 'Medium',
    ...record,
    interview: localInput(record?.interview),
  }
  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: Object.fromEntries(Object.keys(schema.shape).map((k) => [k, defaults[k] ?? ''])),
  })
  const [company, title] = form.watch(['company', 'title'])
  const duplicate = rows.find(
    (a) =>
      a._id !== record?._id && norm(a.company) === norm(company) && norm(a.title) === norm(title),
  )
  const fields = (list) => (
    <div className="fields">
      {list.map(([name, label, kind]) => (
        <Field
          key={name}
          {...{ form, name, label }}
          {...(Array.isArray(kind)
            ? { options: list === essentials ? kind : ['', ...kind] }
            : { type: kind })}
        />
      ))}
    </div>
  )
  return (
    <form
      noValidate
      className="stack"
      onSubmit={form.handleSubmit(
        async (data) => {
          try {
            await save(record, data)
            close()
          } catch (e) {
            set(e.message)
          }
        },
        (errors) => {
          for (const name in errors) {
            const el = document.getElementsByName(name)[0]
            const details = el?.closest('details')
            if (details) details.open = true
          }
        },
      )}
    >
      {fields(essentials)}
      {duplicate && (
        <p className="warning">
          You already track this role at {company}. Save again only if this is a separate
          application.
        </p>
      )}
      {Object.entries(groups).map(([title, list]) => (
        <details key={title}>
          <summary>{title}</summary>
          {fields(list)}
        </details>
      ))}
      <ErrorText error={error} />
      <div className="end">
        <button className="secondary" type="button" onClick={close}>
          Cancel
        </button>
        <button className="primary" disabled={form.formState.isSubmitting}>
          {record ? 'Save changes' : 'Save application'}
        </button>
      </div>
    </form>
  )
}
function Details({ a }) {
  const { open, now } = useApp()
  const upcoming = events([a], now).filter((e) => !e.past || e.overdue)
  return (
    <div className="stack">
      <div className="between">
        <h2>{a.company}</h2>
        <Badge value={a.status} />
      </div>
      <dl className="fields">
        {[...essentials, ...Object.values(groups).flat()]
          .filter(([k]) => a[k] && k !== 'company' && k !== 'status')
          .map(([k, label, type]) => (
            <div key={k}>
              <dt>{label}</dt>
              <dd>
                {type === 'url' ? (
                  <a className="link" href={a[k]} rel="noopener noreferrer" target="_blank">
                    {a[k]}
                  </a>
                ) : k === 'interview' ? (
                  new Date(a[k]).toLocaleString()
                ) : (
                  a[k]
                )}
              </dd>
            </div>
          ))}
      </dl>
      {!!upcoming.length && (
        <>
          <h3>Upcoming & overdue</h3>
          {upcoming.map((e) => (
            <div className="between" key={e.id}>
              <strong>{e.label}</strong>
              <span className={e.overdue ? 'error' : ''}>
                {e.overdue ? 'Overdue · ' : ''}
                {format(e.date)} {e.key === 'interview' && time(e.stamp)}
              </span>
            </div>
          ))}
        </>
      )}
      <h3>Status history</h3>
      {[...a.history].reverse().map((h, i) => (
        <div className="between" key={i}>
          <Badge value={h.status} />
          <small>
            {format(h.at, { dateStyle: 'medium' })} · {time(h.at)}
          </small>
        </div>
      ))}
      <div className="end">
        <button className="danger" onClick={() => open('Delete application', a)}>
          <Trash2 />
          Delete
        </button>
        <button className="primary" onClick={() => open('Edit application', a)}>
          <Pencil />
          Edit
        </button>
      </div>
    </div>
  )
}
export function RecordDialog({ modal, close }) {
  const { remove } = useApp(),
    [error, set] = useState('')
  const { title, a } = modal
  return (
    <Modal {...{ title, close }}>
      {title === 'Application details' ? (
        <Details a={a} />
      ) : title === 'Delete application' ? (
        <div className="stack">
          <p>
            Delete {a.title} at {a.company} and its reminders? This cannot be undone.
          </p>
          <ErrorText error={error} />
          <div className="end">
            <button className="secondary" onClick={close}>
              Cancel
            </button>
            <button
              className="danger"
              onClick={async () => {
                try {
                  await remove(a)
                  close()
                } catch (e) {
                  set(e.message)
                }
              }}
            >
              Confirm delete
            </button>
          </div>
        </div>
      ) : (
        <Editor record={a} close={close} />
      )}
    </Modal>
  )
}
