import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowRight, Download, LogOut } from 'lucide-react'
import { register, login, changePassword, profile } from '../../../shared/schema'
import { useApp, Field, Brand, Theme, ErrorText } from '../components/ui'
import { api } from '../api'
export function AccountForm({ mode }) {
  const { user, start, updateUser, toast } = useApp()
  const [error, set] = useState('')
  const signup = mode === 'register',
    edit = mode === 'profile',
    password = mode === 'password'
  const form = useForm({
    resolver: zodResolver({ register, login, password: changePassword, profile }[mode]),
    defaultValues: edit ? { name: user.name } : {},
  })
  const field = (name, label, type) => <Field {...{ form, name, label, type }} />
  const pw = form.watch('password') || ''
  const score = [pw.length >= 8, pw.length >= 12, /[0-9]/.test(pw), /[^a-z0-9]/i.test(pw)].filter(
    Boolean,
  ).length
  return (
    <form
      className="grid gap-4"
      noValidate
      onSubmit={form.handleSubmit(async (data) => {
        set('')
        try {
          if (edit || password) {
            updateUser(await api('/users/' + mode, 'PATCH', data))
            toast('Changes saved')
            if (password) form.reset()
          } else await start(mode, data)
        } catch (e) {
          set(e.message)
        }
      })}
    >
      {(signup || edit) && field('name', 'Full name')}
      {!edit && !password && field('email', 'Email', 'email')}
      {password && field('current', 'Current password', 'password')}
      {!edit && field('password', password ? 'New password' : 'Password', 'password')}
      {(signup || password) && (
        <>
          <div>
            <progress aria-label="Password strength" max="4" value={score} />
            <small>
              {pw.length < 8
                ? 'Use at least 8 characters'
                : score < 3
                  ? 'Fair password'
                  : 'Strong password'}
            </small>
          </div>
          {field('confirm', 'Confirm password', 'password')}
        </>
      )}
      <ErrorText error={error} />
      <button className="primary" disabled={form.formState.isSubmitting}>
        {signup
          ? 'Create account'
          : edit
            ? 'Save changes'
            : password
              ? 'Update password'
              : 'Log in'}
        <ArrowRight />
      </button>
    </form>
  )
}
export function Auth({ mode }) {
  const signup = mode === 'register'
  return (
    <main className="auth">
      <div className="between">
        <Brand />
        <Theme />
      </div>
      <section className="panel mx-auto grid gap-6">
        <h1>{signup ? 'Create your account' : 'Welcome back'}</h1>
        <AccountForm mode={mode} />
        <p>
          {signup ? 'Already registered?' : 'New to PlacementTrack?'}{' '}
          <Link className="link" to={signup ? '/login' : '/register'}>
            {signup ? 'Log in' : 'Create account'}
          </Link>
        </p>
      </section>
    </main>
  )
}
export function Settings() {
  const { user, logout, dark } = useApp()
  return (
    <div className="two">
      <section className="panel stack">
        <h2>Profile</h2>
        <p>{user.email}</p>
        <AccountForm mode="profile" />
        <div className="between">
          <span>Theme · {dark ? 'Dark' : 'Light'}</span> <Theme />
        </div>
        <a className="secondary" href="/api/applications/export" download>
          <Download />
          Export applications
        </a>
        <button className="secondary" onClick={logout}>
          <LogOut />
          Log out
        </button>
      </section>
      <section className="panel stack">
        <h2>Password</h2>
        {user.demo ? (
          <p>This sample workspace expires after 24 hours. Password changes are disabled.</p>
        ) : (
          <AccountForm mode="password" />
        )}
      </section>
    </div>
  )
}
