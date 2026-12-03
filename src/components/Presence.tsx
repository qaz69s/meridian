import { useEffect, useRef, useState, type ReactNode } from 'react'
import { LeavingContext } from './presenceContext'

/**
 * 离场动画容器：when 变为 false 后，保留最后一次渲染的内容 exitMs 毫秒，
 * 期间子组件通过 useLeaving() 得到 true 并播放退出动画，然后再真正卸载。
 */
export default function Presence({ when, exitMs = 180, children }: { when: boolean; exitMs?: number; children: ReactNode }) {
  const [mounted, setMounted] = useState(when)
  const lastChildren = useRef(children)
  if (when) lastChildren.current = children

  useEffect(() => {
    if (when) {
      setMounted(true)
      return
    }
    const t = setTimeout(() => setMounted(false), exitMs)
    return () => clearTimeout(t)
  }, [when, exitMs])

  if (!when && !mounted) return null
  return <LeavingContext.Provider value={!when}>{when ? children : lastChildren.current}</LeavingContext.Provider>
}
