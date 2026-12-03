import { useUiStore } from '@/stores/uiStore'
import { CheckCircle2, Info, AlertTriangle, XCircle, X } from './icons'

const ICONS: Record<string, typeof Info> = {
  info: Info,
  success: CheckCircle2,
  warning: AlertTriangle,
  error: XCircle,
}

/** 全局 Toast 容器：挂在根组件下即可，通过 useUiStore().pushToast 触发 */
export default function ToastHost() {
  const { toasts, dismissToast } = useUiStore()
  if (toasts.length === 0) return null
  return (
    <div className="toast-stack" aria-live="polite">
      {toasts.map((t) => {
        const Icon = ICONS[t.kind] ?? Info
        return (
          <div key={t.id} className={`toast ${t.kind}${t.leaving ? ' leaving' : ''}`}>
            <Icon size={16} style={{ flex: 'none', marginTop: 1 }} />
            <span style={{ flex: 1 }}>{t.message}</span>
            <button
              type="button"
              aria-label="关闭提示"
              onClick={() => dismissToast(t.id)}
              style={{ flex: 'none' }}
            >
              <X size={14} />
            </button>
          </div>
        )
      })}
    </div>
  )
}
