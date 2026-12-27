// jsdom has no matchMedia, so tests pretend the device prefers light or dark.
export function setSystemTheme(theme) {
  window.matchMedia = (query) => ({
    matches: theme === 'dark' && query.includes('dark'),
    media: query,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
  })
}
