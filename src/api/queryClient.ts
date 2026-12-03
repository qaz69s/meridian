/**
 * TanStack Query 客户端 + 本地持久化缓存。
 *
 * - staleTime / gcTime：切换页面回来时直接用缓存渲染，后台静默刷新，不再每次闪「加载中」。
 * - 持久化：把代理、规则、提供者、版本、配置等「慢变化」数据写入 localStorage，
 *   下次打开面板时先用上次的数据秒开，再后台拉取最新值（stale-while-revalidate）。
 *   演示模式数据不落盘；单条超过 1.5MB（例如巨型规则集）也不落盘，避免撑爆存储。
 */
import { QueryClient, dehydrate, hydrate } from '@tanstack/react-query'

const CACHE_KEY = 'mihomo-panel:query-cache:v1'
const MAX_AGE = 24 * 60 * 60 * 1000
const PERSIST_KEYS = new Set(['version', 'configs', 'proxies', 'rules', 'ruleProviders', 'proxyProviders'])
const MAX_BYTES = 1.5 * 1024 * 1024

export function createQueryClient() {
  const qc = new QueryClient({
    defaultOptions: {
      queries: {
        refetchOnWindowFocus: false,
        retry: 1,
        staleTime: 5_000,
        gcTime: 30 * 60_000,
      },
    },
  })

  try {
    const raw = localStorage.getItem(CACHE_KEY)
    if (raw) {
      const { savedAt, state } = JSON.parse(raw)
      if (Date.now() - savedAt < MAX_AGE) hydrate(qc, state)
      else localStorage.removeItem(CACHE_KEY)
    }
  } catch {
    localStorage.removeItem(CACHE_KEY)
  }

  let timer: ReturnType<typeof setTimeout> | null = null
  const save = () => {
    timer = null
    try {
      const state = dehydrate(qc, {
        shouldDehydrateQuery: (q) =>
          q.state.status === 'success' &&
          PERSIST_KEYS.has(String(q.queryKey[0])) &&
          q.queryKey[2] === false &&
          JSON.stringify(q.state.data).length < MAX_BYTES,
      })
      localStorage.setItem(CACHE_KEY, JSON.stringify({ savedAt: Date.now(), state }))
    } catch {
      /* 存储满或被禁用时忽略，缓存只是加速手段 */
    }
  }
  qc.getQueryCache().subscribe((e) => {
    if (e.type === 'updated' && !timer) timer = setTimeout(save, 2_000)
  })
  window.addEventListener('pagehide', save)

  return qc
}
