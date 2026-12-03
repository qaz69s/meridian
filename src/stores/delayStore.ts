/**
 * 节点测速结果缓存：之前测速结果放在页面 state 里，切走再回来就没了。
 * 现在按「服务器地址」分桶存入 localStorage，15 分钟内有效。
 */
import { create } from 'zustand'

const KEY = 'mihomo-panel:delay-cache:v1'
const TTL = 15 * 60_000

type Bucket = Record<string, { d: number; t: number }>

function load(): Record<string, Bucket> {
  try {
    const all = JSON.parse(localStorage.getItem(KEY) || '{}') as Record<string, Bucket>
    const now = Date.now()
    for (const b of Object.values(all)) for (const [n, v] of Object.entries(b)) if (now - v.t > TTL) delete b[n]
    return all
  } catch {
    return {}
  }
}

let saveTimer: ReturnType<typeof setTimeout> | null = null

interface DelayState {
  buckets: Record<string, Bucket>
  setDelays: (server: string, delays: Record<string, number>) => void
}

export const useDelayStore = create<DelayState>((set, get) => ({
  buckets: load(),
  setDelays: (server, delays) => {
    const t = Date.now()
    const bucket = { ...(get().buckets[server] ?? {}) }
    for (const [n, d] of Object.entries(delays)) bucket[n] = { d, t }
    set((s) => ({ buckets: { ...s.buckets, [server]: bucket } }))
    if (!saveTimer)
      saveTimer = setTimeout(() => {
        saveTimer = null
        try {
          localStorage.setItem(KEY, JSON.stringify(get().buckets))
        } catch {
          /* ignore */
        }
      }, 500)
  },
}))

const EMPTY: Bucket = {}
/** 读取当前服务器的测速缓存（演示模式单独一个桶） */
export function useDelayBucket(server: string): Bucket {
  return useDelayStore((s) => s.buckets[server] ?? EMPTY)
}
