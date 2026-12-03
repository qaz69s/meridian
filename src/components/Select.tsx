import { useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ChevronDown, Check, X } from './icons'
import Presence from './Presence'
import { useBackClose } from '@/hooks/useBackClose'
import { useLeaving } from './presenceContext'
import { useMediaQuery } from '@/hooks/useMediaQuery'

export interface SelectOption {
  value: string
  label: string
}

interface SelectProps {
  value: string
  options: SelectOption[]
  onChange: (value: string) => void
  placeholder?: string
  'aria-label'?: string
  /** 移动端抽屉标题 */
  title?: string
}

/**
 * 自定义下拉框，替代系统原生 select（原生下拉在 Android 暗色下是白底弹窗，和面板风格割裂）。
 * 桌面端：按钮下方弹出列表；移动端：底部抽屉。支持 Esc、点外部关闭、方向键选择。
 */
export default function Select({ value, options, onChange, placeholder = '请选择', title, ...rest }: SelectProps) {
  const [open, setOpen] = useState(false)
  const isMobile = useMediaQuery('(max-width: 900px)')
  const wrapRef = useRef<HTMLDivElement>(null)
  const listId = useId()
  const current = options.find((o) => o.value === value)
  const disabled = options.length === 0

  useEffect(() => {
    if (!open || isMobile) return
    const onDown = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [open, isMobile])

  const pick = (v: string) => {
    onChange(v)
    setOpen(false)
  }

  return (
    <div className={`xselect${open ? ' open' : ''}`} ref={wrapRef}>
      <button
        type="button"
        className="xselect-btn"
        aria-label={rest['aria-label']}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        disabled={disabled}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={(e) => {
          if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
          e.preventDefault()
          const i = options.findIndex((o) => o.value === value)
          const next = options[(i + (e.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length]
          if (next) onChange(next.value)
        }}
      >
        <span className="xselect-val">{current?.label ?? placeholder}</span>
        <ChevronDown size={16} className="xselect-chev" />
      </button>

      {!isMobile && (
        <Presence when={open} exitMs={140}>
          <OptionList id={listId} options={options} value={value} onPick={pick} onClose={() => setOpen(false)} />
        </Presence>
      )}
      {isMobile && (
        <Presence when={open} exitMs={220}>
          <SheetList
            id={listId}
            title={title ?? rest['aria-label'] ?? ''}
            options={options}
            value={value}
            onPick={pick}
            onClose={() => setOpen(false)}
          />
        </Presence>
      )}
    </div>
  )
}

interface ListProps {
  id: string
  options: SelectOption[]
  value: string
  onPick: (v: string) => void
  onClose: () => void
}

function useEscape(onClose: () => void) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
}

function Options({ id, options, value, onPick }: Omit<ListProps, 'onClose'>) {
  const activeRef = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: 'nearest' })
  }, [])
  return (
    <div className="xselect-options" role="listbox" id={id}>
      {options.map((o) => (
        <button
          type="button"
          role="option"
          aria-selected={o.value === value}
          key={o.value}
          ref={o.value === value ? activeRef : undefined}
          className={o.value === value ? 'on' : ''}
          onClick={() => onPick(o.value)}
        >
          <span>{o.label}</span>
          {o.value === value && <Check size={15} />}
        </button>
      ))}
    </div>
  )
}

function OptionList(props: ListProps) {
  const leaving = useLeaving()
  useEscape(props.onClose)
  return (
    <div className={`xselect-pop${leaving ? ' leaving' : ''}`}>
      <Options {...props} />
    </div>
  )
}

function SheetList({ title, ...props }: ListProps & { title: string }) {
  const leaving = useLeaving()
  useBackClose(!leaving, props.onClose)
  useEscape(props.onClose)
  // 挂到 body：卡片带 backdrop-filter，会让内部 position:fixed 被限制在卡片里
  return createPortal(
    <div
      className={`modal-mask sheet-mask${leaving ? ' leaving' : ''}`}
      onMouseDown={(e) => e.target === e.currentTarget && props.onClose()}
    >
      <div className="modal-box sheet">
        <div className="sheet-grip" aria-hidden="true" />
        <div className="sheet-head">
          <h2>{title}</h2>
          <button type="button" className="tap" aria-label="关闭" onClick={props.onClose}>
            <X size={18} />
          </button>
        </div>
        <Options {...props} />
      </div>
    </div>,
    document.body
  )
}
