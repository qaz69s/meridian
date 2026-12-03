import { useRef } from 'react'
import { useSlidingIndicator } from '@/hooks/useSlidingIndicator'

interface SegmentedOption<T extends string> {
  value: T
  label: string
}

interface SegmentedProps<T extends string> {
  value: T
  options: SegmentedOption<T>[]
  onChange: (value: T) => void
  'aria-label'?: string
}

/** 分段选择器（出站模式、主题等），选中块在选项间滑动 */
export default function Segmented<T extends string>({ value, options, onChange, ...rest }: SegmentedProps<T>) {
  const ref = useRef<HTMLDivElement>(null)
  const thumb = useSlidingIndicator(ref, 'button.on', [value, options.length])
  return (
    <div className="seg" role="radiogroup" aria-label={rest['aria-label']} ref={ref}>
      <span className="seg-thumb" style={thumb} aria-hidden="true" />
      {options.map((opt) => (
        <button
          key={opt.value}
          type="button"
          role="radio"
          aria-checked={opt.value === value}
          className={opt.value === value ? 'on' : ''}
          onClick={() => onChange(opt.value)}
        >
          {opt.label}
        </button>
      ))}
    </div>
  )
}
