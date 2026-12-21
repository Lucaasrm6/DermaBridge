import type {Profile} from '../lib/data'

// localStorage keys are kept from earlier versions so updates preserve user data.
export const keys = {
  profile: 'db-profile',
  accessible: 'db-access',
  theme: 'db-theme',
  legacyTasks: 'db-tasks',
  legacyV1: 'dermabridge.v1',
  shared: 'derma-shared',
} as const

export type ThemeMode = 'light' | 'dark'

export function readProfile(): Profile | null {
  const raw = localStorage.getItem(keys.profile)
  if (!raw) return null
  const value = JSON.parse(raw)
  return value && typeof value.name === 'string' ? (value as Profile) : null
}

export function readAccessible() {
  return localStorage.getItem(keys.accessible) === 'true'
}

export function readTheme(): ThemeMode {
  const saved = localStorage.getItem(keys.theme)
  if (saved === 'dark' || saved === 'light') return saved
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export function applyTheme(theme: ThemeMode) {
  document.documentElement.dataset.theme = theme
}

/** Returns false when the browser refuses to save (quota or private mode). */
export function writeJson(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}
