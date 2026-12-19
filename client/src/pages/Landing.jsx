import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Play,
  Columns3,
  CalendarDays,
  ChartNoAxesCombined,
  LayoutDashboard,
  BriefcaseBusiness,
  Settings,
  Sparkles,
  ChevronRight,
} from 'lucide-react'
import { Brand, Theme, useApp, ErrorText } from '../components/ui'
import { Stats, Charts } from './Reports'
import { sample } from '../../../shared/sample'
import { matches } from '../../../shared/logic'
const features = [
  [
    Columns3,
    'Visual pipeline',
    'Drag roles between stages and keep a dated history of every move.',
  ],
  [
    CalendarDays,
    'One shared calendar',
    'See interviews, assessments and follow-ups together in your local time.',
  ],
  [
    ChartNoAxesCombined,
    'Search analytics',
    'Find out which sources bring you opportunities and how often you reach interviews.',
  ],
]
function Orbit() {
  return (
    <div className="orbit" aria-hidden="true">
      <svg viewBox="0 0 1200 500" preserveAspectRatio="none">
        <path d="M-80 25 Q270 50 182 206 T64 282 T263 410 T190 550 M1270 70 Q860 95 1090 235 T940 375 T1080 560" />
      </svg>
      <span>
        <svg viewBox="0 0 40 40">
          <path d="M35 20a15 15 0 0 1-6 12" stroke="#4285f4" />
          <path d="M29 32a15 15 0 0 1-22-5" stroke="#34a853" />
          <path d="M7 27a15 15 0 0 1 0-14" stroke="#fbbc05" />
          <path d="M7 13a15 15 0 0 1 23-4" stroke="#ea4335" />
          <path d="M20 20h18.4" stroke="#4285f4" />
        </svg>
      </span>
      <span>
        <svg viewBox="0 0 36 36">
          {['#f24e1e', '#ff7262', '#a259ff', '#1abcfe', '#0acf83'].map((c, i) => (
            <rect
              key={c}
              x={6 + (i % 2) * 12}
              y={Math.floor(i / 2) * 12}
              width="12"
              height="12"
              rx="6"
              fill={c}
            />
          ))}
          <path d="M12 6h6v6h-6zM12 0h6v6h-6" fill="#f24e1e" />
          <path d="M18 0h6v12h-6" fill="#ff7262" />
          <path d="M12 12h6v12h-6" fill="#a259ff" />
          <path d="M12 24h6v6h-6" fill="#0acf83" />
        </svg>
      </span>
      <span>
        <svg viewBox="0 0 34 34">
          {['#f25022', '#7fba00', '#00a4ef', '#ffb900'].map((c, i) => (
            <rect key={c} x={(i % 2) * 18} y={i > 1 ? 18 : 0} width="16" height="16" fill={c} />
          ))}
        </svg>
      </span>
      <span>
        <svg viewBox="0 0 36 36">
          {['#36c5f0', '#2eb67d', '#ecb22e', '#e01e5a'].map((c, i) => (
            <g key={c} fill={c} transform={'rotate(' + i * 90 + ' 18 18)'}>
              <rect x="1" y="10" width="16" height="7" rx="3.5" />
              <circle cx="13.5" cy="4.5" r="3.5" />
            </g>
          ))}
        </svg>
      </span>
      <span>
        <b>in</b>
      </span>
      <span>
        <b>N</b>
      </span>
    </div>
  )
}
const preview = sample()
function Preview() {
  const [status, set] = useState('')
  return (
    <section className="preview" id="preview">
      <div className="window">
        <div className="rail">
          <Brand />
          {[
            LayoutDashboard,
            BriefcaseBusiness,
            Columns3,
            CalendarDays,
            ChartNoAxesCombined,
            Settings,
          ].map((Icon, i) => (
            <span key={i}>
              <Icon />
              {['Overview', 'Applications', 'Pipeline', 'Calendar', 'Analytics', 'Settings'][i]}
            </span>
          ))}
        </div>
        <div className="previewBody">
          <div className="between">
            <h2>Overview</h2>
            <small className="demo">Interactive preview · sample data</small>
          </div>
          <Stats rows={preview} go={set} />
          {status && (
            <button className="link" onClick={() => set('')}>
              {status} · Clear filter
            </button>
          )}
          <Charts rows={preview.filter((a) => matches(a, { status }))} />
        </div>
      </div>
    </section>
  )
}
export default function Landing() {
  const { start } = useApp()
  const [busy, set] = useState(false),
    [error, fail] = useState('')
  async function demo() {
    set(true)
    try {
      await start('demo')
    } catch (e) {
      fail(e.message)
      set(false)
    }
  }
  const cta = (
    <Link className="primary" to="/register">
      Get started <ArrowRight />
    </Link>
  )
  return (
    <div className="landing">
      <header>
        <Brand />
        <nav>
          <a href="#features">Features</a>
          <a href="#steps">How it works</a>
          <a href="#preview">Preview</a>
        </nav>
        <div className="end">
          <Theme />
          <Link to="/login">Log in</Link>
          {cta}
        </div>
      </header>
      <main>
        <section
          className="hero"
          onPointerMove={(e) => {
            const style = e.currentTarget.style
            style.setProperty('--dx', (e.clientX / innerWidth - 0.5) * 14 + 'px')
            style.setProperty('--dy', (e.clientY / innerHeight - 0.5) * 10 + 'px')
          }}
        >
          <Orbit />
          <a className="pill" href="#preview">
            <Sparkles />
            Your job search workspace
            <ChevronRight />
          </a>
          <h1>
            Your job search,
            <br />
            <em>beautifully organized.</em>
          </h1>
          <p>
            Track applications, manage interviews, and turn opportunities
            <br className="wide" /> into offers — all in one place.
          </p>
          <div className="actions">
            {cta}
            <button className="secondary" disabled={busy} onClick={demo}>
              <Play />
              {busy ? 'Opening…' : 'Explore demo'}
            </button>
          </div>
          <ErrorText error={error} />
        </section>
        <Preview />
        <section id="features" className="marketing">
          <h2>Every opportunity in view</h2>
          <div>
            {features.map(([Icon, title, copy]) => (
              <article className="panel" key={title}>
                <Icon />
                <h3>{title}</h3>
                <p>{copy}</p>
              </article>
            ))}
          </div>
        </section>
        <section id="steps" className="marketing">
          <h2>How it works</h2>
          <div>
            {[
              'Save a role and its job link',
              'Schedule your next step',
              'Move the role as you progress',
            ].map((s, i) => (
              <article key={s}>
                <small>0{i + 1}</small>
                <h3>{s}</h3>
              </article>
            ))}
          </div>
          <div className="final">
            <h2>Ready for your next role?</h2>
            {cta}
          </div>
        </section>
      </main>
      <footer className="between">
        <Brand />
        <a href="#features">Features</a>
        <Link to="/login">Log in</Link>
      </footer>
    </div>
  )
}
