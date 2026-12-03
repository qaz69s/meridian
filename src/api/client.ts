/**
 * mihomo RESTful API 的 REST 客户端封装。
 * - 统一处理 baseUrl、Authorization: Bearer <secret>
 * - 统一错误处理，抛出带有清晰信息的 ApiError
 */
import { normalizeBaseUrl } from '@/stores/serverStore'
import type {
  ConfigsInfo,
  ConnectionsSnapshot,
  DelayResult,
  ProxiesResponse,
  ProxyProvidersResponse,
  RuleProvidersResponse,
  RulesResponse,
  VersionInfo,
} from '@/types/mihomo'

export class ApiError extends Error {
  status?: number
  constructor(message: string, status?: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  body?: unknown
  signal?: AbortSignal
}

function buildHeaders(secret: string, hasBody: boolean): HeadersInit {
  const headers: Record<string, string> = {}
  if (secret) headers['Authorization'] = `Bearer ${secret}`
  if (hasBody) headers['Content-Type'] = 'application/json'
  return headers
}

/**
 * 发起一次 REST 请求。
 * 网络失败、超时、非 2xx 状态码都会被转换成 ApiError，并带上尽量清晰的中文提示，
 * 便于上层直接展示给用户。
 */
export async function request<T = unknown>(
  baseUrl: string,
  secret: string,
  path: string,
  options: RequestOptions = {}
): Promise<T> {
  const base = normalizeBaseUrl(baseUrl)
  if (!base) {
    throw new ApiError('尚未配置服务器地址，请先在设置中填写 mihomo 的 external-controller 地址')
  }
  const url = `${base}${path}`
  const { method = 'GET', body, signal } = options

  let res: Response
  try {
    res = await fetch(url, {
      method,
      headers: buildHeaders(secret, body !== undefined),
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
    })
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    throw new ApiError(
      `无法连接到 ${base}：${msg}。请检查地址是否正确、mihomo 是否已开启 external-controller，以及跨域（CORS）是否允许当前来源。`
    )
  }

  if (!res.ok) {
    let detail = ''
    try {
      const data = await res.clone().json()
      detail = typeof data?.message === 'string' ? data.message : ''
    } catch {
      /* 响应体可能不是 JSON，忽略 */
    }
    if (res.status === 401 || res.status === 403) {
      throw new ApiError(`鉴权失败（HTTP ${res.status}）：请检查密钥（secret）是否正确。${detail}`, res.status)
    }
    throw new ApiError(`请求失败（HTTP ${res.status}）：${detail || res.statusText}`, res.status)
  }

  if (res.status === 204) return undefined as T
  const text = await res.text()
  if (!text) return undefined as T
  try {
    return JSON.parse(text) as T
  } catch {
    return text as unknown as T
  }
}

/* ------------------------- 具体接口封装 ------------------------- */

export const Api = {
  getVersion: (baseUrl: string, secret: string) =>
    request<VersionInfo>(baseUrl, secret, '/version'),

  getConfigs: (baseUrl: string, secret: string) =>
    request<ConfigsInfo>(baseUrl, secret, '/configs'),

  /** 切换出站模式（规则/直连/全局）等配置项 */
  patchConfigs: (baseUrl: string, secret: string, patch: Partial<ConfigsInfo>) =>
    request<void>(baseUrl, secret, '/configs', { method: 'PATCH', body: patch }),

  /** 重载配置文件；force=true 会强制重新应用全部配置 */
  reloadConfigs: (baseUrl: string, secret: string, configPath?: string, force = true) =>
    request<void>(baseUrl, secret, `/configs?force=${force ? 'true' : 'false'}`, {
      method: 'PUT',
      body: configPath ? { path: configPath } : {},
    }),

  /** 刷新 GeoIP / GeoSite 数据库 */
  updateGeoDatabases: (baseUrl: string, secret: string) =>
    request<void>(baseUrl, secret, '/configs/geo', { method: 'POST' }),

  /** 重启核心 */
  restartCore: (baseUrl: string, secret: string) =>
    request<void>(baseUrl, secret, '/restart', { method: 'POST' }),

  getProxies: (baseUrl: string, secret: string) =>
    request<ProxiesResponse>(baseUrl, secret, '/proxies'),

  /** 切换某个策略组当前使用的节点 */
  selectProxy: (baseUrl: string, secret: string, group: string, name: string) =>
    request<void>(baseUrl, secret, `/proxies/${encodeURIComponent(group)}`, {
      method: 'PUT',
      body: { name },
    }),

  /** 单节点测速 */
  getProxyDelay: (
    baseUrl: string,
    secret: string,
    name: string,
    testUrl = 'https://www.gstatic.com/generate_204',
    timeout = 5000
  ) =>
    request<DelayResult>(
      baseUrl,
      secret,
      `/proxies/${encodeURIComponent(name)}/delay?url=${encodeURIComponent(testUrl)}&timeout=${timeout}`
    ),

  /** 整组测速 */
  getGroupDelay: (
    baseUrl: string,
    secret: string,
    group: string,
    testUrl = 'https://www.gstatic.com/generate_204',
    timeout = 5000
  ) =>
    request<Record<string, number>>(
      baseUrl,
      secret,
      `/group/${encodeURIComponent(group)}/delay?url=${encodeURIComponent(testUrl)}&timeout=${timeout}`
    ),

  getConnections: (baseUrl: string, secret: string) =>
    request<ConnectionsSnapshot>(baseUrl, secret, '/connections'),

  /** 关闭所有连接 */
  closeAllConnections: (baseUrl: string, secret: string) =>
    request<void>(baseUrl, secret, '/connections', { method: 'DELETE' }),

  /** 关闭单条连接 */
  closeConnection: (baseUrl: string, secret: string, id: string) =>
    request<void>(baseUrl, secret, `/connections/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  getRules: (baseUrl: string, secret: string) =>
    request<RulesResponse>(baseUrl, secret, '/rules'),

  getRuleProviders: (baseUrl: string, secret: string) =>
    request<RuleProvidersResponse>(baseUrl, secret, '/providers/rules'),

  /** 更新单个规则提供者 */
  updateRuleProvider: (baseUrl: string, secret: string, name: string) =>
    request<void>(baseUrl, secret, `/providers/rules/${encodeURIComponent(name)}`, { method: 'PUT' }),

  getProxyProviders: (baseUrl: string, secret: string) =>
    request<ProxyProvidersResponse>(baseUrl, secret, '/providers/proxies'),

  /** 更新单个代理提供者（拉取最新节点列表） */
  updateProxyProvider: (baseUrl: string, secret: string, name: string) =>
    request<void>(baseUrl, secret, `/providers/proxies/${encodeURIComponent(name)}`, { method: 'PUT' }),

  /** 对某个代理提供者下所有节点做健康检测 */
  healthcheckProxyProvider: (baseUrl: string, secret: string, name: string) =>
    request<void>(baseUrl, secret, `/providers/proxies/${encodeURIComponent(name)}/healthcheck`, {
      method: 'GET',
    }),
}
