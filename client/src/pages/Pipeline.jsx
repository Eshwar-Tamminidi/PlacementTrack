import { useState } from 'react'
import {
  DndContext,
  useDraggable,
  useDroppable,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import { motion } from 'framer-motion'
import { GripVertical } from 'lucide-react'
import { statuses } from '../../../shared/schema'
import { events, matches } from '../../../shared/logic'
import { Avatar, Badge, useApp, format } from '../components/ui'
import { PagedList } from '../components/PagedList'
import { Filters, Priority } from './Applications'
function Card({ a }) {
  const { details, move, pending } = useApp()
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: a._id,
    disabled: pending,
  })
  const next = events([a]).find((e) => !e.past || e.overdue)
  return (
    <motion.article
      layout
      className="panel job"
      ref={setNodeRef}
      style={{ opacity: isDragging ? 0.4 : 1 }}
    >
      <div className="between">
        <Avatar name={a.company} />
        <Priority value={a.priority} />
        <span {...attributes} {...listeners} role="presentation" tabIndex={-1} className="handle">
          <GripVertical />
        </span>
      </div>
      <button className="text-left" onClick={() => details(a)}>
        <strong>{a.company}</strong>
        <p>{a.title}</p>
      </button>
      <small>
        {a.status === 'Saved' ? 'Saved' : 'Applied'} {format(a.date)}
      </small>
      {next && (
        <small className={next.overdue ? 'error' : ''}>
          {next.label} · {format(next.date)}
        </small>
      )}
      <select
        disabled={pending}
        aria-label={'Move ' + a.company}
        value={a.status}
        onChange={(e) => move(a, e.target.value)}
      >
        {statuses.map((s) => (
          <option key={s}>{s}</option>
        ))}
      </select>
    </motion.article>
  )
}
function Column({ status, items }) {
  const { setNodeRef, isOver } = useDroppable({ id: status })
  return (
    <section aria-label={status} ref={setNodeRef} className={'column ' + (isOver ? 'over' : '')}>
      <div className="between">
        <Badge value={status} />
        {items.length}
      </div>
      <PagedList label={status} items={items} pageSize={5}>
        {(visible) => visible.map((a) => <Card a={a} key={a._id} />)}
      </PagedList>
    </section>
  )
}
export function Pipeline() {
  const { rows, move } = useApp()
  const [f, set] = useState({}),
    [drag, setDrag] = useState(null)
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }))
  const filterKey = JSON.stringify(f)
  return (
    <div className="stack">
      <Filters {...{ f, set }} />
      <DndContext
        sensors={sensors}
        onDragStart={({ active }) => setDrag(rows.find((a) => a._id === active.id))}
        onDragCancel={() => setDrag(null)}
        onDragEnd={({ over }) => {
          if (over && drag && over.id !== drag.status) move(drag, over.id)
          setDrag(null)
        }}
      >
        <div className="board">
          {statuses.map((status) => (
            <Column
              key={status + filterKey}
              status={status}
              items={rows.filter((a) => a.status === status && matches(a, f))}
            />
          ))}
        </div>
        <DragOverlay>
          {drag && (
            <div className="panel shadow-xl">
              <strong>{drag.company}</strong>
              <p>{drag.title}</p>
            </div>
          )}
        </DragOverlay>
      </DndContext>
    </div>
  )
}
