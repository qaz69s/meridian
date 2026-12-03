/**
 * 基于 TanStack Query 的 REST 数据获取 hooks。
 * 演示模式下直接返回模拟数据（不发起真实请求）。
 */
import { useQuery, useQueryClient, type UseQueryOptions } from '@tanstack/react-query'
import { useServerStore } from '@/stores/serverStore'
import { Api } from '@/api/client'
import {
  buildDemoProviders,
  buildDemoProxies,
  buildDemoRules,
  demoVersion,
  demoConfig,
  setDemoSelection,
} from '@/utils/demoData'
import type {
  ConfigsInfo,
  ProxiesResponse,
  ProxyProvidersResponse,
  RuleProvidersResponse,
  RulesResponse,
  VersionInfo,
} from '@/types/mihomo'

type Options<T> = Omit<UseQueryOptions<T>, 'queryKey' | 'queryFn'>

export function useVersionQuery(options: Options<VersionInfo> = {}) {
  const { config, demoMode } = useServerStore()
  return useQuery({
    queryKey: ['version', config.baseUrl, demoMode],
    queryFn: () => (demoMode ? Promise.resolve(demoVersion) : Api.getVersion(config.baseUrl, config.secret)),
    enabled: demoMode || !!config.baseUrl,
    refetchInterval: 30_000,
    staleTime: 60_000,
    ...options,
  })
}

export function useConfigsQuery(options: Options<ConfigsInfo> = {}) {
  const { config, demoMode } = useServerStore()
  return useQuery({
    queryKey: ['configs', config.baseUrl, demoMode],
    queryFn: () =>
      demoMode
        ? Promise.resolve<ConfigsInfo>({ mode: demoConfig.mode, port: 7890, 'socks-port': 7891, 'allow-lan': false })
        : Api.getConfigs(config.baseUrl, config.secret),
    enabled: demoMode || !!config.baseUrl,
    refetchInterval: 15_000,
    ...options,
  })
}

export function useProxiesQuery(options: Options<ProxiesResponse> = {}) {
  const { config, demoMode } = useServerStore()
  return useQuery({
    queryKey: ['proxies', config.baseUrl, demoMode],
    queryFn: () => (demoMode ? Promise.resolve(buildDemoProxies()) : Api.getProxies(config.baseUrl, config.secret)),
    enabled: demoMode || !!config.baseUrl,
    refetchInterval: 10_000,
    ...options,
  })
}

export function useRulesQuery(options: Options<RulesResponse> = {}) {
  const { config, demoMode } = useServerStore()
  return useQuery({
    queryKey: ['rules', config.baseUrl, demoMode],
    queryFn: () => (demoMode ? Promise.resolve(buildDemoRules()) : Api.getRules(config.baseUrl, config.secret)),
    enabled: demoMode || !!config.baseUrl,
    staleTime: 60_000,
    ...options,
  })
}

export function useRuleProvidersQuery(options: Options<RuleProvidersResponse> = {}) {
  const { config, demoMode } = useServerStore()
  return useQuery({
    queryKey: ['ruleProviders', config.baseUrl, demoMode],
    queryFn: () =>
      demoMode ? Promise.resolve(buildDemoProviders().rule) : Api.getRuleProviders(config.baseUrl, config.secret),
    enabled: demoMode || !!config.baseUrl,
    staleTime: 30_000,
    ...options,
  })
}

export function useProxyProvidersQuery(options: Options<ProxyProvidersResponse> = {}) {
  const { config, demoMode } = useServerStore()
  return useQuery({
    queryKey: ['proxyProviders', config.baseUrl, demoMode],
    queryFn: () =>
      demoMode ? Promise.resolve(buildDemoProviders().proxy) : Api.getProxyProviders(config.baseUrl, config.secret),
    enabled: demoMode || !!config.baseUrl,
    staleTime: 30_000,
    ...options,
  })
}

/** 统一的手动刷新辅助：让设置页/路由页的“刷新”按钮可以让所有相关查询失效重新拉取 */
export function useInvalidateAll() {
  const qc = useQueryClient()
  return () => qc.invalidateQueries()
}

/**
 * 切换代理组节点：先乐观更新缓存（界面立即响应），再请求接口；失败则回滚。
 * 演示模式下记住选择，模拟数据刷新后也不会被重置。
 */
export function useSelectProxy() {
  const qc = useQueryClient()
  const { config, demoMode } = useServerStore()
  const key = ['proxies', config.baseUrl, demoMode]
  return async (group: string, name: string) => {
    const prev = qc.getQueryData<ProxiesResponse>(key)
    if (prev?.proxies?.[group]) {
      qc.setQueryData<ProxiesResponse>(key, {
        ...prev,
        proxies: { ...prev.proxies, [group]: { ...prev.proxies[group], now: name } },
      })
    }
    if (demoMode) {
      setDemoSelection(group, name)
      return
    }
    try {
      await Api.selectProxy(config.baseUrl, config.secret, group, name)
    } catch (err) {
      if (prev) qc.setQueryData(key, prev)
      throw err
    } finally {
      qc.invalidateQueries({ queryKey: ['proxies'] })
    }
  }
}
