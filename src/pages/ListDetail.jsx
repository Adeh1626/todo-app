import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { ArrowLeft, CalendarDays, Pencil, Plus, Trash2 } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { nextPosition, positionAfterMove } from '../position'
import TaskRow from '../components/TaskRow'

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'open', label: 'Open' },
  { key: 'done', label: 'Done' },
]

export default function ListDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [list, setList] = useState(null)
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [error, setError] = useState('')
  const [newText, setNewText] = useState('')
  const [newDue, setNewDue] = useState('')
  const [filter, setFilter] = useState('all')
  const [renaming, setRenaming] = useState(false)
  const [renameValue, setRenameValue] = useState('')

  // Drag only starts from the grip handle, with a mouse, a finger or the keyboard.
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  const load = useCallback(async () => {
    const { data: listData, error: listError } = await supabase
      .from('lists')
      .select('id, name')
      .eq('id', id)
      .maybeSingle()

    // Someone else's list, a deleted list or a made-up address all end up here.
    if (listError || !listData) {
      setNotFound(true)
      setLoading(false)
      return
    }
    setList(listData)

    const { data: itemData, error: itemError } = await supabase
      .from('items')
      .select('id, text, done, due_date, position')
      .eq('list_id', id)
      .order('position', { ascending: true })

    if (itemError) setError(itemError.message)
    else setItems(itemData)
    setLoading(false)
  }, [id])

  useEffect(() => {
    load()
  }, [load])

  async function addItem(event) {
    event.preventDefault()
    const text = newText.trim()
    if (!text) {
      setError('Type something to add.')
      return
    }
    setError('')
    const { error: addError } = await supabase.from('items').insert({
      list_id: id,
      text,
      due_date: newDue || null,
      position: nextPosition(items),
    })
    if (addError) {
      setError(addError.message)
      return
    }
    setNewText('')
    setNewDue('')
    load()
  }

  async function toggleItem(item) {
    setError('')
    const { error: toggleError } = await supabase
      .from('items')
      .update({ done: !item.done })
      .eq('id', item.id)
    if (toggleError) setError(toggleError.message)
    else load()
  }

  // Returns true when saved, so the row knows it can close its edit form.
  async function saveEdit(itemId, { text, due_date }) {
    const clean = text.trim()
    if (!clean) {
      setError('An item cannot be empty.')
      return false
    }
    setError('')
    const { error: editError } = await supabase
      .from('items')
      .update({ text: clean, due_date })
      .eq('id', itemId)
    if (editError) {
      setError(editError.message)
      return false
    }
    load()
    return true
  }

  async function deleteItem(itemId) {
    setError('')
    const { error: deleteError } = await supabase
      .from('items')
      .delete()
      .eq('id', itemId)
    if (deleteError) setError(deleteError.message)
    else load()
  }

  async function clearCompleted() {
    const count = items.filter((item) => item.done).length
    if (count === 0) return
    const sure = window.confirm(`Remove ${count} completed ${count === 1 ? 'task' : 'tasks'}?`)
    if (!sure) return
    setError('')
    const { error: clearError } = await supabase
      .from('items')
      .delete()
      .eq('list_id', id)
      .eq('done', true)
    if (clearError) setError(clearError.message)
    else load()
  }

  async function renameList(event) {
    event.preventDefault()
    const name = renameValue.trim()
    if (!name) {
      setError('A list needs a name.')
      return
    }
    setError('')
    const { error: renameError } = await supabase
      .from('lists')
      .update({ name })
      .eq('id', id)
    if (renameError) {
      setError(renameError.message)
      return
    }
    setList({ ...list, name })
    setRenaming(false)
  }

  async function deleteList() {
    const sure = window.confirm(
      `Delete "${list.name}" and everything in it? This cannot be undone.`,
    )
    if (!sure) return
    setError('')
    const { error: deleteError } = await supabase.from('lists').delete().eq('id', id)
    if (deleteError) {
      setError(deleteError.message)
      return
    }
    navigate('/')
  }

  // Save the new order: only the moved task gets a new position number.
  async function handleDragEnd({ active, over }) {
    if (!over || active.id === over.id) return
    const from = items.findIndex((item) => item.id === active.id)
    const to = items.findIndex((item) => item.id === over.id)
    if (from < 0 || to < 0) return

    const position = positionAfterMove(items, from, to)
    const before = items
    setError('')
    setItems(
      arrayMove(items, from, to).map((item) =>
        item.id === active.id ? { ...item, position } : item,
      ),
    )
    const { error: moveError } = await supabase
      .from('items')
      .update({ position })
      .eq('id', active.id)
    if (moveError) {
      setItems(before)
      setError(moveError.message)
    }
  }

  if (loading) return <main className="page"><p className="center">Loading…</p></main>

  if (notFound) {
    return (
      <main className="page">
        <section className="panel">
          <p>We could not find that list.</p>
          <Link to="/" className="back">Back to my lists</Link>
        </section>
      </main>
    )
  }

  const openCount = items.filter((item) => !item.done).length
  const doneCount = items.length - openCount
  const visible = items.filter((item) =>
    filter === 'open' ? !item.done : filter === 'done' ? item.done : true,
  )
  const canReorder = filter === 'all'

  return (
    <main className="page">
      <Link to="/" className="back">
        <ArrowLeft size={18} aria-hidden="true" />
        All lists
      </Link>

      <section className="panel list-head">
        {renaming ? (
          <form onSubmit={renameList} className="rename-form">
            <input
              className="field"
              aria-label="List name"
              value={renameValue}
              onChange={(e) => setRenameValue(e.target.value)}
              autoFocus
            />
            <button type="submit" className="primary">Save</button>
            <button type="button" className="ghost" onClick={() => setRenaming(false)}>
              Cancel
            </button>
          </form>
        ) : (
          <>
            <div className="list-title">
              <h1>{list.name}</h1>
              <p className="muted">
                {openCount} {openCount === 1 ? 'task' : 'tasks'} left
              </p>
            </div>
            <div className="head-actions">
              <button
                type="button"
                className="outline"
                onClick={() => {
                  setRenameValue(list.name)
                  setRenaming(true)
                }}
              >
                <Pencil size={16} aria-hidden="true" />
                Rename
              </button>
              <button type="button" className="outline danger" onClick={deleteList}>
                <Trash2 size={16} aria-hidden="true" />
                Delete
              </button>
            </div>
          </>
        )}
      </section>

      <form onSubmit={addItem} className="panel creator">
        <label htmlFor="new-task" className="sr-only">New task</label>
        <input
          id="new-task"
          className="field big"
          placeholder="Create a new task…"
          value={newText}
          onChange={(e) => setNewText(e.target.value)}
        />
        <div className="creator-row">
          <label className="date-field" htmlFor="new-due">
            <CalendarDays size={16} aria-hidden="true" />
            <span>Due date</span>
            <input
              id="new-due"
              type="date"
              value={newDue}
              onChange={(e) => setNewDue(e.target.value)}
            />
          </label>
          <button type="submit" className="primary">
            <Plus size={18} aria-hidden="true" />
            Add task
          </button>
        </div>
      </form>

      {error && <p className="error" role="alert">{error}</p>}

      <section className="panel tasks-panel" aria-label="Tasks">
        {items.length === 0 && (
          <p className="empty">This list is empty. Add your first task above.</p>
        )}
        {items.length > 0 && visible.length === 0 && (
          <p className="empty">
            {filter === 'open' ? 'Nothing left to do. Nice work!' : 'No completed tasks yet.'}
          </p>
        )}

        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext
            items={visible.map((item) => item.id)}
            strategy={verticalListSortingStrategy}
          >
            <ul className="tasks">
              {visible.map((item) => (
                <TaskRow
                  key={item.id}
                  item={item}
                  canReorder={canReorder}
                  onToggle={toggleItem}
                  onSave={saveEdit}
                  onDelete={deleteItem}
                />
              ))}
            </ul>
          </SortableContext>
        </DndContext>

        <div className="task-footer">
          <span className="muted">
            {openCount} {openCount === 1 ? 'item' : 'items'} left
          </span>
          <div className="filters" role="group" aria-label="Show tasks">
            {FILTERS.map(({ key, label }) => (
              <button
                key={key}
                type="button"
                className={filter === key ? 'filter active' : 'filter'}
                aria-pressed={filter === key}
                onClick={() => setFilter(key)}
              >
                {label}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="filter clear"
            onClick={clearCompleted}
            disabled={doneCount === 0}
          >
            Clear completed
          </button>
        </div>
        {!canReorder && (
          <p className="hint">Switch to All to drag tasks into a new order.</p>
        )}
      </section>
    </main>
  )
}
