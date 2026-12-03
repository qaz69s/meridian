/** 速率/容量/时间格式化工具 */

/** 将字节/秒格式化为 B/s、KB/s、MB/s、GB/s */
export function formatRate(bytesPerSec: number): { value: string; unit: string } {
  const v = Math.max(0, Number.isFinite(bytesPerSec) ? bytesPerSec : 0)
  if (v < 1024) return { value: v.toFixed(0), unit: 'B/s' }
  if (v < 1024 * 1024) return { value: (v / 1024).toFixed(1), unit: 'KB/s' }
  if (v < 1024 * 1024 * 1024) return { value: (v / 1024 / 1024).toFixed(2), unit: 'MB/s' }
  return { value: (v / 1024 / 1024 / 1024).toFixed(2), unit: 'GB/s' }
}

/** 将字节数格式化为 B、KB、MB、GB、TB（用于累计流量/内存） */
export function formatBytes(bytes: number): string {
  const v = Math.max(0, Number.isFinite(bytes) ? bytes : 0)
  const units = ['B', 'KB', 'MB', 'GB', 'TB']
  let i = 0
  let n = v
  while (n >= 1024 && i < units.length - 1) {
    n /= 1024
    i++
  }
  return `${i === 0 ? n.toFixed(0) : n.toFixed(2)} ${units[i]}`
}

/** 毫秒延迟 -> 颜色分级：绿色(快) / 黄色(一般) / 红色(慢) / 灰色(超时或未知) */
export function delayLevel(delay: number | undefined | null): 'fast' | 'mid' | 'slow' | 'timeout' | 'unknown' {
  if (delay == null || !Number.isFinite(delay)) return 'unknown'
  if (delay <= 0) return 'timeout'
  if (delay < 200) return 'fast'
  if (delay < 500) return 'mid'
  return 'slow'
}

export function formatDelay(delay: number | undefined | null): string {
  if (delay == null || !Number.isFinite(delay)) return '--'
  if (delay <= 0) return '超时'
  return `${Math.round(delay)} ms`
}

/** 秒数格式化为 "N天H时" 之类的运行时长 */
export function formatUptime(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds))
  const d = Math.floor(s / 86400)
  const h = Math.floor((s % 86400) / 3600)
  const m = Math.floor((s % 3600) / 60)
  if (d > 0) return `${d}天${h}时`
  if (h > 0) return `${h}时${m}分`
  return `${m}分`
}

/** 简单日期时间格式化（本地时区） */
export function formatTime(ts: number | string | undefined): string {
  if (!ts) return '--'
  const d = typeof ts === 'number' ? new Date(ts) : new Date(ts)
  if (Number.isNaN(d.getTime())) return '--'
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}

/** 生成一个足够唯一的本地 id（无需依赖第三方库） */
export function uid(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`
}

/** 简单防抖 */
export function debounce<A extends unknown[]>(fn: (...args: A) => void, wait: number) {
  let timer: ReturnType<typeof setTimeout> | null = null
  return (...args: A) => {
    if (timer) clearTimeout(timer)
    timer = setTimeout(() => fn(...args), wait)
  }
}
