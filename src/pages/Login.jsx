import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../AuthContext'

function friendlyError(message) {
  const text = message.toLowerCase()
  if (text.includes('already registered')) {
    return 'An account with this email already exists. Try logging in instead.'
  }
  if (text.includes('invalid login')) {
    return 'Wrong email or password. Please try again.'
  }
  return message
}

export default function Login() {
  const { session, loading } = useAuth()
  const [mode, setMode] = useState('login') // 'login' or 'signup'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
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

  return (
    <main className="card auth">
      <h1>{mode === 'login' ? 'Log in' : 'Create your account'}</h1>

      <form onSubmit={handleSubmit} noValidate>
        <label htmlFor="email">Email</label>
        <input
          id="email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        <label htmlFor="password">Password</label>
        <input
          id="password"
          type="password"
          autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        {error && <p className="error" role="alert">{error}</p>}

        <button type="submit" className="primary" disabled={busy}>
          {busy ? 'Please wait…' : mode === 'login' ? 'Log in' : 'Sign up'}
        </button>
      </form>

      <p className="switch">
        {mode === 'login' ? 'New here?' : 'Already have an account?'}{' '}
        <button type="button" className="link" onClick={switchMode}>
          {mode === 'login' ? 'Create an account' : 'Log in'}
        </button>
      </p>
    </main>
  )
}