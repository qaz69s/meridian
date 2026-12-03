import { useRef } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { NAV_ITEMS } from './navItems'
import Logo from './Logo'
import ThemeToggle from './ThemeToggle'
import { useSlidingIndicator } from '@/hooks/useSlidingIndicator'
import { preloadPage } from '@/pages/routes'

/** 桌面端左侧导航栏：选中背景在导航项之间滑动 */
export default function Sidebar() {
  const { pathname } = useLocation()
  const navRef = useRef<HTMLElement>(null)
  const ind = useSlidingIndicator(navRef, '.navlink.on', [pathname])
  return (
    <aside className="sidebar">
      <div className="brand">
        <Logo size={30} />
        <span className="brand-text">
          <b>子午</b>
          <small>Meridian</small>
        </span>
      </div>
      <nav ref={navRef}>
        <span className="nav-ind" style={ind} aria-hidden="true" />
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) => `navlink${isActive ? ' on' : ''}`}
            onMouseEnter={() => preloadPage(to)}
          >
            <Icon size={18} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>
      <div className="side-foot">
        <ThemeToggle className="side-theme" withLabel />
        <span>对接 mihomo RESTful API</span>
      </div>
    </aside>
  )
}
