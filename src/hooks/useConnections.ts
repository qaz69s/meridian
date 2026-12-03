/** 实时连接列表与连接级速率（读取 LiveDataBridge 写入的缓存） */
import { useLiveStore } from '@/stores/liveStore'

export function useConnections() {
  const connections = useLiveStore((s) => s.connections)
  const downloadTotal = useLiveStore((s) => s.downloadTotal)
  const uploadTotal = useLiveStore((s) => s.uploadTotal)
  const rates = useLiveStore((s) => s.rates)
  return { connections, downloadTotal, uploadTotal, rates }
}
