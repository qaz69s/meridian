/** 动效公共工具：统一判断「减少动态效果」偏好，所有 JS 驱动的动画都要先问它。 */
export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
}

const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3)
export { easeOutCubic }

import { flushSync } from 'react-dom'

type ViewTransitionDoc = Document & {
  startViewTransition?: (cb: () => void) => { ready: Promise<void>; finished: Promise<void> }
}

/** 换主题瞬间关闭所有 CSS 过渡，避免几十张卡片各自做颜色渐变（既卡又和圆形扩散打架） */
function freezeTransitions() {
  const root = document.documentElement
  root.classList.add('theme-switching')
  return () => {
    // 等两帧，确保新主题的样式已经生效后再恢复过渡
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove('theme-switching')))
  }
}

/**
 * 主题切换：以 origin 为圆心圆形扩散（View Transitions API）。
 * - apply 内的状态更新用 flushSync 同步提交，保证「新画面」快照里已经是新主题；
 * - 切换期间冻结 CSS 过渡；
 * - 不支持的浏览器或开启了减少动态效果时，直接无过渡切换。
 */
export function withThemeTransition(apply: () => void, origin?: { x: number; y: number }) {
  const doc = document as ViewTransitionDoc
  const unfreeze = freezeTransitions()
  if (!doc.startViewTransition || prefersReducedMotion()) {
    flushSync(apply)
    unfreeze()
    return
  }
  const x = origin?.x ?? window.innerWidth / 2
  const y = origin?.y ?? window.innerHeight / 2
  const r = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y))
  const root = document.documentElement
  root.classList.add('vt-theme')
  const vt = doc.startViewTransition(() => flushSync(apply))
  vt.ready
    .then(() => {
      root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
        { duration: 480, easing: 'cubic-bezier(.4,0,.2,1)', pseudoElement: '::view-transition-new(root)' }
      )
    })
    .catch(() => {})
  vt.finished.finally(() => {
    root.classList.remove('vt-theme')
    unfreeze()
  })
}
