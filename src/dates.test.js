import { describe, expect, it } from 'vitest'
import { formatDue, isOverdue } from './dates'

describe('isOverdue', () => {
  it('is true for an open item whose date has passed', () => {
    expect(isOverdue('2026-12-01', false, '2026-12-26')).toBe(true)
  })

  it('is false for a done item, even if the date has passed', () => {
    expect(isOverdue('2026-12-01', true, '2026-12-26')).toBe(false)
  })

  it('is false when the item is due today or later', () => {
    expect(isOverdue('2026-12-26', false, '2026-12-26')).toBe(false)
    expect(isOverdue('2027-01-05', false, '2026-12-26')).toBe(false)
  })

  it('is false when there is no due date', () => {
    expect(isOverdue(null, false, '2026-12-26')).toBe(false)
  })
})

describe('formatDue', () => {
  it('keeps the same day number', () => {
    expect(formatDue('2026-12-26')).toContain('26')
  })
})
