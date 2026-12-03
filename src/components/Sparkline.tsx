import { useId, useLayoutEffect, useMemo, useRef } from 'react'
import { prefersReducedMotion } from '@/lib/motion'

interface SparklineProps {
  data: number[]
  color: string
  height?: number
  /** 可视区内的点数；数据比它多一个点时，最左边那个点落在可视区外，用于平滑滚动 */
  capacity?: number
}

const W = 300

/**
 * 下载/上传速率迷你曲线：渐变填充 + 描边。
 * 每来一个新点，整条曲线从右侧偏移一个步长平滑滑回原位，形成连续向左滚动的效果；
 * 纵轴最大值也做了缓动，峰值出现/消失时曲线不会猛地缩放。
 */
export default function Sparkline({ data, color, height = 46, capacity = 49 }: SparklineProps) {
  const gradId = `spark-${useId().replace(/:/g, '')}`
  const groupRef = useRef<SVGGElement>(null)
  const maxRef = useRef(0)
  const step = W / Math.max(1, capacity - 1)

  const path = useMemo(() => {
    const n = data.length
    if (n < 2) return { line: '', area: '' }
    const target = Math.max(...data, 1)
    // 纵轴上限：涨时立即跟上，跌时慢慢回落
    maxRef.current = Math.max(target, maxRef.current * 0.85 + target * 0.15)
    const max = maxRef.current
    const x0 = W - (n - 1) * step
    const h = height
    const pts = data.map((v, i) => [x0 + i * step, h - (v / max) * (h - 4) - 2])
    // 用中点二次贝塞尔让折线更柔和
    let line = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`
    for (let i = 1; i < pts.length; i++) {
      const [px, py] = pts[i - 1]
      const [x, y] = pts[i]
      const mx = (px + x) / 2
      const my = (py + y) / 2
      line += `Q${px.toFixed(1)},${py.toFixed(1)} ${mx.toFixed(1)},${my.toFixed(1)}`
    }
    const last = pts[pts.length - 1]
    line += `L${last[0].toFixed(1)},${last[1].toFixed(1)}`
    const area = `${line}L${W},${h}L${x0.toFixed(1)},${h}Z`
    return { line, area }
  }, [data, height, step])

  useLayoutEffect(() => {
    const g = groupRef.current
    if (!g || data.length < 2 || prefersReducedMotion() || document.hidden) return
    const anim = g.animate([{ transform: `translateX(${step}px)` }, { transform: 'translateX(0)' }], {
      duration: 1000,
      easing: 'linear',
    })
    return () => anim.cancel()
  }, [data, step])

  return (
    <svg className="curve" viewBox={`0 0 ${W} ${height}`} preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: color, stopOpacity: 0.35 }} />
          <stop offset="1" style={{ stopColor: color, stopOpacity: 0 }} />
        </linearGradient>
      </defs>
      <g ref={groupRef}>
        {path.area && <path d={path.area} fill={`url(#${gradId})`} />}
        {path.line && (
          <path d={path.line} fill="none" style={{ stroke: color }} strokeWidth={2} vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
        )}
      </g>
    </svg>
  )
}
