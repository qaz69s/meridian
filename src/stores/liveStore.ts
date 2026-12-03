/**
 * 实时数据缓存（WebSocket 推送的数据）。
 *
 * 之前每个页面各自订阅 /traffic、/connections、/memory、/logs，切换页面就会
 * 断开重连、速率曲线清零、日志丢失，连接页首帧速率还是 0。
 * 现在由根组件里唯一的 <LiveDataBridge /> 持续订阅并写入这里，页面只读取缓存：
 * 切页面数据立即可见、曲线连续，同一路 WS 全局只建一条。
 */
import { create } from 'zustand'
import type { ConnectionItem, LogEntry } from '@/types/mihomo'

export const TRAFFIC_HISTORY_LEN = 50
export const MAX_LOGS = 500

export interface Rate {
  up: number
  down: number
}

export type LinkStatus = 'idle' | 'connecting' | 'open' | 'down'

interface LiveState {
  /** 实时通道状态（以 /traffic 为准）；down 表示曾连上后断开、正在重连 */
  link: LinkStatus
  setLink: (link: LinkStatus) => void
  traffic: Rate[]
  connections: ConnectionItem[]
  downloadTotal: number
  uploadTotal: number
  rates: Map<string, Rate>
  memory: { inuse: number; oslimit: number }
  logs: LogEntry[]
  logLevel: string
  logsPaused: boolean

  pushTraffic: (tick: Rate) => void
  setConnections: (list: ConnectionItem[], downloadTotal: number, uploadTotal: number) => void
  setMemory: (inuse: number, oslimit: number) => void
  pushLog: (entry: LogEntry) => void
  clearLogs: () => void
  setLogLevel: (level: string) => void
  setLogsPaused: (paused: boolean) => void
  reset: () => void
}

/* 连接级速率：mihomo 只给累计字节数，这里保留上一帧做差分 */
let prevConn = new Map<string, { up: number; down: number }>()
let prevConnAt = 0

const EMPTY_RATES = new Map<string, Rate>()

export const useLiveStore = create<LiveState>((set) => ({
  link: 'idle',
  setLink: (link) => set({ link }),
  traffic: [],
  connections: [],
  downloadTotal: 0,
  uploadTotal: 0,
  rates: EMPTY_RATES,
  memory: { inuse: 0, oslimit: 0 },
  logs: [],
  logLevel: '',
  logsPaused: false,

  pushTraffic: (tick) =>
    set((s) => ({ traffic: [...s.traffic.slice(-(TRAFFIC_HISTORY_LEN - 1)), tick] })),

  setConnections: (list, downloadTotal, uploadTotal) => {
    const now = Date.now()
    const dt = prevConnAt ? Math.max(0.3, (now - prevConnAt) / 1000) : 0
    prevConnAt = now
    const rates = new Map<string, Rate>()
    const next = new Map<string, { up: number; down: number }>()
    for (const c of list) {
      const up = Number(c.upload) || 0
      const down = Number(c.download) || 0
      const p = prevConn.get(c.id)
      rates.set(c.id, p && dt ? { up: Math.max(0, (up - p.up) / dt), down: Math.max(0, (down - p.down) / dt) } : { up: 0, down: 0 })
      next.set(c.id, { up, down })
    }
    prevConn = next
    set({ connections: list, downloadTotal, uploadTotal, rates })
  },

  setMemory: (inuse, oslimit) => set({ memory: { inuse, oslimit } }),

  pushLog: (entry) =>
    set((s) => {
      if (s.logsPaused) return s
      const logs = s.logs.length >= MAX_LOGS ? [...s.logs.slice(s.logs.length - MAX_LOGS + 1), entry] : [...s.logs, entry]
      return { logs }
    }),
  clearLogs: () => set({ logs: [] }),
  setLogLevel: (logLevel) => set({ logLevel }),
  setLogsPaused: (logsPaused) => set({ logsPaused }),

  reset: () => {
    prevConn = new Map()
    prevConnAt = 0
    set({ traffic: [], connections: [], downloadTotal: 0, uploadTotal: 0, rates: EMPTY_RATES, memory: { inuse: 0, oslimit: 0 }, logs: [] })
  },
}))
