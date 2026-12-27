import { createElement } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { act, fireEvent, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderApp } from '../test/renderApp'
import { supabase } from '../lib/supabase'

vi.mock('../lib/supabase', async () => {
  const { createFakeSupabase } = await import('../test/fakeSupabase')
  return { supabase: createFakeSupabase() }
})

// Grab the drag-end handler so a test can "drop" a task without a real mouse.
const drag = vi.hoisted(() => ({ onDragEnd: null }))
vi.mock('@dnd-kit/core', async (importOriginal) => {
  const actual = await importOriginal()
  return {
    ...actual,
    DndContext: (props) => {
      drag.onDragEnd = props.onDragEnd
      return createElement(actual.DndContext, props)
    },
  }
})

const user = { id: 'u1', email: 'ada@example.com' }
const seed = () => ({
  user,
  lists: [{ id: 'l1', name: 'Groceries', created_at: '2026-01-01' }],
  items: [
    { id: 'i1', list_id: 'l1', text: 'Buy milk', done: false, due_date: null, position: 1 },
    { id: 'i2', list_id: 'l1', text: 'Buy eggs', done: true, due_date: '2020-01-01', position: 2 },
    { id: 'i3', list_id: 'l1', text: 'Pay rent', done: false, due_date: '2020-01-01', position: 3 },
    { id: 'i4', list_id: 'l1', text: 'Call mum', done: false, due_date: '2999-12-31', position: 4 },
  ],
})

async function openList() {
  supabase.__reset(seed())
  renderApp('/lists/l1')
  return screen.findByRole('heading', { name: 'Groceries' })
}

const titles = () =>
  screen.getAllByRole('checkbox').map((box) => box.getAttribute('aria-label').match(/"(.*)"/)[1])

