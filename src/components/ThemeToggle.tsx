import { useThemeStore } from '@/stores/themeStore'
import { withThemeTransition } from '@/lib/motion'
import { Moon, Sun } from './icons'

/** 明暗快速切换：以按钮为圆心做圆形扩散过渡 */
export default function ThemeToggle({ className = 'tap', withLabel = false }: { className?: string; withLabel?: boolean }) {
  const { effective, setMode } = useThemeStore()
  const next = effective === 'dark' ? 'light' : 'dark'
  return (
    <button
      type="button"
      className={`theme-toggle ${className}`}
      aria-label="切换明暗主题"
      onClick={(e) => {
        const r = e.currentTarget.getBoundingClientRect()
        withThemeTransition(() => setMode(next), { x: r.left + r.width / 2, y: r.top + r.height / 2 })
      }}
    >
      <span className="theme-ico" key={effective}>
        {effective === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
      </span>
      {withLabel && <span>{effective === 'dark' ? '浅色模式' : '深色模式'}</span>}
    </button>
  )
}
