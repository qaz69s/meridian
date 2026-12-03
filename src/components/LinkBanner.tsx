import { useEffect, useRef, useState } from 'react'
import { useLiveStore } from '@/stores/liveStore'
import { useUiStore } from '@/stores/uiStore'
import { WS_RECONNECT_EVENT } from '@/api/ws'
import Presence from './Presence'
import { useLeaving } from './presenceContext'
import { Loader2, WifiOff } from './icons'

/**
 * 实时通道断开提示：断开超过 1.2 秒才出现（避免一闪而过），恢复后提示「已重新连接」。
 */
export default function LinkBanner() {
  const link = useLiveStore((s) => s.link)
  const pushToast = useUiStore((s) => s.pushToast)
  const [show, setShow] = useState(false)
  const wasShown = useRef(false)

  useEffect(() => {
    if (link === 'down') {
      const t = setTimeout(() => {
        wasShown.current = true
        setShow(true)
      }, 1200)
      return () => clearTimeout(t)
    }
    setShow(false)
    if (link === 'open' && wasShown.current) {
      wasShown.current = false
      pushToast('已重新连接到内核', 'success')
    }
  }, [link, pushToast])

  return (
    <Presence when={show} exitMs={200}>
      <Banner />
    </Presence>
  )
}

function Banner() {
  const leaving = useLeaving()
  const [retrying, setRetrying] = useState(false)
  useEffect(() => {
    if (!retrying) return
    const t = setTimeout(() => setRetrying(false), 1500)
    return () => clearTimeout(t)
  }, [retrying])
  return (
    <div className={`link-banner${leaving ? ' leaving' : ''}`} role="status">
      <WifiOff size={15} />
      <span>连接已断开，正在重连…</span>
      <button
        type="button"
        className="tap"
        disabled={retrying}
        onClick={() => {
          setRetrying(true)
          window.dispatchEvent(new Event(WS_RECONNECT_EVENT))
        }}
      >
        {retrying ? <Loader2 size={14} className="spin" /> : '立即重试'}
      </button>
    </div>
  )
}
