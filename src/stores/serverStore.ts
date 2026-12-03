import { create } from 'zustand'
import type { ServerConfig } from '@/types/mihomo'

const STORAGE_KEY = 'mihomo-panel:server-config'
const DEMO_KEY = 'mihomo-panel:demo-mode'

function loadConfig(): ServerConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return { baseUrl: '', secret: '' }
    const parsed = JSON.parse(raw)
    return {
      baseUrl: typeof parsed?.baseUrl === 'string' ? parsed.baseUrl : '',
      secret: typeof parsed?.secret === 'string' ? parsed.secret : '',
    }
  } catch {
    return { baseUrl: '', secret: '' }
  }
}

function loadDemo(): boolean {
  try {
    return localStorage.getItem(DEMO_KEY) === '1'
  } catch {
    return false
  }
}

interface ServerStoreState {
  config: ServerConfig
  demoMode: boolean
  /** 是否已经完成过首次设置引导（用于决定是否弹出连接向导） */
  hasConfigured: boolean
  setConfig: (config: ServerConfig) => void
  setDemoMode: (on: boolean) => void
}

export const useServerStore = create<ServerStoreState>((set, get) => ({
  config: loadConfig(),
  demoMode: loadDemo(),
  hasConfigured: !!loadConfig().baseUrl || loadDemo(),
  setConfig: (config) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(config))
    } catch {
      /* 忽略存储异常（例如隐私模式下禁用了 localStorage） */
    }
    set({ config, hasConfigured: true })
  },
  setDemoMode: (on) => {
    try {
      localStorage.setItem(DEMO_KEY, on ? '1' : '0')
    } catch {
      /* ignore */
    }
    set({ demoMode: on, hasConfigured: on || !!get().config.baseUrl })
  },
}))

/** 规范化 baseUrl：去掉末尾斜杠 */
export function normalizeBaseUrl(url: string): string {
  return url.trim().replace(/\/+$/, '')
}

/** 把 http(s) 的 baseUrl 转换成 ws(s) */
export function toWsUrl(baseUrl: string): string {
  const normalized = normalizeBaseUrl(baseUrl)
  if (normalized.startsWith('https://')) return 'wss://' + normalized.slice('https://'.length)
  if (normalized.startsWith('http://')) return 'ws://' + normalized.slice('http://'.length)
  return normalized
}
