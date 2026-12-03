import { useId } from 'react'

/**
 * 子午 Meridian 品牌标识。
 * 图标是界面背景的缩影：底色 + 四枚主题色块（--c1~--c4），中间一块磨砂玻璃圆片承载经纬球，
 * 出站节点光点取 --dl。全部颜色走主题变量，明暗主题切换时图标随之变化。
 * public/favicon.svg 为同一图形的静态版本（用 prefers-color-scheme 区分明暗）。
 */
export default function Logo({ size = 28 }: { size?: number }) {
  const clip = `${useId().replace(/:/g, '')}-clip`
  return (
    <svg className="logo" width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <defs>
        <clipPath id={clip}>
          <rect width="64" height="64" rx="16" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clip})`}>
        <rect width="64" height="64" style={{ fill: 'var(--bg)' }} />
        <circle cx="54" cy="8" r="22" style={{ fill: 'var(--c1)' }} opacity=".95" />
        <circle cx="6" cy="60" r="24" style={{ fill: 'var(--c2)' }} opacity=".95" />
        <rect x="36.5" y="-40" width="7" height="120" transform="rotate(-38 40 4)" style={{ fill: 'var(--c3)' }} opacity=".75" />
        <circle cx="62" cy="60" r="13" style={{ fill: 'var(--c4)' }} opacity=".95" />
      </g>
      <circle cx="32" cy="32" r="19.5" className="logo-glass" />
      <g fill="none" strokeLinecap="round" style={{ stroke: 'var(--ink)' }}>
        <circle cx="32" cy="32" r="11.5" strokeWidth="2.6" />
        <ellipse cx="32" cy="32" rx="5" ry="11.5" strokeWidth="2" strokeOpacity=".7" />
        <path d="M20.5 32h23" strokeWidth="1.8" strokeOpacity=".35" />
      </g>
      <circle cx="40.1" cy="23.9" r="3.1" className="logo-node" />
    </svg>
  )
}
