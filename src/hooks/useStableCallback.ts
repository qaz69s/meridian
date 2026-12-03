import { useLayoutEffect, useRef, useState } from 'react'

/** 引用稳定、但总是调用最新闭包的回调（配合 memo 子组件，避免整列表重绘） */
export function useStableCallback<A extends unknown[], R>(fn: (...args: A) => R): (...args: A) => R {
  const ref = useRef(fn)
  useLayoutEffect(() => {
    ref.current = fn
  })
  const [stable] = useState(() => (...args: A) => ref.current(...args))
  return stable
}
