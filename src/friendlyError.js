export function friendlyError(message) {
  const text = message.toLowerCase()
  if (text.includes('already registered')) {
    return 'An account with this email already exists. Try logging in instead.'
  }
  if (text.includes('invalid login')) {
    return 'Wrong email or password. Please try again.'
  }
  return message
}
