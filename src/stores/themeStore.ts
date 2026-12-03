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

const THEME_COLOR = { light: '#eef3fb', dark: '#0c0e13' } as const

/**
 * 同步把主题写到 <html> 上（类名、color-scheme、地址栏颜色）。
 * 必须同步执行：View Transitions 在回调返回后立刻拍「新画面」快照，
 * 如果等 React 渲染 / useEffect 再改类名，快照里还是旧主题，动画播完才突然变色 —— 这就是之前的闪烁。
 */
export function applyThemeToDom(effective: 'light' | 'dark') {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  root.classList.toggle('theme-dark', effective === 'dark')
  root.classList.toggle('theme-light', effective === 'light')
  root.style.colorScheme = effective
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLOR[effective])
}

interface ThemeStoreState {
  mode: ThemeMode
  effective: 'light' | 'dark'
  setMode: (mode: ThemeMode) => void
  syncFromSystem: () => void
}

const initialMode = loadTheme()
const initialEffective = resolveEffective(initialMode)
applyThemeToDom(initialEffective)

export const useThemeStore = create<ThemeStoreState>((set, get) => ({
  mode: initialMode,
  effective: initialEffective,
  setMode: (mode) => {
    try {
      localStorage.setItem(THEME_KEY, mode)
    } catch {
      /* ignore */
    }
    const effective = resolveEffective(mode)
    applyThemeToDom(effective)
    set({ mode, effective })
  },
  syncFromSystem: () => {
    const { mode } = get()
    if (mode === 'auto') {
      const effective = resolveEffective('auto')
      applyThemeToDom(effective)
      set({ effective })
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
