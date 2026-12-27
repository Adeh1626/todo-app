import { describe, expect, it } from 'vitest'
import { displayName } from './displayName'

describe('displayName', () => {
  it('shows the part before the @ with a capital letter', () => {
    expect(displayName('monsurat125@gmail.com')).toBe('Monsurat')
    expect(displayName('ada@example.com')).toBe('Ada')
  })

  it('has a fallback', () => {
    expect(displayName('')).toBe('You')
    expect(displayName(undefined)).toBe('You')
  })
})
