import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useState,
} from 'react'
import { toast } from 'sonner'
import {
  DEFAULT_ME_PREFERENCES,
  type Density,
  useMePreferencesQuery,
  useUpdateMePreferencesMutation,
} from '@/modules/platform/me/api/preferences-queries'

type Theme = 'light' | 'dark' | 'system'

interface ThemeContextValue {
  theme: Theme
  setTheme: (theme: Theme) => void
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: 'light',
  setTheme: () => {},
})

function applyThemeClass(theme: Theme) {
  const root = window.document.documentElement
  root.classList.remove('light', 'dark')
  const resolved =
    theme === 'system'
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
        ? 'dark'
        : 'light'
      : theme
  root.classList.add(resolved)
}

/** Density + reduced-motion are expressed as data-attributes on <html>; globals.css
 *  keys spacing/animation off them. Mirrored to localStorage so `init-theme.ts`
 *  can paint them before React hydrates (see also that file). */
function applyAppearance(density: Density, reduceMotion: boolean) {
  const root = document.documentElement
  root.setAttribute('data-density', density)
  root.setAttribute('data-reduce-motion', reduceMotion ? 'true' : 'false')
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const { data: prefs } = useMePreferencesQuery()
  const updatePrefs = useUpdateMePreferencesMutation()

  // localStorage is only the pre-hydration cache so first paint isn't wrong;
  // the server preference becomes the source of truth as soon as it loads.
  const [theme, setThemeState] = useState<Theme>(
    () =>
      (localStorage.getItem('bs-theme') as Theme) ??
      DEFAULT_ME_PREFERENCES.theme
  )

  useEffect(() => {
    applyThemeClass(theme)
  }, [theme])

  // Adopt server preferences once they load (theme, density, reduce_motion).
  useEffect(() => {
    if (!prefs) return
    if (prefs.theme !== theme) {
      localStorage.setItem('bs-theme', prefs.theme)
      setThemeState(prefs.theme)
    }
    localStorage.setItem('bs-density', prefs.density)
    localStorage.setItem('bs-reduce-motion', String(prefs.reduce_motion))
    applyAppearance(prefs.density, prefs.reduce_motion)
  }, [prefs, theme])

  const setTheme = (next: Theme) => {
    const previous = theme
    // Optimistic: repaint immediately, then persist.
    localStorage.setItem('bs-theme', next)
    setThemeState(next)
    updatePrefs.mutate(
      { theme: next },
      {
        onError: () => {
          localStorage.setItem('bs-theme', previous)
          setThemeState(previous)
          toast.error('Could not save your theme — reverted.')
        },
      }
    )
  }

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme() {
  return useContext(ThemeContext)
}
