import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { formatDue, isOverdue } from '../dates'

export default function ListDetail() {
  const { id } = useParams()
  const [list, setList] = useState(null)
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [error, setError] = useState('')
  const [newText, setNewText] = useState('')
  const [newDue, setNewDue] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [editText, setEditText] = useState('')
  const [editDue, setEditDue] = useState('')
  const [filter, setFilter] = useState('all') // 'all', 'open' or 'done'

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
      .select('id, text, done, due_date')
      .eq('list_id', id)
      .order('created_at', { ascending: true })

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
    const { error: addError } = await supabase
      .from('items')
      .insert({ list_id: id, text, due_date: newDue || null })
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

  async function saveEdit(itemId) {
    const text = editText.trim()
    if (!text) {
      setError('An item cannot be empty.')
      return
    }
    setError('')
    const { error: editError } = await supabase
      .from('items')
      .update({ text, due_date: editDue || null })
      .eq('id', itemId)
    if (editError) {
      setError(editError.message)
      return
    }
    setEditingId(null)
    load()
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
  setError('')
  const { error: clearError } = await supabase
    .from('items')
    .delete()
    .eq('list_id', id)
    .eq('done', true)
  if (clearError) setError(clearError.message)
  else load()
}
  if (loading) return <main><p>Loading…</p></main>

  if (notFound) {
    return (
      <main>
        <p>We could not find that list.</p>
        <Link to="/">Back to my lists</Link>
      </main>
    )
  }

  // Open items first, done items at the bottom (order inside each group is kept).
  const sorted = [...items].sort((a, b) => Number(a.done) - Number(b.done))
  const visible = sorted.filter((item) =>
  filter === 'all' ? true : filter === 'open' ? !item.done : item.done
)
  const openCount = items.filter((item) => !item.done).length

  return (
    <main>
      <p><Link to="/">← Back to my lists</Link></p>
      <h1>{list.name}</h1>
      <p className="badge">{openCount} open</p>

      <form onSubmit={addItem} className="row">
        <label htmlFor="new-item" className="sr-only">New item</label>
        <input
          id="new-item"
          placeholder="Add an item"
          value={newText}
          onChange={(e) => setNewText(e.target.value)}
        />
        <label htmlFor="new-due" className="sr-only">Due date (optional)</label>
<input
  id="new-due"
  type="date"
  value={newDue}
  onChange={(e) => setNewDue(e.target.value)}
/>
        <button type="submit" className="primary">Add</button>
      </form>

      {error && <p className="error" role="alert">{error}</p>}
      {items.length === 0 && <p className="empty">This list is empty. Add your first item above.</p>}
      <div className="row">
  {['all', 'open', 'done'].map((name) => (
    <button
      key={name}
      className={filter === name ? 'primary' : ''}
      onClick={() => setFilter(name)}
    >
      {name[0].toUpperCase() + name.slice(1)}
    </button>
  ))}
  <button onClick={clearCompleted}>Clear completed</button>
</div>
      <ul className="cards">
        {visible.map((item) => (
          <li
  key={item.id}
  className={`card${item.done ? ' done' : ''}${isOverdue(item.due_date, item.done) ? ' overdue' : ''}`}
>
            <input
              type="checkbox"
              checked={item.done}
              onChange={() => toggleItem(item)}
              aria-label={`Mark "${item.text}" as ${item.done ? 'not done' : 'done'}`}
            />
            {editingId === item.id ? (
              <div className="row grow">
                <input
                  aria-label="Item text"
                  value={editText}
                  onChange={(e) => setEditText(e.target.value)}
                  autoFocus
                />
                <input
  type="date"
  aria-label="Due date (optional)"
  value={editDue}
  onChange={(e) => setEditDue(e.target.value)}
/>
                <button className="primary" onClick={() => saveEdit(item.id)}>Save</button>
                <button onClick={() => setEditingId(null)}>Cancel</button>
              </div>
            ) : (
              <>
                <span className="item-text">{item.text}</span>
                {item.due_date && (
  <span className="due">
    {isOverdue(item.due_date, item.done) ? 'Overdue: ' : 'Due '}
    {formatDue(item.due_date)}
  </span>
)}
                <div className="actions">
                  <button
                    onClick={() => {
                      setEditingId(item.id)
                      setEditText(item.text)
                      setEditDue(item.due_date || '')
                    }}
                  >
                    Edit
                  </button>
                  <button className="danger" onClick={() => deleteItem(item.id)}>
                    Delete
                  </button>
                </div>
              </>
            )}
          </li>
        ))}
      </ul>
    </main>
  )
}