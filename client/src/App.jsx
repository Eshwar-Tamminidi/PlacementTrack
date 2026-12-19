import { useState, useEffect, useLayoutEffect, useRef, lazy, Suspense } from 'react'
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { api, loadRecords } from './api'
import { AppContext, Skeleton, ErrorText } from './components/ui'
import { RecordDialog } from './components/Editor'
import { Layout } from './components/Layout'
import { Settings, Auth } from './pages/Account'
import { Applications } from './pages/Applications'
import { Dashboard, Analytics } from './pages/Reports'
import { Calendar } from './pages/Schedule'
import Landing from './pages/Landing'
const Pipeline = lazy(() => import('./pages/Pipeline').then((m) => ({ default: m.Pipeline })))
function sorted(rows) {
  return [...rows].sort((a, b) => b.date.localeCompare(a.date) || b._id.localeCompare(a._id))
}
export default function App() {
  const [user, updateUser] = useState(),
    [rows, setRows] = useState([]),
    [notices, notify] = useState([]),
    [modal, setModal] = useState(),
    [pending, busy] = useState(false),
    [message, say] = useState(''),
    [error, setError] = useState(''),
    [now, tick] = useState(new Date())
  const [dark, theme] = useState(() => localStorage.theme === 'dark')
  const timer = useRef(),
    generation = useRef(0),
    noticeRequest = useRef(0)
  const navigate = useNavigate()
  function toast(text) {
    say(text)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => say(''), 3500)
  }
  useLayoutEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
    localStorage.theme = dark ? 'dark' : 'light'
  }, [dark])
  function clear() {
    busy(false)
    generation.current++
    noticeRequest.current++
    setRows([])
    notify([])
    setModal(null)
    updateUser(null)
    setError('')
  }
  useEffect(() => {
    function expired() {
      clear()
      toast('Session expired. Please log in again.')
      navigate('/login')
    }
    window.addEventListener('expired', expired)
    api('/auth/session')
      .then(updateUser)
      .catch((e) => {
        setError(e.message)
        updateUser(null)
      })
    return () => window.removeEventListener('expired', expired)
  }, [])
  async function refresh() {
    const token = ++noticeRequest.current
    try {
      const list = await api('/notifications')
      if (token === noticeRequest.current) notify(list)
    } catch (e) {
      toast(e.message)
    }
  }
  const uid = user?._id
  useEffect(() => {
    if (!uid) return
    const version = ++generation.current
    busy(true)
    loadRecords()
      .then((data) => {
        if (version === generation.current) setRows(data)
      })
      .catch((e) => {
        if (version === generation.current) setError(e.message)
      })
      .finally(() => {
        if (version === generation.current) busy(false)
      })
    refresh()
    const interval = setInterval(() => {
      tick(new Date())
      refresh()
    }, 60000)
    return () => clearInterval(interval)
  }, [uid])
  async function start(mode, data) {
    const account = await api('/auth/' + mode, 'POST', data)
    clear()
    updateUser(account)
    navigate('/overview')
  }
  async function logout() {
    try {
      await api('/auth/logout', 'POST')
      clear()
      navigate('/')
    } catch (e) {
      toast(e.message)
    }
  }
  function open(title, a) {
    if (pending) {
      toast('Please wait for the current change')
      return
    }
    setModal({ title, a })
  }
  async function save(a, data) {
    const record = await api('/applications' + (a ? '/' + a._id : ''), a ? 'PATCH' : 'POST', data)
    setRows((old) => sorted([record, ...old.filter((r) => r._id !== record._id)]))
    refresh()
    toast(a ? 'Application updated' : 'Application added')
  }
  async function remove(a) {
    await api('/applications/' + a._id, 'DELETE')
    setRows((old) => old.filter((r) => r._id !== a._id))
    refresh()
    toast('Application deleted')
  }
  async function move(a, status) {
    const replace = (item) => setRows((old) => old.map((r) => (r._id === a._id ? item : r)))
    busy(true)
    replace({ ...a, status })
    try {
      replace(await api('/applications/' + a._id + '/status', 'PATCH', { status }))
      toast('Moved to ' + status)
      refresh()
    } catch (e) {
      replace(a)
      toast(e.message)
    } finally {
      busy(false)
    }
  }
  async function mark(id) {
    try {
      await api('/notifications/' + (id ? encodeURIComponent(id) + '/read' : 'read-all'), 'PATCH')
      await refresh()
    } catch (e) {
      toast(e.message)
    }
  }
  const context = {
    user,
    updateUser,
    rows,
    now,
    notices,
    mark,
    start,
    logout,
    save,
    remove,
    move,
    pending,
    open,
    details: (a) => open('Application details', a),
    toast,
    dark,
    toggle: () => theme(!dark),
  }
  return (
    <AppContext.Provider value={context}>
      {user === undefined ? (
        <Skeleton />
      ) : error ? (
        <section className="panel m-8">
          <ErrorText error={error} />
          <button className="primary" onClick={() => location.reload()}>
            Retry
          </button>
        </section>
      ) : !user ? (
        <Routes>
          <Route path="/" element={<Landing />} />
          {['register', 'login'].map((mode) => (
            <Route key={mode} path={'/' + mode} element={<Auth key={mode} mode={mode} />} />
          ))}
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      ) : (
        <Layout>
          {pending && !rows.length ? (
            <Skeleton />
          ) : (
            <Suspense fallback={<Skeleton />}>
              <Routes>
                {Object.entries({
                  overview: Dashboard,
                  applications: Applications,
                  pipeline: Pipeline,
                  calendar: Calendar,
                  analytics: Analytics,
                  settings: Settings,
                }).map(([path, Page]) => (
                  <Route key={path} path={'/' + path} element={<Page />} />
                ))}
                <Route path="*" element={<Navigate to="/overview" replace />} />
              </Routes>
            </Suspense>
          )}
        </Layout>
      )}
      <AnimatePresence>
        {modal && <RecordDialog key={modal.title} modal={modal} close={() => setModal(null)} />}
      </AnimatePresence>
      <AnimatePresence>
        {message && (
          <motion.div
            role="status"
            className="toast"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
          >
            {message}
          </motion.div>
        )}
      </AnimatePresence>
    </AppContext.Provider>
  )
}
