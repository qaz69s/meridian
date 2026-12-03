import { useEffect, useRef } from 'react'

/**
 * 让弹窗/抽屉响应手机的「返回」手势/按键：打开时压入一条历史记录，
 * 按返回时只关闭最上层的弹层，而不是退出当前页面。
 * 用界面按钮关闭时，自动把这条历史记录退掉，避免多按一次返回。
 */
interface Entry {
  byBack: boolean
  close: () => void
}

const stack: Entry[] = []
let ignorePops = 0
let listening = false

function onPop() {
  if (ignorePops > 0) {
    ignorePops -= 1
    return
  }
  const top = stack.pop()
  if (top) {
    top.byBack = true
    top.close()
  }
}

export function useBackClose(open: boolean, onClose: () => void) {
  const closeRef = useRef(onClose)
  closeRef.current = onClose

  useEffect(() => {
    if (!open) return
    if (!listening) {
      window.addEventListener('popstate', onPop)
      listening = true
    }
    const entry: Entry = { byBack: false, close: () => closeRef.current() }
    stack.push(entry)
    // 保留路由库自己的 state（含索引），只额外打个标记
    history.pushState({ ...(history.state ?? {}), overlay: true }, '')
    return () => {
      const i = stack.indexOf(entry)
      if (i >= 0) stack.splice(i, 1)
      // 用按钮关闭、且当前仍停在我们压入的那条记录上 → 退回去
      if (!entry.byBack && (history.state as { overlay?: boolean } | null)?.overlay) {
        ignorePops += 1
        history.back()
      }
    }
  }, [open])
}

/** 弹层内的导航链接应「替换」掉弹层那条历史记录，返回时不会回到弹层 */
export function overlayOnTop(): boolean {
  return Boolean((history.state as { overlay?: boolean } | null)?.overlay)
}
