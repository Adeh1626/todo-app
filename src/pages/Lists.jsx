import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight, ListChecks, Plus } from 'lucide-react'
import { supabase } from '../lib/supabase'

export default function Lists() {
  const [lists, setLists] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [newName, setNewName] = useState('')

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

  return (
    <main className="page">
      <section className="panel" aria-labelledby="lists-title">
        <div className="panel-head">
          <h1 id="lists-title" className="panel-title">
            <ListChecks size={20} aria-hidden="true" />
            My lists
          </h1>
          <span className="count" aria-label={`${lists.length} lists`}>
            {lists.length}
          </span>
        </div>

        <form onSubmit={addList} className="inline-form">
          <label htmlFor="new-list" className="sr-only">New list name</label>
          <input
            id="new-list"
            className="field"
            placeholder="Create a list…"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
          />
          <button type="submit" className="round-btn" aria-label="Add list">
            <Plus size={20} aria-hidden="true" />
          </button>
        </form>

        {error && <p className="error" role="alert">{error}</p>}
        {loading && <p className="muted">Loading your lists…</p>}
        {!loading && lists.length === 0 && (
          <p className="empty">You have no lists yet. Create your first one above.</p>
        )}

        <ul className="list-rows">
          {lists.map((list) => {
            const open = list.items.filter((item) => !item.done).length
            return (
              <li key={list.id}>
                <Link to={`/lists/${list.id}`} className="list-row">
                  <span className="list-name">{list.name}</span>
                  <span className="count" aria-label={`${open} open`}>{open}</span>
                  <ChevronRight size={20} aria-hidden="true" className="chevron" />
                </Link>
              </li>
            )
          })}
        </ul>
      </section>
    </main>
  )
}
