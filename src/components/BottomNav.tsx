import { useRef, useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { MORE_NAV_ITEMS, PRIMARY_NAV_ITEMS } from './navItems'
import { MoreHorizontal, X } from './icons'
import Presence from './Presence'
import { useLeaving } from './presenceContext'
import { useSlidingIndicator } from '@/hooks/useSlidingIndicator'
import { preloadPage } from '@/pages/routes'

/** 移动端底部 5 项药丸导航：前 4 项为常用页面，第 5 项「更多」以底部抽屉展开日志与配置 */
export default function BottomNav() {
  const location = useLocation()
  const [moreOpen, setMoreOpen] = useState(false)
  const moreActive = MORE_NAV_ITEMS.some((item) => location.pathname.startsWith(item.to))
  const navRef = useRef<HTMLElement>(null)
  const ind = useSlidingIndicator(navRef, '.on .pill-ico', [location.pathname])

  return (
    <>
      <nav className="bottom-nav" aria-label="主导航" ref={navRef}>
        <span className="pill-ind" style={ind} aria-hidden="true" />
        {PRIMARY_NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) => (isActive ? 'on' : '')}
            onTouchStart={() => preloadPage(to)}
          >
            <span className="pill-ico">
              <Icon size={18} />
            </span>
            {label}
          </NavLink>
        ))}
        <button
          type="button"
          className={moreActive ? 'on' : ''}
          onClick={() => setMoreOpen(true)}
          aria-label="更多"
          aria-haspopup="menu"
          aria-expanded={moreOpen}
        >
          <span className="pill-ico">
            <MoreHorizontal size={18} />
          </span>
          更多
        </button>
      </nav>

      <Presence when={moreOpen} exitMs={220}>
        <MoreSheet onClose={() => setMoreOpen(false)} />
      </Presence>
    </>
  )
}

function MoreSheet({ onClose }: { onClose: () => void }) {
  const leaving = useLeaving()
  return (
    <div
      className={`modal-mask sheet-mask${leaving ? ' leaving' : ''}`}
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="modal-box sheet" role="menu" aria-label="更多导航">
        <div className="sheet-grip" aria-hidden="true" />
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <h2 style={{ margin: 0 }}>更多</h2>
          <button type="button" className="tap" aria-label="关闭" onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        <div className="stack">
          {MORE_NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} className="card row" style={{ textDecoration: 'none' }} onClick={onClose}>
              <Icon size={18} />
              <b style={{ fontWeight: 600 }}>{label}</b>
            </NavLink>
          ))}
        </div>
      </div>
    </div>
  )
}
