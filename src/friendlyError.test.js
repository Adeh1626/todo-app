import { describe, expect, it } from 'vitest'
import { friendlyError } from './friendlyError'

describe('friendlyError', () => {
  it('explains a duplicate account in plain words', () => {
    expect(friendlyError('User already registered')).toBe(
      'An account with this email already exists. Try logging in instead.',
    )
  })

  it('explains a wrong password in plain words', () => {
    expect(friendlyError('Invalid login credentials')).toBe(
      'Wrong email or password. Please try again.',
    )
  })

  it('passes other messages through unchanged', () => {
    expect(friendlyError('Something else')).toBe('Something else')
  })
})
