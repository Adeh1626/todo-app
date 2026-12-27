import { useState } from 'react'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { CalendarDays, GripVertical, Pencil, Trash2 } from 'lucide-react'
import { formatDue, isOverdue } from '../dates'

export default function TaskRow({ item, canReorder, onToggle, onSave, onDelete }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: item.id, disabled: !canReorder })

  const [editing, setEditing] = useState(false)
  const [text, setText] = useState(item.text)
  const [due, setDue] = useState(item.due_date || '')

  const overdue = isOverdue(item.due_date, item.done)
  const style = { transform: CSS.Transform.toString(transform), transition }

  function startEdit() {
    setText(item.text)
    setDue(item.due_date || '')
    setEditing(true)
  }

  async function save(event) {
    event.preventDefault()
    const saved = await onSave(item.id, { text, due_date: due || null })
    if (saved) setEditing(false)
  }

  const handle = (
    <button
      type="button"
      ref={setActivatorNodeRef}
      className="handle"
      aria-label={`Reorder "${item.text}"`}
      title={canReorder ? 'Drag to reorder' : 'Switch to All to reorder'}
      {...attributes}
      {...listeners}
    >
      <GripVertical size={18} aria-hidden="true" />
    </button>
  )

  if (editing) {
    return (
      <li ref={setNodeRef} style={style} className="task editing">
        {handle}
        <form
          className="edit-form"
          onSubmit={save}
          onKeyDown={(e) => e.key === 'Escape' && setEditing(false)}
        >
          <input
            className="field"
            aria-label="Task text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            autoFocus
          />
          <input
            className="field date"
            type="date"
            aria-label="Due date"
            value={due}
            onChange={(e) => setDue(e.target.value)}
          />
          <button type="submit" className="primary">Save</button>
          <button type="button" className="ghost" onClick={() => setEditing(false)}>
            Cancel
          </button>
        </form>
      </li>
    )
  }

  return (
    <li
      ref={setNodeRef}
      style={style}
      className={`task${item.done ? ' done' : ''}${isDragging ? ' dragging' : ''}`}
    >
      {handle}
      <input
        type="checkbox"
        className="check"
        checked={item.done}
        onChange={() => onToggle(item)}
        aria-label={`Mark "${item.text}" as ${item.done ? 'not done' : 'done'}`}
      />
      <div className="task-body">
        <span className="task-text">{item.text}</span>
        {item.due_date && (
          <span className={`due${overdue ? ' overdue' : ''}`}>
            <CalendarDays size={13} aria-hidden="true" />
            {overdue ? 'Overdue · ' : 'Due '}
            {formatDue(item.due_date)}
          </span>
        )}
      </div>
      <div className="task-actions">
        <button
          type="button"
          className="icon-btn"
          onClick={startEdit}
          aria-label={`Edit "${item.text}"`}
        >
          <Pencil size={17} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="icon-btn"
          onClick={() => onDelete(item.id)}
          aria-label={`Delete "${item.text}"`}
        >
          <Trash2 size={17} aria-hidden="true" />
        </button>
      </div>
    </li>
  )
}