describe('list page', () => {
  it('shows tasks in position order with the counts', async () => {
    await openList()
    expect(titles()).toEqual(['Buy milk', 'Buy eggs', 'Pay rent', 'Call mum'])
    expect(screen.getByText('3 tasks left')).toBeInTheDocument()
    expect(screen.getByText('3 items left')).toBeInTheDocument()
  })

  it('marks only open tasks with a past date as overdue', async () => {
    await openList()
    const rent = screen.getByText('Pay rent').closest('li')
    expect(within(rent).getByText(/Overdue · .*2020/)).toBeInTheDocument()
    const eggs = screen.getByText('Buy eggs').closest('li')
    expect(within(eggs).getByText(/^Due .*2020/)).toBeInTheDocument()
    const mum = screen.getByText('Call mum').closest('li')
    expect(within(mum).getByText(/^Due .*2999/)).toBeInTheDocument()
  })

  it('adds a task with a due date at the end of the list', async () => {
    await openList()
    await userEvent.type(screen.getByLabelText('New task'), 'Buy tea')
    fireEvent.change(screen.getAllByLabelText('Due date')[0], { target: { value: '2030-01-05' } })
    await userEvent.click(screen.getByRole('button', { name: /Add task/ }))
    expect(await screen.findByText('Buy tea')).toBeInTheDocument()
    const created = supabase.__db().items.find((item) => item.text === 'Buy tea')
    expect(created).toMatchObject({ list_id: 'l1', due_date: '2030-01-05', position: 5 })
    expect(screen.getByLabelText('New task')).toHaveValue('')
  })

  it('adds a task without a due date', async () => {
    await openList()
    await userEvent.type(screen.getByLabelText('New task'), 'Water plants')
    await userEvent.click(screen.getByRole('button', { name: /Add task/ }))
    await screen.findByText('Water plants')
    const created = supabase.__db().items.find((item) => item.text === 'Water plants')
    expect(created.due_date).toBeNull()
  })

  it('refuses an empty task', async () => {
    await openList()
    await userEvent.click(screen.getByRole('button', { name: /Add task/ }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Type something to add.')
  })

  it('ticks and unticks a task', async () => {
    await openList()
    await userEvent.click(screen.getByRole('checkbox', { name: 'Mark "Buy milk" as done' }))
    expect(await screen.findByText('2 tasks left')).toBeInTheDocument()
    expect(supabase.__db().items.find((i) => i.id === 'i1').done).toBe(true)

    await userEvent.click(screen.getByRole('checkbox', { name: 'Mark "Buy milk" as not done' }))
    expect(await screen.findByText('3 tasks left')).toBeInTheDocument()
  })

  it('filters All, Open and Done', async () => {
    await openList()
    await userEvent.click(screen.getByRole('button', { name: 'Open' }))
    expect(titles()).toEqual(['Buy milk', 'Pay rent', 'Call mum'])
    expect(screen.getByText(/Switch to All to drag/)).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Done' }))
    expect(titles()).toEqual(['Buy eggs'])

    await userEvent.click(screen.getByRole('button', { name: 'All' }))
    expect(titles()).toHaveLength(4)
    expect(screen.queryByText(/Switch to All to drag/)).not.toBeInTheDocument()
  })

  it('clears completed tasks after asking', async () => {
    await openList()
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true)
    await userEvent.click(screen.getByRole('button', { name: 'Clear completed' }))
    expect(confirm).toHaveBeenCalledWith('Remove 1 completed task?')
    await vi.waitFor(() => expect(titles()).toEqual(['Buy milk', 'Pay rent', 'Call mum']))
    expect(screen.getByRole('button', { name: 'Clear completed' })).toBeDisabled()
  })

  it('keeps completed tasks when the question is cancelled', async () => {
    await openList()
    vi.spyOn(window, 'confirm').mockReturnValue(false)
    await userEvent.click(screen.getByRole('button', { name: 'Clear completed' }))
    expect(titles()).toHaveLength(4)
  })

  it('edits the text and the due date of a task', async () => {
    await openList()
    await userEvent.click(screen.getByRole('button', { name: 'Edit "Buy milk"' }))
    const text = screen.getByLabelText('Task text')
    await userEvent.clear(text)
    await userEvent.type(text, 'Buy oat milk')
    fireEvent.change(screen.getByLabelText('Due date', { selector: 'li input' }), {
      target: { value: '2031-02-03' },
    })
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(await screen.findByText('Buy oat milk')).toBeInTheDocument()
    expect(supabase.__db().items.find((i) => i.id === 'i1')).toMatchObject({
      text: 'Buy oat milk',
      due_date: '2031-02-03',
    })
    expect(screen.queryByLabelText('Task text')).not.toBeInTheDocument()
  })

  it('clears a due date when the date box is emptied', async () => {
    await openList()
    await userEvent.click(screen.getByRole('button', { name: 'Edit "Pay rent"' }))
    fireEvent.change(screen.getByLabelText('Due date', { selector: 'li input' }), {
      target: { value: '' },
    })
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    await vi.waitFor(() =>
      expect(supabase.__db().items.find((i) => i.id === 'i3').due_date).toBeNull(),
    )
  })

  it('will not save an empty task and can cancel an edit', async () => {
    await openList()
    await userEvent.click(screen.getByRole('button', { name: 'Edit "Buy milk"' }))
    await userEvent.clear(screen.getByLabelText('Task text'))
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('An item cannot be empty.')
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(screen.getByText('Buy milk')).toBeInTheDocument()
  })

  it('deletes a task', async () => {
    await openList()
    await userEvent.click(screen.getByRole('button', { name: 'Delete "Call mum"' }))
    await vi.waitFor(() => expect(screen.queryByText('Call mum')).not.toBeInTheDocument())
  })

  it('renames the list', async () => {
    await openList()
    await userEvent.click(screen.getByRole('button', { name: /Rename/ }))
    const name = screen.getByLabelText('List name')
    await userEvent.clear(name)
    await userEvent.type(name, 'Weekend shop')
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(await screen.findByRole('heading', { name: 'Weekend shop' })).toBeInTheDocument()
    expect(supabase.__db().lists[0].name).toBe('Weekend shop')
  })

  it('deletes the list after asking, and goes back to the lists page', async () => {
    await openList()
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true)
    await userEvent.click(screen.getByRole('button', { name: /Delete$/ }))
    expect(confirm).toHaveBeenCalledWith(
      'Delete "Groceries" and everything in it? This cannot be undone.',
    )
    expect(await screen.findByText(/You have no lists yet/)).toBeInTheDocument()
    expect(supabase.__db().items).toHaveLength(0)
  })

  it('says so when the list is not there', async () => {
    supabase.__reset(seed())
    renderApp('/lists/someone-elses')
    expect(await screen.findByText('We could not find that list.')).toBeInTheDocument()
  })

  it('saves a drag: only the moved task gets a new position', async () => {
    await openList()
    supabase.__calls.length = 0
    // Drop "Pay rent" (3rd) on top of "Buy milk" (1st).
    await act(async () => {
      await drag.onDragEnd({ active: { id: 'i3' }, over: { id: 'i1' } })
    })
    expect(titles()).toEqual(['Pay rent', 'Buy milk', 'Buy eggs', 'Call mum'])
    const writes = supabase.__calls.filter((c) => c.op === 'update')
    expect(writes).toHaveLength(1)
    expect(writes[0].payload).toEqual({ position: 0 })
    expect(supabase.__db().items.find((i) => i.id === 'i3').position).toBe(0)
  })

  it('puts the task back and shows an error when saving the drag fails', async () => {
    await openList()
    supabase.__fail('items', 'update', 'Network down')
    await act(async () => {
      await drag.onDragEnd({ active: { id: 'i4' }, over: { id: 'i1' } })
    })
    expect(await screen.findByRole('alert')).toHaveTextContent('Network down')
    expect(titles()).toEqual(['Buy milk', 'Buy eggs', 'Pay rent', 'Call mum'])
  })

  it('has a handle on every task, and disables dragging while a filter is on', async () => {
    await openList()
    expect(screen.getAllByRole('button', { name: /^Reorder "/ })).toHaveLength(4)
    await userEvent.click(screen.getByRole('button', { name: 'Done' }))
    expect(screen.getByRole('button', { name: 'Reorder "Buy eggs"' })).toHaveAttribute(
      'aria-disabled',
      'true',
    )
  })
})
