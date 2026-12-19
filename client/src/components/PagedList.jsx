import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'

export function PagedList({ label, items, pageSize = 10, showSingle = false, children }) {
  const [page, setPage] = useState(1)
  const pages = Math.max(1, Math.ceil(items.length / pageSize))
  // Moving or deleting the last item on a page can shrink the list.
  const current = Math.min(page, pages)
  const start = (current - 1) * pageSize
  const end = Math.min(items.length, start + pageSize)

  return (
    <>
      {children(items.slice(start, end))}
      {(showSingle || pages > 1) && (
        <nav className="end pager" aria-label={label + ' pagination'}>
          <button
            type="button"
            className="icon"
            aria-label="Previous page"
            disabled={current === 1}
            onClick={() => setPage(current - 1)}
          >
            <ChevronLeft />
          </button>
          <span aria-live="polite">
            {current} / {pages}
          </span>
          <button
            type="button"
            className="icon"
            aria-label="Next page"
            disabled={current === pages}
            onClick={() => setPage(current + 1)}
          >
            <ChevronRight />
          </button>
        </nav>
      )}
    </>
  )
}
