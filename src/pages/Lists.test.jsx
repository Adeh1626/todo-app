import { describe, expect, it, vi } from 'vitest'
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderApp } from '../test/renderApp'
import { supabase } from '../lib/supabase'

vi.mock('../lib/supabase', async () => {
  const { createFakeSupabase } = await import('../test/fakeSupabase')
  return { supabase: createFakeSupabase() }
})

const user = { id: 'u1', email: 'ada@example.com' }

describe('lists page', () => {
  it('shows a friendly empty state', async () => {
    supabase.__reset({ user })
    renderApp('/')
    expect(await screen.findByText(/You have no lists yet/)).toBeInTheDocument()
  })

  it('creates a list', async () => {
    supabase.__reset({ user })
    renderApp('/')
    await userEvent.type(await screen.findByPlaceholderText('Create a list…'), 'Groceries')
    await userEvent.click(screen.getByRole('button', { name: 'Add list' }))
    const row = await screen.findByRole('link', { name: /Groceries/ })
    expect(within(row).getByLabelText('0 open')).toBeInTheDocument()
    expect(supabase.__db().lists.map((l) => l.name)).toEqual(['Groceries'])
  })

  it('asks for a name', async () => {
    supabase.__reset({ user })
    renderApp('/')
    await screen.findByPlaceholderText('Create a list…')
    await userEvent.click(screen.getByRole('button', { name: 'Add list' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Please give your list a name.')
  })

  it('shows the number of open tasks and opens a list', async () => {
    supabase.__reset({
      user,
      lists: [{ id: 'l1', name: 'Work', created_at: '2026-01-01' }],
      items: [
        { id: 'i1', list_id: 'l1', text: 'A', done: false, position: 1 },
        { id: 'i2', list_id: 'l1', text: 'B', done: true, position: 2 },
        { id: 'i3', list_id: 'l1', text: 'C', done: false, position: 3 },
      ],
    })
    renderApp('/')
    const row = await screen.findByRole('link', { name: /Work/ })
    expect(within(row).getByLabelText('2 open')).toBeInTheDocument()
    await userEvent.click(row)
    expect(await screen.findByRole('heading', { name: 'Work' })).toBeInTheDocument()
  })
})
