import { useRef } from 'react'
import { useSlidingIndicator } from '@/hooks/useSlidingIndicator'

interface TabsProps<T extends string> {
  value: T
  options: { value: T; label: string }[]
  onChange: (value: T) => void
}

/** 标签页：下划线随选中项滑动 */
export default function Tabs<T extends string>({ value, options, onChange }: TabsProps<T>) {
  const ref = useRef<HTMLDivElement>(null)
  const ind = useSlidingIndicator(ref, 'button.on', [value])
  return (
    <div className="tabs" role="tablist" ref={ref}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="tab"
          aria-selected={o.value === value}
          className={o.value === value ? 'on' : ''}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
      <span className="tabs-ind" style={{ ...ind, height: undefined }} aria-hidden="true" />
    </div>
  )
}
