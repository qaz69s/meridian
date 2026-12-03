/**
 * 路由级代码分割：每个页面单独打包，首屏只加载当前页。
 * preloadAllPages 在浏览器空闲时把其余页面预取进缓存，之后切换页面无需等待下载；
 * 导航项悬停/按下时也会提前预取对应页面。
 */
import { lazy } from 'react'

const loaders = {
  '/dashboard': () => import('./DashboardPage'),
  '/proxies': () => import('./ProxiesPage'),
  '/connections': () => import('./ConnectionsPage'),
  '/rules': () => import('./RulesPage'),
  '/logs': () => import('./LogsPage'),
  '/config': () => import('./ConfigPage'),
} as const

export type RoutePath = keyof typeof loaders

export const pages = {
  dashboard: lazy(loaders['/dashboard']),
  proxies: lazy(loaders['/proxies']),
  connections: lazy(loaders['/connections']),
  rules: lazy(loaders['/rules']),
  logs: lazy(loaders['/logs']),
  config: lazy(loaders['/config']),
}

export function preloadPage(path: string) {
  const load = loaders[path as RoutePath]
  if (load) void load()
}

export function preloadAllPages() {
  const run = () => Object.values(loaders).forEach((l) => void l())
  const ric = (window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => void })
    .requestIdleCallback
  if (ric) ric(run, { timeout: 2500 })
  else setTimeout(run, 1200)
}
