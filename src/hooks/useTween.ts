import { useEffect, useRef, useState } from 'react'
import { easeOutCubic, prefersReducedMotion } from '@/lib/motion'

/**
 * 数字补间：目标值变化时，用 requestAnimationFrame 在 duration 内平滑过渡，
 * 用于速率、连接数、流量等每秒跳动的数字，避免「闪跳」。
 */
export function useTween(target: number, duration = 600): number {
  const [value, setValue] = useState(target)
  const fromRef = useRef(target)
  const valueRef = useRef(target)
  valueRef.current = value

  useEffect(() => {
    if (!Number.isFinite(target)) return
    if (prefersReducedMotion() || document.hidden) {
      setValue(target)
      return
    }
    fromRef.current = valueRef.current
    const from = fromRef.current
    if (from === target) return
    const start = performance.now()
    let raf = 0
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration)
      setValue(from + (target - from) * easeOutCubic(t))
      if (t < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [target, duration])

  return value
}
