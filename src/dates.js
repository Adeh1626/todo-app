// Today's date as "YYYY-MM-DD" in the user's own time zone.
export function todayString() {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

// An item is overdue when it is still open and its due date is before today.
export function isOverdue(dueDate, done, today = todayString()) {
  return Boolean(dueDate) && !done && dueDate < today
}

// "2026-12-26" -> "26 Dec 2026"
export function formatDue(dueDate) {
  const [year, month, day] = dueDate.split('-').map(Number)
  return new Date(year, month - 1, day).toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}