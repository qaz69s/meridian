import { useEffect, useRef } from 'react'
import { useWsSubscription } from '@/hooks/useWsSubscription'
import { useServerStore } from '@/stores/serverStore'
import { useLiveStore } from '@/stores/liveStore'
import { buildDemoConnections, randomDemoLog, randomTraffic } from '@/utils/demoData'
import { arr, num, obj, str } from '@/utils/safe'
import { uid } from '@/utils/format'
import type { ConnectionItem, ConnectionsSnapshot, LogItem, MemoryTick, TrafficTick } from '@/types/mihomo'

/**
 * 全局唯一的实时数据订阅点：/traffic、/connections、/memory、/logs 各一条连接，
 * 数据写入 useLiveStore 缓存，页面切换不再重连、不再丢数据。
 * 服务器地址或演示模式变化时清空缓存。
 */
export default function LiveDataBridge() {
  const { config, demoMode } = useServerStore()
  const s = useLiveStore.getState()
  const logLevel = useLiveStore((st) => st.logLevel)
  const lastDemo = useRef({ up: 60_000, down: 3_000_000 })

  useEffect(() => {
    useLiveStore.getState().reset()
  }, [config.baseUrl, demoMode])

  const { status: trafficStatus } = useWsSubscription<TrafficTick>({
    path: '/traffic',
    demoIntervalMs: 1000,
    demoGenerator: () => (lastDemo.current = randomTraffic(lastDemo.current.down, lastDemo.current.up)),
    onData: (d) => {
      const t = obj<TrafficTick>(d)
      s.pushTraffic({ up: num(t.up), down: num(t.down) })
    },
  })

  useWsSubscription<ConnectionsSnapshot>({
    path: '/connections',
    demoIntervalMs: 2000,
    demoGenerator: () => buildDemoConnections(20),
    onData: (d) => {
      const snap = obj<ConnectionsSnapshot>(d)
      s.setConnections(arr<ConnectionItem>(snap.connections), num(snap.downloadTotal), num(snap.uploadTotal))
    },
  })

  useWsSubscription<MemoryTick>({
    path: '/memory',
    demoIntervalMs: 2000,
    demoGenerator: () => ({ inuse: Math.floor(80 * 1024 * 1024 + Math.random() * 20 * 1024 * 1024), oslimit: 0 }),
    onData: (d) => {
      const m = obj<MemoryTick>(d)
      s.setMemory(num(m.inuse), num(m.oslimit))
    },
  })

  useWsSubscription<LogItem>({
    path: '/logs',
    query: logLevel ? { level: logLevel } : {},
    demoIntervalMs: 1500,
    demoGenerator: () => randomDemoLog(),
    onData: (d) =>
      s.pushLog({ id: uid(), time: Date.now(), type: str(d?.type, 'info'), payload: str(d?.payload) }),
  })

  // 把通道状态汇总到 store：连上过之后再断开记为 down，界面据此显示「正在重连」
  const everOpen = useRef(false)
  useEffect(() => {
    everOpen.current = false
  }, [config.baseUrl, demoMode])
  useEffect(() => {
    const st = useLiveStore.getState()
    if (trafficStatus === 'open') {
      everOpen.current = true
      st.setLink('open')
    } else if (trafficStatus === 'idle') {
      st.setLink('idle')
    } else {
      st.setLink(everOpen.current ? 'down' : 'connecting')
    }
  }, [trafficStatus])

  return null
}
