import { describe, expect, it } from 'vitest'
import { nextPosition, positionAfterMove, positionBetween } from './position'

const tasks = [
  { id: 'a', position: 1 },
  { id: 'b', position: 2 },
  { id: 'c', position: 3 },
  { id: 'd', position: 4 },
]

describe('positionBetween', () => {
  it('uses the middle of two neighbours', () => {
    expect(positionBetween(1, 2)).toBe(1.5)
    expect(positionBetween(10, 20)).toBe(15)
  })

  it('goes one step beyond the ends', () => {
    expect(positionBetween(undefined, 5)).toBe(4)
    expect(positionBetween(5, undefined)).toBe(6)
  })

  it('starts at 1 for an empty list', () => {
    expect(positionBetween(undefined, undefined)).toBe(1)
  })
})

describe('nextPosition', () => {
  it('is 1 for an empty list and max + 1 otherwise', () => {
    expect(nextPosition([])).toBe(1)
    expect(nextPosition(tasks)).toBe(5)
    expect(nextPosition([{ position: 7.5 }, { position: 2 }])).toBe(8.5)
  })
})

describe('positionAfterMove', () => {
  it('moves a task down between its new neighbours', () => {
    // a goes from the top to between c and d
    expect(positionAfterMove(tasks, 0, 2)).toBe(3.5)
  })

  it('moves a task up between its new neighbours', () => {
    // d goes to between a and b
    expect(positionAfterMove(tasks, 3, 1)).toBe(1.5)
  })

  it('moves a task to the very top', () => {
    expect(positionAfterMove(tasks, 2, 0)).toBe(0)
  })

  it('moves a task to the very bottom', () => {
    expect(positionAfterMove(tasks, 0, 3)).toBe(5)
  })
})
