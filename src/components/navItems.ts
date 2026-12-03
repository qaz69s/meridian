import { Activity, FileText, Gauge, Link2, Network, Settings } from './icons'

/** 完整 6 项导航（仪表盘 / 代理 / 连接 / 规则 / 日志 / 配置） */
export const NAV_ITEMS = [
  { to: '/dashboard', label: '仪表盘', icon: Gauge },
  { to: '/proxies', label: '代理', icon: Network },
  { to: '/connections', label: '连接', icon: Link2 },
  { to: '/rules', label: '规则', icon: Activity },
  { to: '/logs', label: '日志', icon: FileText },
  { to: '/config', label: '配置', icon: Settings },
]

/** 移动端底部导航最多 5 项：前 4 项直接展示，其余（日志、配置）收入「更多」 */
export const PRIMARY_NAV_ITEMS = NAV_ITEMS.slice(0, 4)
export const MORE_NAV_ITEMS = NAV_ITEMS.slice(4)
