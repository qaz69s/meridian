/** 实时内存占用（读取 LiveDataBridge 写入的缓存） */
import { useLiveStore } from '@/stores/liveStore'

export function useMemoryUsage() {
  return useLiveStore((s) => s.memory)
}
