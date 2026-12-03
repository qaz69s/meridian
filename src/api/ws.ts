/**
 * 通用 WebSocket 封装：自动拼接 token、断线自动重连（带指数退避）、JSON 解析。
 * 具体的订阅 hook（useTraffic / useMemoryUsage / useConnectionsWs / useLogsWs）
 * 建立在这个封装之上，见 src/hooks。
 */
import { toWsUrl } from '@/stores/serverStore'

/** 派发此事件可让所有实时连接立即重连 */
export const WS_RECONNECT_EVENT = 'meridian:ws-reconnect'

export type WsStatus = 'idle' | 'connecting' | 'open' | 'closed' | 'error'

export interface WsHandlers<T> {
  onMessage: (data: T) => void
  onStatusChange?: (status: WsStatus) => void
}

export interface WsController {
  close: () => void
}

/**
 * 建立一个自动重连的 WebSocket 连接。
 * @param baseUrl   http(s) 形式的控制器地址（会自动转换为 ws(s)）
 * @param path      例如 "/traffic"、"/logs"
 * @param secret    密钥，会作为 ?token= 查询参数附加
 * @param query     额外查询参数（例如 /logs?level=info 的 level）
 */
export function connectWs<T = unknown>(
  baseUrl: string,
  path: string,
  secret: string,
  handlers: WsHandlers<T>,
  query: Record<string, string> = {}
): WsController {
  let ws: WebSocket | null = null
  let closedByUser = false
  let retryCount = 0
  let retryTimer: ReturnType<typeof setTimeout> | null = null

  const base = toWsUrl(baseUrl)

  function buildUrl(): string {
    const params = new URLSearchParams(query)
    if (secret) params.set('token', secret)
    const qs = params.toString()
    return `${base}${path}${qs ? `?${qs}` : ''}`
  }

  function scheduleReconnect() {
    if (closedByUser) return
    retryCount += 1
    const delay = Math.min(1000 * 2 ** Math.min(retryCount, 5), 20000)
    retryTimer = setTimeout(connect, delay)
  }

  function connect() {
    if (closedByUser || !base) return
    handlers.onStatusChange?.('connecting')
    let socket: WebSocket
    try {
      socket = new WebSocket(buildUrl())
    } catch {
      handlers.onStatusChange?.('error')
      scheduleReconnect()
      return
    }
    ws = socket

    socket.onopen = () => {
      retryCount = 0
      handlers.onStatusChange?.('open')
    }
    socket.onmessage = (ev) => {
      try {
        const data = JSON.parse(ev.data) as T
        handlers.onMessage(data)
      } catch {
        /* 忽略无法解析的消息帧 */
      }
    }
    socket.onerror = () => {
      handlers.onStatusChange?.('error')
    }
    socket.onclose = () => {
      handlers.onStatusChange?.('closed')
      if (!closedByUser) scheduleReconnect()
    }
  }

  /**
   * 立即重连：手机锁屏/切后台后连接常被系统掐断，回到前台、网络恢复或用户点「重试」时
   * 不必等完退避时间，马上重连。
   */
  function reconnectNow() {
    if (closedByUser) return
    if (ws && (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING)) return
    if (retryTimer) clearTimeout(retryTimer)
    retryCount = 0
    connect()
  }
  const onVisible = () => document.visibilityState === 'visible' && reconnectNow()
  window.addEventListener('online', reconnectNow)
  window.addEventListener(WS_RECONNECT_EVENT, reconnectNow)
  document.addEventListener('visibilitychange', onVisible)

  connect()

  return {
    close: () => {
      closedByUser = true
      window.removeEventListener('online', reconnectNow)
      window.removeEventListener(WS_RECONNECT_EVENT, reconnectNow)
      document.removeEventListener('visibilitychange', onVisible)
      if (retryTimer) clearTimeout(retryTimer)
      if (ws) {
        try {
          ws.onopen = null
          ws.onmessage = null
          ws.onerror = null
          ws.onclose = null
          ws.close()
        } catch {
          /* ignore */
        }
      }
    },
  }
}
