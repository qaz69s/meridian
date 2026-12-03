/**
 * 日志：订阅由 LiveDataBridge 维持，日志缓冲（最多 500 条）、级别、暂停状态都在全局缓存里，
 * 离开日志页再回来，之前的日志和设置都还在。
 */
import { useLiveStore } from '@/stores/liveStore'

export function useLogs() {
  const logs = useLiveStore((s) => s.logs)
  const level = useLiveStore((s) => s.logLevel)
  const paused = useLiveStore((s) => s.logsPaused)
  const setLevel = useLiveStore((s) => s.setLogLevel)
  const setPaused = useLiveStore((s) => s.setLogsPaused)
  const clear = useLiveStore((s) => s.clearLogs)
  return { logs, level, paused, setLevel, setPaused, clear }
}
