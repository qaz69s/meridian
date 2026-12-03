import { createPortal } from 'react-dom'
import { useEffect, type ReactNode } from 'react'
import { useLeaving } from './presenceContext'
import { useBackClose } from '@/hooks/useBackClose'

interface ConfirmModalProps {
  title: string
  description?: ReactNode
  confirmLabel?: string
  cancelLabel?: string
  danger?: boolean
  pending?: boolean
  onConfirm: () => void
  onCancel: () => void
  children?: ReactNode
}

/** 通用确认弹窗；危险操作（重启核心、重载配置等）用 danger=true 高亮确认按钮 */
export default function ConfirmModal({
  title,
  description,
  confirmLabel = '确认',
  cancelLabel = '取消',
  danger,
  pending,
  onConfirm,
  onCancel,
  children,
}: ConfirmModalProps) {
  const leaving = useLeaving()
  useBackClose(!leaving, onCancel)
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onCancel()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onCancel])

  return createPortal(
    <div className={`modal-mask${leaving ? ' leaving' : ''}`} onMouseDown={(e) => e.target === e.currentTarget && onCancel()}>
      <div className="modal-box" role="dialog" aria-modal="true" aria-label={title}>
        <h2>{title}</h2>
        {description && <div className="modal-desc">{description}</div>}
        {children}
        <div className="modal-actions">
          <button type="button" className="pill-btn tap" onClick={onCancel} disabled={pending}>
            {cancelLabel}
          </button>
          <button
            type="button"
            className={`pill-btn tap ${danger ? 'danger' : 'primary'}`}
            onClick={onConfirm}
            disabled={pending}
          >
            {pending ? '处理中…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body
  )
}
