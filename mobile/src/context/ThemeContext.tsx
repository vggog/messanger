import AsyncStorage from '@react-native-async-storage/async-storage'
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { useColorScheme } from 'react-native'
import { palettes, type Palette, type Scheme } from '../theme'

const STORAGE_KEY = 'messenger.theme'

interface ThemeContextValue {
  scheme: Scheme
  colors: Palette
  toggleTheme: () => void
}

const ThemeContext = createContext<ThemeContextValue | null>(null)

/** Follows the system theme until the user picks one — same behaviour as web and desktop. */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme()
  const [chosen, setChosen] = useState<Scheme | null>(null)

  useEffect(() => {
    void AsyncStorage.getItem(STORAGE_KEY).then((value) => {
      if (value === 'dark' || value === 'light') setChosen(value)
    })
  }, [])

  const scheme: Scheme = chosen ?? (system === 'light' ? 'light' : 'dark')

  const toggleTheme = useCallback(() => {
    const next: Scheme = scheme === 'dark' ? 'light' : 'dark'
    setChosen(next)
    void AsyncStorage.setItem(STORAGE_KEY, next)
  }, [scheme])

  const value = useMemo(() => ({ scheme, colors: palettes[scheme], toggleTheme }), [scheme, toggleTheme])

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useTheme() {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error('useTheme outside ThemeProvider')
  return ctx
}

/**
 * Theme-aware styles: `factory` is `(colors, scheme) => StyleSheet.create({...})`,
 * it reruns only when the theme changes. Define the factory at module level.
 */
export function useStyles<T>(factory: (colors: Palette, scheme: Scheme) => T): T {
  const { colors, scheme } = useTheme()
  return useMemo(() => factory(colors, scheme), [colors, scheme, factory])
}
