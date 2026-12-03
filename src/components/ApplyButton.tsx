interface ApplyButtonProps {
  dirty: boolean
  pending?: boolean
  onClick: () => void
  label?: string
}

/** 灰色胶囊「应用」按钮：只有点击才真正提交变更 */
export default function ApplyButton({ dirty, pending, onClick, label = '应用' }: ApplyButtonProps) {
  return (
    <button
      type="button"
      className={`apply-btn${dirty ? ' dirty' : ''}`}
      disabled={!dirty || pending}
      onClick={onClick}
    >
      {pending ? '应用中…' : label}
    </button>
  )
}
