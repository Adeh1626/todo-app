import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'

export default function Lists() {
  const [lists, setLists] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [newName, setNewName] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [editName, setEditName] = useState('')

  async function loadLists() {
    const { data, error: loadError } = await supabase
      .from('lists')
      .select('id, name, created_at, items(done)')
      .order('created_at', { ascending: true })

    if (loadError) setError(loadError.message)
    else setLists(data)
    setLoading(false)
  }

  useEffect(() => {
    loadLists()
  }, [])

  async function addList(event) {
    event.preventDefault()
    const name = newName.trim()
    if (!name) {
      setError('Please give your list a name.')
      return
    }
    setError('')
    const { error: addError } = await supabase.from('lists').insert({ name })
    if (addError) {
      setError(addError.message)
      return
    }
    setNewName('')
    loadLists()
  }

  async function renameList(id) {
    const name = editName.trim()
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
    setEditingId(null)
    loadLists()
  }

  async function deleteList(list) {
    const sure = window.confirm(
      `Delete "${list.name}" and everything in it? This cannot be undone.`
    )
    if (!sure) return
    setError('')
    const { error: deleteError } = await supabase
      .from('lists')
      .delete()
      .eq('id', list.id)
    if (deleteError) {
      setError(deleteError.message)
      return
    }
    loadLists()
  }

  return (
    <main>
      <h1>My lists</h1>

      <form onSubmit={addList} className="row">
        <label htmlFor="new-list" className="sr-only">New list name</label>
        <input
          id="new-list"
          placeholder="New list name, e.g. Groceries"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
        />
        <button type="submit" className="primary">Add list</button>
      </form>

      {error && <p className="error" role="alert">{error}</p>}
      {loading && <p>Loading your lists…</p>}
      {!loading && lists.length === 0 && (
        <p className="empty">You have no lists yet. Create your first one above.</p>
      )}

      <ul className="cards">
        {lists.map((list) => {
          const open = list.items.filter((item) => !item.done).length
          return (
            <li key={list.id} className="card">
              {editingId === list.id ? (
                <div className="row">
                  <input
                    aria-label="List name"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    autoFocus
                  />
                  <button className="primary" onClick={() => renameList(list.id)}>Save</button>
                  <button onClick={() => setEditingId(null)}>Cancel</button>
                </div>
              ) : (
                <>
                  <Link to={`/lists/${list.id}`} className="list-name">
                    {list.name}
                  </Link>
                  <span className="badge">{open} open</span>
                  <div className="actions">
                    <button
                      onClick={() => {
                        setEditingId(list.id)
                        setEditName(list.name)
                      }}
                    >
                      Rename
                    </button>
                    <button className="danger" onClick={() => deleteList(list)}>
                      Delete
                    </button>
                  </div>
                </>
              )}
            </li>
          )
        })}
      </ul>
    </main>
  )
}