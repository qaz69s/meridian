import { create } from 'zustand'
import { uid } from '@/utils/format'

export type ToastKind = 'info' | 'success' | 'error' | 'warning'

export interface ToastItem {
  id: string
  kind: ToastKind
  message: string
  /** 正在播放离场动画 */
  leaving?: boolean
}

interface UiStoreState {
  toasts: ToastItem[]
  pushToast: (message: string, kind?: ToastKind) => void
  dismissToast: (id: string) => void
}

export const useUiStore = create<UiStoreState>((set, get) => ({
  toasts: [],
  pushToast: (message, kind = 'info') => {
    const id = uid()
    set((s) => ({ toasts: [...s.toasts, { id, kind, message }] }))
    setTimeout(() => get().dismissToast(id), 3600)
  },
  dismissToast: (id) => {
    // 先标记离场，播放 200ms 退出动画后再移除
    set((s) => ({ toasts: s.toasts.map((t) => (t.id === id ? { ...t, leaving: true } : t)) }))
    setTimeout(() => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })), 200)
  },
}))
