// A tiny in-memory stand-in for the Supabase client, used only by tests
// (and by quick visual checks). It understands exactly the calls this app makes.

export function createFakeSupabase() {
  let db = { lists: [], items: [] }
  let accounts = {} // email -> password
  let session = null
  let nextId = 1
  let failures = [] // { table, op, message }
  const listeners = new Set()
  const calls = []

  function notify() {
    listeners.forEach((callback) => callback('CHANGE', session))
  }

  function takeFailure(table, op) {
    const index = failures.findIndex((f) => f.table === table && f.op === op)
    if (index === -1) return null
    return failures.splice(index, 1)[0]
  }

  class Query {
    constructor(table) {
      this.table = table
      this.op = 'select'
      this.columns = '*'
      this.filters = []
      this.orders = []
      this.payload = null
      this.single = false
    }
    select(columns = '*') { this.columns = columns; return this }
    insert(payload) { this.op = 'insert'; this.payload = payload; return this }
    update(payload) { this.op = 'update'; this.payload = payload; return this }
    delete() { this.op = 'delete'; return this }
    eq(column, value) { this.filters.push([column, value]); return this }
    order(column, { ascending = true } = {}) { this.orders.push([column, ascending]); return this }
    maybeSingle() { this.single = true; return this }
    then(resolve, reject) { return Promise.resolve(this.run()).then(resolve, reject) }

    run() {
      calls.push({ table: this.table, op: this.op, payload: this.payload, filters: this.filters })
      const failure = takeFailure(this.table, this.op)
      if (failure) return { data: null, error: { message: failure.message } }

      const rows = db[this.table]
      const matches = (row) => this.filters.every(([column, value]) => row[column] === value)

      if (this.op === 'insert') {
        const list = Array.isArray(this.payload) ? this.payload : [this.payload]
        for (const row of list) {
          const created = { id: `id-${nextId++}`, created_at: new Date(nextId * 1000).toISOString(), ...row }
          if (this.table === 'items') {
            created.done = created.done ?? false
            created.due_date = created.due_date ?? null
          }
          rows.push(created)
        }
        return { data: null, error: null }
      }
      if (this.op === 'update') {
        rows.filter(matches).forEach((row) => Object.assign(row, this.payload))
        return { data: null, error: null }
      }
      if (this.op === 'delete') {
        db[this.table] = rows.filter((row) => !matches(row))
        if (this.table === 'lists') {
          const gone = new Set(rows.filter(matches).map((row) => row.id))
          db.items = db.items.filter((item) => !gone.has(item.list_id))
        }
        return { data: null, error: null }
      }

      let found = rows.filter(matches).map((row) => ({ ...row }))
      for (const [column, ascending] of [...this.orders].reverse()) {
        found.sort((a, b) => (a[column] > b[column] ? 1 : a[column] < b[column] ? -1 : 0) * (ascending ? 1 : -1))
      }
      if (this.table === 'lists' && this.columns.includes('items(')) {
        found = found.map((row) => ({
          ...row,
          items: db.items.filter((item) => item.list_id === row.id).map((item) => ({ done: item.done })),
        }))
      }
      if (this.single) return { data: found[0] ?? null, error: null }
      return { data: found, error: null }
    }
  }

  return {
    from: (table) => new Query(table),
    auth: {
      getSession: async () => ({ data: { session } }),
      onAuthStateChange: (callback) => {
        listeners.add(callback)
        return { data: { subscription: { unsubscribe: () => listeners.delete(callback) } } }
      },
      signInWithPassword: async ({ email, password }) => {
        if (accounts[email] !== password) {
          return { data: null, error: { message: 'Invalid login credentials' } }
        }
        session = { user: { id: `user-${email}`, email } }
        notify()
        return { data: { session }, error: null }
      },
      signUp: async ({ email, password }) => {
        if (accounts[email] !== undefined) {
          return { data: null, error: { message: 'User already registered' } }
        }
        accounts[email] = password
        session = { user: { id: `user-${email}`, email } }
        notify()
        return { data: { session }, error: null }
      },
      signOut: async () => {
        session = null
        notify()
        return { error: null }
      },
    },

    // ---- helpers for tests ----
    __reset({ lists = [], items = [], accounts: seedAccounts = {}, user = null } = {}) {
      db = { lists: structuredClone(lists), items: structuredClone(items) }
      accounts = { ...seedAccounts }
      session = user ? { user } : null
      failures = []
      calls.length = 0
      nextId = 1
    },
    __fail(table, op, message) { failures.push({ table, op, message }) },
    __db: () => db,
    __calls: calls,
  }
}
