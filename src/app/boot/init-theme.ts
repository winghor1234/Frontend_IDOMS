export function initTheme() {
  const root = document.documentElement

  const stored = localStorage.getItem('bs-theme') ?? 'light'
  if (stored === 'dark') root.classList.add('dark')
  else if (stored === 'light') root.classList.remove('dark')
  else {
    const prefersDark = window.matchMedia(
      '(prefers-color-scheme: dark)'
    ).matches
    if (prefersDark) root.classList.add('dark')
  }

  // Appearance prefs (density + reduced motion) painted before React hydrates so
  // the first frame already has the right spacing/animation. ThemeProvider then
  // re-applies these from the server preference once `/me/preferences` resolves.
  const density = localStorage.getItem('bs-density')
  root.setAttribute(
    'data-density',
    density === 'compact' ? 'compact' : 'comfortable'
  )

  const reduceMotion = localStorage.getItem('bs-reduce-motion') === 'true'
  root.setAttribute('data-reduce-motion', reduceMotion ? 'true' : 'false')
}
