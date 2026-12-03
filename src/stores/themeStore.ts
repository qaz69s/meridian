import { create } from 'zustand'
import type { ThemeMode } from '@/types/mihomo'

const THEME_KEY = 'mihomo-panel:theme-mode'

function loadTheme(): ThemeMode {
  try {
    const v = localStorage.getItem(THEME_KEY)
    if (v === 'light' || v === 'dark' || v === 'auto') return v
  } catch {
    /* ignore */
  }
  return 'auto'
}

function systemPrefersDark(): boolean {
  return typeof window !== 'undefined' && window.matchMedia
    ? window.matchMedia('(prefers-color-scheme: dark)').matches
    : false
}

function resolveEffective(mode: ThemeMode): 'light' | 'dark' {
  if (mode === 'auto') return systemPrefersDark() ? 'dark' : 'light'
  return mode
}

interface ThemeStoreState {
  mode: ThemeMode
  effective: 'light' | 'dark'
  setMode: (mode: ThemeMode) => void
  syncFromSystem: () => void
}

export const useThemeStore = create<ThemeStoreState>((set, get) => ({
  mode: loadTheme(),
  effective: resolveEffective(loadTheme()),
  setMode: (mode) => {
    try {
      localStorage.setItem(THEME_KEY, mode)
    } catch {
      /* ignore */
    }
    set({ mode, effective: resolveEffective(mode) })
  },
  syncFromSystem: () => {
    const { mode } = get()
    if (mode === 'auto') {
      set({ effective: resolveEffective('auto') })
    }
  },
}))

/** 在应用根组件中调用一次，监听系统主题变化 */
export function watchSystemTheme() {
  if (typeof window === 'undefined' || !window.matchMedia) return () => {}
  const mq = window.matchMedia('(prefers-color-scheme: dark)')
  const handler = () => useThemeStore.getState().syncFromSystem()
  mq.addEventListener('change', handler)
  return () => mq.removeEventListener('change', handler)
}
