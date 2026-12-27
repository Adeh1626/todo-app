import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { Eye, EyeOff } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../AuthContext'
import { friendlyError } from '../friendlyError'

export default function Login() {
  const { session, loading } = useAuth()
  const [mode, setMode] = useState('login') // 'login' or 'signup'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (loading) return <p className="center">Loading…</p>
  if (session) return <Navigate to="/" replace />

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')

    if (!email.trim() || !password) {
      setError('Please fill in both your email and your password.')
      return
    }
    if (mode === 'signup' && password.length < 8) {
      setError('Your password needs at least 8 characters.')
      return
    }

    setBusy(true)
    const credentials = { email: email.trim(), password }
    const { error: authError } =
      mode === 'signup'
        ? await supabase.auth.signUp(credentials)
        : await supabase.auth.signInWithPassword(credentials)
    setBusy(false)

    if (authError) setError(friendlyError(authError.message))
    // On success the AuthContext notices and sends the user to the lists page.
  }

  function switchMode() {
    setMode(mode === 'login' ? 'signup' : 'login')
    setError('')
  }

  const isLogin = mode === 'login'

  return (
    <main className="auth-page">
      <div className="auth-card">
        <p className="auth-brand">To-Do Lists</p>
        <p className="eyebrow">Plan it. Do it. Tick it.</p>
        <h1 className="auth-title">{isLogin ? 'Welcome back' : 'Create your account'}</h1>
        <p className="auth-sub">
          {isLogin ? 'Sign in to pick up right where you left off.' : 'It takes a few seconds.'}
        </p>

        <form onSubmit={handleSubmit} noValidate className="auth-form">
          <label htmlFor="email">Email address</label>
          <input
            id="email"
            className="field"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          <label htmlFor="password">Password</label>
          <div className="password-wrap">
            <input
              id="password"
              className="field"
              type={showPassword ? 'text' : 'password'}
              autoComplete={isLogin ? 'current-password' : 'new-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button
              type="button"
              className="eye"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              aria-pressed={showPassword}
            >
              {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
            </button>
          </div>

          {error && <p className="error" role="alert">{error}</p>}

          <button type="submit" className="primary wide" disabled={busy}>
            {busy ? 'Please wait…' : isLogin ? 'Sign in' : 'Sign up'}
          </button>
        </form>

        <p className="switch">
          {isLogin ? 'New here?' : 'Already have an account?'}{' '}
          <button type="button" className="link" onClick={switchMode}>
            {isLogin ? 'Create an account' : 'Log in'}
          </button>
        </p>
      </div>
    </main>
  )
}
