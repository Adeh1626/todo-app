// Every task has a number called "position". Tasks are shown from the
// smallest number to the biggest. Moving a task only changes ITS number,
// so we only ever write one row to the database.

// A number that sits between two neighbours.
// before = position of the task above (or undefined if none),
// after  = position of the task below (or undefined if none).
export function positionBetween(before, after) {
  if (before === undefined && after === undefined) return 1
  if (before === undefined) return after - 1
  if (after === undefined) return before + 1
  return (before + after) / 2
}

// Position for a brand new task: after everything else.
export function nextPosition(items) {
  if (items.length === 0) return 1
  return Math.max(...items.map((item) => item.position)) + 1
}

// The new position for the task at fromIndex once it is dropped at toIndex.
export function positionAfterMove(items, fromIndex, toIndex) {
  const rest = items.filter((_, index) => index !== fromIndex)
  return positionBetween(rest[toIndex - 1]?.position, rest[toIndex]?.position)
}
