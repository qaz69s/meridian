/**
 * 通用 WebSocket 订阅 hook：
 * - 非演示模式下，建立真实连接（自动重连）
 * - 演示模式下，用定时器产生模拟数据，接口与真实订阅一致，方便页面复用同一套渲染逻辑
 *
 * 每次调用本 hook 只建立一条底层连接（无论是真实 WS 还是演示定时器）。
 * 通过 `onData` 回调（而非仅 state）获取每一条消息，适合日志、连接列表等
 * 需要在本地累积/去重的场景；同时也返回 `lastMessage` 方便只关心最新值的场景。
 */
import { useEffect, useRef, useState } from 'react'
import { connectWs, type WsStatus } from '@/api/ws'
import { useServerStore } from '@/stores/serverStore'

export interface UseWsSubscriptionOptions<T> {
  path: string
  query?: Record<string, string>
  /** 演示模式下，多久触发一次模拟数据（毫秒） */
  demoIntervalMs?: number
  /** 演示模式下生成一条模拟数据 */
  demoGenerator?: () => T
  /** 是否启用（例如暂停时可以停止处理新消息，但不断开底层连接） */
  enabled?: boolean
  /** 每条消息到达时触发（在 enabled=false 时也会收到，由调用方决定是否处理） */
  onData?: (data: T) => void
}

export function useWsSubscription<T>({
  path,
  query,
  demoIntervalMs = 1000,
  demoGenerator,
  enabled = true,
  onData,
}: UseWsSubscriptionOptions<T>) {
  const { config, demoMode } = useServerStore()
  const [status, setStatus] = useState<WsStatus>('idle')
  const [lastMessage, setLastMessage] = useState<T | null>(null)
  const onDataRef = useRef(onData)
  onDataRef.current = onData
  const demoGeneratorRef = useRef(demoGenerator)
  demoGeneratorRef.current = demoGenerator
  const queryKey = JSON.stringify(query ?? {})

  useEffect(() => {
    if (!enabled) {
      setStatus('idle')
      return
    }

    if (demoMode) {
      setStatus('open')
      if (!demoGeneratorRef.current) return
      const tick = () => {
        const generator = demoGeneratorRef.current
        if (!generator) return
        const data = generator()
        setLastMessage(data)
        onDataRef.current?.(data)
      }
      // 先立即推一帧，页面不必空等一个周期；连接列表再补一帧让速率差分立刻有值
      tick()
      const warm = setTimeout(tick, 400)
      const timer = setInterval(tick, demoIntervalMs)
      return () => {
        clearTimeout(warm)
        clearInterval(timer)
      }
    }

    if (!config.baseUrl) {
      setStatus('idle')
      return
    }

    const controller = connectWs<T>(
      config.baseUrl,
      path,
      config.secret,
      {
        onMessage: (data) => {
          setLastMessage(data)
          onDataRef.current?.(data)
        },
        onStatusChange: setStatus,
      },
      query
    )

    return () => controller.close()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config.baseUrl, config.secret, demoMode, path, queryKey, enabled, demoIntervalMs])

  return { status, lastMessage }
}
