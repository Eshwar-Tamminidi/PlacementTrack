import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Eye, EyeOff, X, Sun, Moon } from 'lucide-react'
import { motion } from 'framer-motion'
import { statuses } from '../../../shared/schema'
export const AppContext = createContext(null)
export const useApp = () => useContext(AppContext)
export const colors = statuses.map((status) => `var(--${status.toLowerCase()})`)
export const tone = (s) => colors[statuses.indexOf(s)] || colors[s === 'Preparation' ? 6 : 1]
export const format = (date, opts = { month: 'short', day: 'numeric' }) =>
  new Date(date.length === 10 ? date + 'T12:00' : date).toLocaleDateString('en-US', opts)
export const time = (date) =>
  new Date(date).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
export const initials = (s) =>
  s
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((x) => x[0])
    .join('')
    .toUpperCase()
export function Brand() {
  return (
    <Link className="brand" to="/">
      <img src="/mark.svg" alt="" />
      PlacementTrack
    </Link>
  )
}
export function Theme() {
  const { dark, toggle } = useApp()
  return (
    <div className="theme-picker" role="group" aria-label="Appearance">
      <button
        type="button"
        aria-label="Light mode"
        title="Light mode"
        aria-pressed={!dark}
        onClick={dark ? toggle : undefined}
      >
        <Sun />
      </button>
      <button
        type="button"
        aria-label="Dark mode"
        title="Dark mode"
        aria-pressed={dark}
        onClick={!dark ? toggle : undefined}
      >
        <Moon />
      </button>
    </div>
  )
}
export function Badge({ value }) {
  return (
    <span className="badge" style={{ '--tone': tone(value) }}>
      <i />
      {value}
    </span>
  )
}
export function Avatar({ name }) {
  return (
    <span className="avatar" style={{ '--tone': colors[name.charCodeAt(0) % 7] }}>
      {initials(name)}
    </span>
  )
}
export function Empty({ children }) {
  return <div className="empty">{children}</div>
}
export function Skeleton() {
  return (
    <div role="status" aria-label="Loading" className="p-6 grid gap-5">
      {[1, 2, 3].map((i) => (
        <div key={i} className="skeleton" />
      ))}
    </div>
  )
}
export function Modal({ title, close, children }) {
  const ref = useRef()
  useEffect(() => {
    const el = ref.current
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog
      aria-label={title}
      ref={ref}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 8 }}
      >
        <header className="between">
          <h2>{title}</h2>
          <button className="icon" aria-label="Close" onClick={close}>
            <X />
          </button>
        </header>
        <div className="pad">{children}</div>
      </motion.div>
    </dialog>
  )
}
export function Field({ form, name, label, options, type = 'text', ...props }) {
  const [visible, set] = useState(false)
  const error = form.formState.errors[name]?.message
  const input = { ...form.register(name), ...props, 'aria-label': label, 'aria-invalid': !!error }
  return (
    <div className="field">
      <label>
        <span>{label}</span>
        {options ? (
          <select {...input}>
            {options.map((o) => (
              <option value={o} key={o}>
                {o || 'Choose…'}
              </option>
            ))}
          </select>
        ) : type === 'textarea' ? (
          <textarea {...input} />
        ) : (
          <input type={visible ? 'text' : type} {...input} />
        )}
      </label>
      {type === 'password' && (
        <button
          type="button"
          className="icon eye"
          aria-label={visible ? 'Hide password' : 'Show password'}
          onClick={() => set(!visible)}
        >
          {visible ? <EyeOff /> : <Eye />}
        </button>
      )}
      {error && <small role="alert">{error}</small>}
    </div>
  )
}
export function ErrorText({ error }) {
  return error ? (
    <p className="error" role="alert">
      {error}
    </p>
  ) : null
}
