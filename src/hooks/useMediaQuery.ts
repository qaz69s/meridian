import { useSyncExternalStore } from 'react'

/** 订阅媒体查询；用于只渲染一套布局（桌面或移动），而不是两套都渲染再用 CSS 隐藏。 */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia(query)
      mq.addEventListener('change', cb)
      return () => mq.removeEventListener('change', cb)
    },
    () => window.matchMedia(query).matches,
    () => false
  )
}
