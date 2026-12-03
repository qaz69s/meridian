/**
 * mihomo (Clash Meta) RESTful API 的类型定义。
 * 字段均做了宽松处理（大量使用可选字段），因为不同内核版本/构建返回的字段不完全一致，
 * 所有读取处都应使用防御式访问（见 src/utils/safe.ts）。
 */

/** GET /version */
export interface VersionInfo {
  version?: string
  meta?: boolean
  premium?: boolean
}

/** 出站模式 */
export type RunMode = 'rule' | 'direct' | 'global'

/** GET/PATCH /configs */
export interface ConfigsInfo {
  mode?: RunMode | string
  port?: number
  'socks-port'?: number
  'mixed-port'?: number
  'redir-port'?: number
  'tproxy-port'?: number
  'allow-lan'?: boolean
  'bind-address'?: string
  'log-level'?: string
  ipv6?: boolean
  'tun'?: Record<string, unknown>
  [key: string]: unknown
}

/** WebSocket /traffic 推送的一条记录 */
export interface TrafficTick {
  up: number
  down: number
}

/** WebSocket /memory 推送的一条记录 */
export interface MemoryTick {
  inuse: number
  oslimit?: number
}

/** 单个代理节点/策略组 */
export interface ProxyItem {
  name?: string
  type?: string
  udp?: boolean
  now?: string
  all?: string[]
  history?: { time?: string; delay?: number }[]
  alive?: boolean
  [key: string]: unknown
}

/** GET /proxies */
export interface ProxiesResponse {
  proxies?: Record<string, ProxyItem>
}

/** 单条连接的元数据 */
export interface ConnectionMetadata {
  network?: string
  type?: string
  sourceIP?: string
  destinationIP?: string
  sourcePort?: string
  destinationPort?: string
  host?: string
  dnsMode?: string
  processPath?: string
  remoteDestination?: string
  [key: string]: unknown
}

/** 单条连接 */
export interface ConnectionItem {
  id: string
  metadata?: ConnectionMetadata
  upload?: number
  download?: number
  start?: string
  chains?: string[]
  rule?: string
  rulePayload?: string
  [key: string]: unknown
}

/** WebSocket /connections 或 GET /connections 的返回体 */
export interface ConnectionsSnapshot {
  downloadTotal?: number
  uploadTotal?: number
  connections?: ConnectionItem[]
  memory?: number
}

/** WebSocket /logs 推送的一条日志 */
export interface LogItem {
  type?: string
  payload?: string
}

/** 本地渲染用的日志条目（带时间、唤醒 id） */
export interface LogEntry extends LogItem {
  id: string
  time: number
}

/** GET /rules 的一条规则 */
export interface RuleItem {
  type?: string
  payload?: string
  proxy?: string
  size?: number
}

/** GET /rules */
export interface RulesResponse {
  rules?: RuleItem[]
}

/** 规则提供者 / 代理提供者的通用结构 */
export interface ProviderItem {
  name?: string
  type?: string
  vehicleType?: string
  behavior?: string
  ruleCount?: number
  updatedAt?: string
  proxies?: ProxyItem[]
  [key: string]: unknown
}

export interface RuleProvidersResponse {
  providers?: Record<string, ProviderItem>
}

export interface ProxyProvidersResponse {
  providers?: Record<string, ProviderItem>
}

/** 延迟测速结果 */
export interface DelayResult {
  delay?: number
  message?: string
}

/** 连接状态 */
export type ConnState = 'idle' | 'connecting' | 'online' | 'error' | 'demo'

/** 控制面板连接配置（保存在 localStorage） */
export interface ServerConfig {
  baseUrl: string
  secret: string
}

/** 主题模式 */
export type ThemeMode = 'auto' | 'light' | 'dark'
