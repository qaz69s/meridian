import { useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from 'react'

/**
 * 滑块指示器：测量容器内「当前激活项」的位置尺寸，返回一个绝对定位元素的样式，
 * 切换选中项时滑块平滑移动过去（分段选择器、标签页下划线、侧栏与底栏导航共用）。
 * 首次测量不带过渡，避免页面一打开滑块从左上角飞进来。
 */
export function useSlidingIndicator(
  containerRef: RefObject<HTMLElement>,
  activeSelector: string,
  deps: unknown[]
): CSSProperties {
  const [style, setStyle] = useState<CSSProperties>({ opacity: 0 })
  const readyRef = useRef(false)

  useLayoutEffect(() => {
    const container = containerRef.current
    if (!container) return
    const measure = () => {
      const el = container.querySelector<HTMLElement>(activeSelector)
      if (!el) {
        setStyle((s) => ({ ...s, opacity: 0 }))
        return
      }
      const c = container.getBoundingClientRect()
      const r = el.getBoundingClientRect()
      setStyle({
        opacity: 1,
        width: r.width,
        height: r.height,
        transform: `translate(${r.left - c.left + container.scrollLeft}px, ${r.top - c.top + container.scrollTop}px)`,
        transition: readyRef.current ? undefined : 'none',
      })
      if (!readyRef.current) requestAnimationFrame(() => (readyRef.current = true))
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(container)
    return () => ro.disconnect()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [containerRef, activeSelector, ...deps])

  return style
}
