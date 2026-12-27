import { describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderApp } from '../test/renderApp'
import { supabase } from '../lib/supabase'

vi.mock('../lib/supabase', async () => {
  const { createFakeSupabase } = await import('../test/fakeSupabase')
  return { supabase: createFakeSupabase() }
})

async function openLogin() {
  supabase.__reset({ accounts: { 'ada@example.com': 'correct-horse' } })
  renderApp('/')
  // A signed-out visitor is sent to the login page.
  return screen.findByRole('heading', { name: 'Welcome back' })
}

describe('login page', () => {
  it('redirects a signed-out visitor to the login page', async () => {
    await openLogin()
    expect(screen.getByText('Plan it. Do it. Tick it.')).toBeInTheDocument()
  })

  it('asks for both fields when the form is empty', async () => {
    await openLogin()
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Please fill in both your email and your password.',
    )
  })

  it('explains a wrong password in plain words', async () => {
    await openLogin()
    await userEvent.type(screen.getByLabelText('Email address'), 'ada@example.com')
    await userEvent.type(screen.getByLabelText('Password'), 'nope-nope')
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Wrong email or password. Please try again.',
    )
  })

  it('explains a duplicate account in plain words', async () => {
    await openLogin()
    await userEvent.click(screen.getByRole('button', { name: 'Create an account' }))
    expect(screen.getByRole('heading', { name: 'Create your account' })).toBeInTheDocument()
    await userEvent.type(screen.getByLabelText('Email address'), 'ada@example.com')
    await userEvent.type(screen.getByLabelText('Password'), 'long-enough-1')
    await userEvent.click(screen.getByRole('button', { name: 'Sign up' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'An account with this email already exists. Try logging in instead.',
    )
  })

  it('wants 8 characters when signing up', async () => {
    await openLogin()
    await userEvent.click(screen.getByRole('button', { name: 'Create an account' }))
    await userEvent.type(screen.getByLabelText('Email address'), 'new@example.com')
    await userEvent.type(screen.getByLabelText('Password'), 'short')
    await userEvent.click(screen.getByRole('button', { name: 'Sign up' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Your password needs at least 8 characters.',
    )
  })

  it('shows and hides the password', async () => {
    await openLogin()
    const password = screen.getByLabelText('Password')
    expect(password).toHaveAttribute('type', 'password')
    await userEvent.click(screen.getByRole('button', { name: 'Show password' }))
    expect(password).toHaveAttribute('type', 'text')
    await userEvent.click(screen.getByRole('button', { name: 'Hide password' }))
    expect(password).toHaveAttribute('type', 'password')
  })

  it('logs in, shows the lists page, and signs out again', async () => {
    await openLogin()
    await userEvent.type(screen.getByLabelText('Email address'), 'ada@example.com')
    await userEvent.type(screen.getByLabelText('Password'), 'correct-horse')
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(await screen.findByRole('heading', { name: /My lists/ })).toBeInTheDocument()
    expect(screen.getByText('Ada')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: /Sign out/ }))
    expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument()
  })
})
