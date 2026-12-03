/** 动效公共工具：统一判断「减少动态效果」偏好，所有 JS 驱动的动画都要先问它。 */
export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
}

const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3)
export { easeOutCubic }

type ViewTransitionDoc = Document & {
  startViewTransition?: (cb: () => void) => { ready: Promise<void> }
}

/**
 * 主题切换的圆形扩散过渡（View Transitions API）。
 * 不支持的浏览器或开启了减少动态效果时直接切换，没有任何副作用。
 */
export function withThemeTransition(apply: () => void, origin?: { x: number; y: number }) {
  const doc = document as ViewTransitionDoc
  if (!doc.startViewTransition || prefersReducedMotion()) {
    apply()
    return
  }
  const x = origin?.x ?? window.innerWidth - 40
  const y = origin?.y ?? 40
  const r = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y))
  document.documentElement.classList.add('vt-theme')
  const vt = doc.startViewTransition(apply)
  vt.ready
    .then(() => {
      document.documentElement.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
        { duration: 520, easing: 'cubic-bezier(.2,.7,.2,1)', pseudoElement: '::view-transition-new(root)' }
      ).finished.finally(() => document.documentElement.classList.remove('vt-theme'))
    })
    .catch(() => document.documentElement.classList.remove('vt-theme'))
}
