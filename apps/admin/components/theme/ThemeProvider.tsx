'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'

const THEME_KEY = 'zc_theme'
const DARK = 'dark' as const
const LIGHT = 'light' as const
type Theme = typeof DARK | typeof LIGHT

interface ThemeContextType {
  theme: Theme
  toggleTheme: () => void
}

const ThemeContext = createContext<ThemeContextType | null>(null)

// ─────────────────────────────────────────────
// Inline script injected into <head> via layout
// to set data-theme BEFORE first paint.
// This prevents the white flash on dark mode.
// ─────────────────────────────────────────────
export const themeScript = `(function(){
  try {
    var t = localStorage.getItem('zc_theme');
    var theme = (t === 'light') ? 'light' : 'dark';
    document.documentElement.dataset.theme = theme;
  } catch(e) {
    document.documentElement.dataset.theme = 'dark';
  }
})();`

export function ThemeProvider({ children }: { children: ReactNode }) {
  // Start with undefined — read from DOM after mount
  // This prevents hydration mismatch
  const [theme, setTheme] = useState<Theme>(DARK)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    // Read the theme that was already applied by the inline script
    const applied = document.documentElement.dataset.theme as Theme
    const resolved: Theme = applied === LIGHT ? LIGHT : DARK
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTheme(resolved)
    setMounted(true)
  }, [])

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next: Theme = prev === DARK ? LIGHT : DARK
      try {
        localStorage.setItem(THEME_KEY, next)
      } catch (_) {}
      document.documentElement.dataset.theme = next
      return next
    })
  }, [])

  // Don't render toggle UI until mounted (avoids hydration mismatch)
  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme(): ThemeContextType {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider')
  return ctx
}
