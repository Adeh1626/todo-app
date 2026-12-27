import { useEffect, useState } from 'react'

const KEY = 'theme'

// The choice the user made earlier, or null if they never chose.
export function getSavedTheme() {
  try {
    const value = localStorage.getItem(KEY)
    return value === 'dark' || value === 'light' ? value : null
  } catch {
    return null
  }
}

// What the device itself prefers.
export function getSystemTheme() {
  const dark = window.matchMedia?.('(prefers-color-scheme: dark)').matches
  return dark ? 'dark' : 'light'
}

export function getInitialTheme() {
  return getSavedTheme() ?? getSystemTheme()
}

export function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme)
}

export function useTheme() {
  const [theme, setTheme] = useState(getInitialTheme)

  useEffect(() => {
    applyTheme(theme)
  }, [theme])

  function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark'
    try {
      localStorage.setItem(KEY, next)
    } catch {
      // Private mode can block storage. The theme still changes for this visit.
    }
    setTheme(next)
  }

  return { theme, toggleTheme }
}
