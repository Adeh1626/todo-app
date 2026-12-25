import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'

export default function ListDetail() {
  const { id } = useParams()
  const [list, setList] = useState(null)
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [error, setError] = useState('')
  const [newText, setNewText] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [editText, setEditText] = useState('')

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
      .select('id, text, done')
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
      .insert({ list_id: id, text })
    if (addError) {
      setError(addError.message)
      return
    }
    setNewText('')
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
      .update({ text })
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
        <button type="submit" className="primary">Add</button>
      </form>

      {error && <p className="error" role="alert">{error}</p>}
      {items.length === 0 && <p className="empty">This list is empty. Add your first item above.</p>}

      <ul className="cards">
        {sorted.map((item) => (
          <li key={item.id} className={item.done ? 'card done' : 'card'}>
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
                <button className="primary" onClick={() => saveEdit(item.id)}>Save</button>
                <button onClick={() => setEditingId(null)}>Cancel</button>
              </div>
            ) : (
              <>
                <span className="item-text">{item.text}</span>
                <div className="actions">
                  <button
                    onClick={() => {
                      setEditingId(item.id)
                      setEditText(item.text)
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