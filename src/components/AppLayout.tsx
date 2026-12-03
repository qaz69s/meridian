import type { ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import Sidebar from './Sidebar'
import BottomNav from './BottomNav'
import Logo from './Logo'
import ThemeToggle from './ThemeToggle'
import { useServerStore } from '@/stores/serverStore'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { Settings } from './icons'

interface AppLayoutProps {
  children: ReactNode
}

/**
 * 顶层响应式布局：桌面端左侧导航栏 + 内容区；移动端顶部条 + 内容 + 底部药丸导航。
 * 只渲染当前尺寸对应的那一套布局（以前两套同时渲染再用 CSS 隐藏，页面和订阅都会翻倍）。
 * 内容区按路由加 key，切换页面时播放入场动画。
 */
export default function AppLayout({ children }: AppLayoutProps) {
  const demoMode = useServerStore((s) => s.demoMode)
  const isMobile = useMediaQuery('(max-width: 900px)')
  const { pathname } = useLocation()

  const page = (
    <div className="page" key={pathname}>
      {children}
    </div>
  )

  if (!isMobile) {
    return (
      <div className="app-shell">
        <div className="desk-layout">
          <Sidebar />
          <div className="content">
            {demoMode && (
              <div className="banner info">
                <span>🧪 演示模式已开启，当前展示的是模拟数据。</span>
                <span className="sp" />
                <Link to="/config">前往配置关闭</Link>
              </div>
            )}
            {page}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="app-shell">
      <div className="mobile-layout">
        <div className="mobile-content">
          <div className="mobile-top">
            <div className="brand">
              <Logo size={26} />
              <span className="brand-text">
                <b>子午</b>
                <small>Meridian</small>
              </span>
            </div>
            <div className="top-actions">
              <ThemeToggle />
              <Link to="/config" className="tap" aria-label="配置">
                <Settings size={18} />
              </Link>
            </div>
          </div>
          {demoMode && (
            <div className="banner info">
              <span>🧪 演示模式</span>
              <span className="sp" />
              <Link to="/config">关闭</Link>
            </div>
          )}
          {page}
        </div>
        <BottomNav />
      </div>
    </div>
  )
}
