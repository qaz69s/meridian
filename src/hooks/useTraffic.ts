/** 实时速率（读取 LiveDataBridge 写入的缓存） */
import { useLiveStore } from '@/stores/liveStore'

export { TRAFFIC_HISTORY_LEN } from '@/stores/liveStore'

const ZERO = { up: 0, down: 0 }

export function useTraffic() {
  const history = useLiveStore((s) => s.traffic)
  return { current: history[history.length - 1] ?? ZERO, history }
}
