// "monsurat125@gmail.com" -> "Monsurat"
export function displayName(email) {
  const local = (email || '').split('@')[0].replace(/[\d._-]+$/, '')
  if (!local) return 'You'
  return local.charAt(0).toUpperCase() + local.slice(1)
}
