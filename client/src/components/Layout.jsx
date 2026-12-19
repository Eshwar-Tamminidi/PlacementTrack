import { useState, useEffect } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  BriefcaseBusiness,
  Columns3,
  CalendarDays,
  ChartNoAxesCombined,
  Settings,
  LogOut,
  PanelLeft,
  Search,
  Bell,
  Plus,
  Menu,
  X,
  ChevronDown,
} from 'lucide-react'
import { motion } from 'framer-motion'
import { useApp, Brand, Theme, initials, Modal, Empty, Avatar, format, time } from './ui'
import { matches } from '../../../shared/logic'
export const pages = [
  ['Overview', LayoutDashboard],
  ['Applications', BriefcaseBusiness],
  ['Pipeline', Columns3],
  ['Calendar', CalendarDays],
  ['Analytics', ChartNoAxesCombined],
  ['Settings', Settings],
]
function Center({ close, kind }) {
  const { rows, details, notices, mark } = useApp()
  const [q, set] = useState('')
  const search = kind === 'Search'
  const items = search ? rows.filter((a) => matches(a, { q })) : notices
  return (
    <Modal title={kind} close={close}>
      {search ? (
        <input
          autoFocus
          placeholder="Search applications…"
          aria-label="Search all"
          value={q}
          onChange={(e) => set(e.target.value)}
        />
      ) : (
        <button className="link" disabled={!items.some((n) => !n.read)} onClick={() => mark()}>
          Mark all as read
        </button>
      )}
      {!items.length && <Empty>{search ? 'No matching roles' : 'You’re all caught up.'}</Empty>}
      {items.map((n) => (
        <div className="event" key={n._id || n.id}>
          <button
            onClick={() => {
              const a = search ? n : rows.find((r) => r._id === n.application)
              if (!search && !n.read) mark(n.id)
              close()
              if (a) details(a)
            }}
          >
            <Avatar name={n.company} />
            <span className="grow">
              <strong>{n.company}</strong>
              <small>{n.title}</small>
              {!search && (
                <small className={n.overdue ? 'error' : ''}>
                  {n.overdue ? 'Overdue · ' : ''}
                  {n.label} · {format(n.date)} {n.key === 'interview' && time(n.stamp)}
                </small>
              )}
            </span>
          </button>
          {!search && !n.read && (
            <button className="link" onClick={() => mark(n.id)}>
              Mark read
            </button>
          )}
        </div>
      ))}
    </Modal>
  )
}
export function Layout({ children }) {
  const { user, logout, open, notices } = useApp()
  const { pathname } = useLocation(),
    navigate = useNavigate()
  const [collapsed, fold] = useState(false),
    [drawer, show] = useState(false),
    [popup, set] = useState(''),
    [profile, drop] = useState(false)
  const count = notices.filter((n) => !n.read).length
  useEffect(() => {
    function key(e) {
      if (e.key === 'Escape') {
        show(false)
        drop(false)
      }
      if ((e.metaKey || e.ctrlKey) && e.key === 'k' && !document.querySelector('dialog[open]')) {
        e.preventDefault()
        set('Search')
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [])
  return (
    <div className={'workspace ' + (collapsed ? 'collapsed ' : '') + (drawer ? 'drawer' : '')}>
      {drawer && (
        <button aria-label="Close navigation" className="scrim" onClick={() => show(false)} />
      )}
      <aside>
        <div className="between">
          <Brand />
          <button className="icon mobile" onClick={() => show(false)} aria-label="Close menu">
            <X />
          </button>
        </div>
        <nav>
          {pages.map(([name, Icon]) => (
            <NavLink
              key={name}
              to={'/' + name.toLowerCase()}
              title={name}
              onClick={() => show(false)}
            >
              <Icon />
              <span>{name}</span>
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto">
          {user.demo && <small className="demo">Demo · sample data</small>}
          <NavLink to="/settings" onClick={() => show(false)}>
            <b className="face">{initials(user.name)}</b>
            <span className="truncate">{user.name}</span>
          </NavLink>
          <button title="Log out" onClick={logout}>
            <LogOut />
            <span>Log out</span>
          </button>
        </div>
      </aside>
      <div className="min-w-0">
        <header className="top">
          <button
            className="icon desktop"
            aria-label="Toggle sidebar"
            onClick={() => fold(!collapsed)}
          >
            <PanelLeft />
          </button>
          <button className="icon mobile" aria-label="Open menu" onClick={() => show(true)}>
            <Menu />
          </button>
          <strong className="capitalize">{pathname.slice(1)}</strong>
          <button
            className="search global"
            aria-label="Global search"
            onClick={() => set('Search')}
          >
            <Search />
            <span>Search applications</span>
            <kbd>⌘ K</kbd>
          </button>
          <Theme />
          <button
            className="icon relative"
            aria-label="Notifications"
            onClick={() => set('Notifications')}
          >
            <Bell />
            {!!count && <sup>{count}</sup>}
          </button>
          <button
            className="primary add"
            aria-label="Add application"
            onClick={() => open('Add application')}
          >
            <Plus />
            <span>Add application</span>
          </button>
          <div
            className="relative"
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget)) drop(false)
            }}
          >
            <button
              aria-label="Profile menu"
              aria-expanded={profile}
              className="flex items-center gap-1"
              onClick={() => drop(!profile)}
            >
              <b className="face">{initials(user.name)}</b>
              <ChevronDown />
            </button>
            {profile && (
              <div className="popover">
                <button
                  onClick={() => {
                    navigate('/settings')
                    drop(false)
                  }}
                >
                  Profile & settings
                </button>
                <button onClick={logout}>Log out</button>
              </div>
            )}
          </div>
        </header>
        <motion.main
          key={pathname}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18 }}
        >
          {children}
        </motion.main>
      </div>
      {popup && <Center kind={popup} close={() => set('')} />}
    </div>
  )
}
