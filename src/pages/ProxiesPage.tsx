import { memo, useCallback, useDeferredValue, useMemo, useState } from 'react'
import { useProxiesQuery, useProxyProvidersQuery, useSelectProxy } from '@/hooks/useMihomoQueries'
import { useDelayBucket, useDelayStore } from '@/stores/delayStore'
import Tabs from '@/components/Tabs'
import { useStableCallback } from '@/hooks/useStableCallback'
import { useServerStore } from '@/stores/serverStore'
import { useUiStore } from '@/stores/uiStore'
import { useQueryClient } from '@tanstack/react-query'
import { Api, ApiError } from '@/api/client'
import SearchBox from '@/components/SearchBox'
import DelayBadge from '@/components/DelayBadge'
import { formatTime } from '@/utils/format'
import { arr, num, obj, str } from '@/utils/safe'
import type { ProxyItem } from '@/types/mihomo'
import { ChevronDown, RefreshCw, Zap } from '@/components/icons'

type Tab = 'groups' | 'providers'
const TABS: { value: Tab; label: string }[] = [
  { value: 'groups', label: '代理组与节点' },
  { value: 'providers', label: '代理提供者' },
]

/**
 * 代理页：代理组与节点列表（GET /proxies），点击节点切换（PUT /proxies/{group}），
 * 单节点/整组测速；以及代理提供者列表（GET /providers/proxies）与更新（PUT）。
 */
export default function ProxiesPage() {
  const [tab, setTab] = useState<Tab>('groups')
  return (
    <>
      <div className="page-head">
        <h1>代理</h1>
      </div>
      <Tabs value={tab} options={TABS} onChange={setTab} />
      {tab === 'groups' ? <ProxyGroupsPanel /> : <ProxyProvidersPanel />}
    </>
  )
}

/* ========================= 代理组与节点 ========================= */

function ProxyGroupsPanel() {
  const { config, demoMode } = useServerStore()
  const pushToast = useUiStore((s) => s.pushToast)
  const proxiesQuery = useProxiesQuery()
  const selectProxy = useSelectProxy()
  const [keyword, setKeyword] = useState('')
  const deferredKeyword = useDeferredValue(keyword)
  const server = demoMode ? '__demo__' : config.baseUrl
  const delayBucket = useDelayBucket(server)
  const storeDelays = useDelayStore((s) => s.setDelays)
  const setDelays = useCallback((d: Record<string, number>) => storeDelays(server, d), [storeDelays, server])
  const [testingNode, setTestingNode] = useState<string | null>(null)
  const [testingGroup, setTestingGroup] = useState<string | null>(null)

  const proxiesMap = useMemo(() => proxiesQuery.data?.proxies ?? {}, [proxiesQuery.data])
  const allNames = useMemo(() => Object.keys(proxiesMap), [proxiesMap])

  // 代理组 = 有 all 字段（Selector / URLTest / Fallback / LoadBalance 等）
  const groups = useMemo(
    () => allNames.filter((n) => arr<string>(proxiesMap[n]?.all).length > 0),
    [allNames, proxiesMap]
  )

  const kw = deferredKeyword.trim().toLowerCase()

  // 代理组默认收起；展开状态记在本地，下次打开保持
  const [expanded, setExpanded] = useState<Set<string>>(loadExpanded)
  // 展开过的组保留节点 DOM，收起时才能播放收起动画
  const [everOpened, setEverOpened] = useState<Set<string>>(() => new Set(expanded))
  const toggleGroup = useCallback((group: string) => {
    setExpanded((prev) => {
      const next = new Set(prev)
      if (next.has(group)) next.delete(group)
      else next.add(group)
      saveExpanded(next)
      return next
    })
    setEverOpened((prev) => (prev.has(group) ? prev : new Set(prev).add(group)))
  }, [])
  const lastDelayOf = (name: string) => {
    const history = arr<{ delay?: number }>(proxiesMap[name]?.history)
    return history.length > 0 ? history[history.length - 1]?.delay : undefined
  }

  const selectNode = useStableCallback(async (group: string, name: string) => {
    if (proxiesMap[group]?.now === name) return
    try {
      await selectProxy(group, name)
      pushToast(`「${group}」已切换为「${name}」`, 'success')
    } catch (err) {
      pushToast(err instanceof ApiError ? err.message : '切换节点失败', 'error')
    }
  })

  const testNode = useStableCallback(async (name: string) => {
    setTestingNode(name)
    try {
      if (demoMode) {
        await new Promise((r) => setTimeout(r, 500))
        setDelays({ [name]: 60 + Math.floor(Math.random() * 400) })
      } else {
        const r = await Api.getProxyDelay(config.baseUrl, config.secret, name)
        setDelays({ [name]: num(r?.delay, 0) })
      }
    } catch (err) {
      setDelays({ [name]: -1 })
      pushToast(err instanceof ApiError ? err.message : `节点「${name}」测速失败`, 'error')
    } finally {
      setTestingNode(null)
    }
  })

  async function testGroup(group: string) {
    setTestingGroup(group)
    try {
      if (demoMode) {
        await new Promise((r) => setTimeout(r, 600))
        const names = arr<string>(proxiesMap[group]?.all)
        const next: Record<string, number> = {}
        names.forEach((n) => (next[n] = 60 + Math.floor(Math.random() * 400)))
        setDelays(next)
      } else {
        const r = await Api.getGroupDelay(config.baseUrl, config.secret, group)
        const next: Record<string, number> = {}
        Object.entries(obj<Record<string, number>>(r)).forEach(([k, v]) => (next[k] = num(v, -1)))
        setDelays(next)
      }
      pushToast(`「${group}」整组测速完成`, 'success')
    } catch (err) {
      pushToast(err instanceof ApiError ? err.message : `「${group}」整组测速失败`, 'error')
    } finally {
      setTestingGroup(null)
    }
  }

  const filteredGroups = kw ? groups.filter((g) => g.toLowerCase().includes(kw)) : groups

  return (
    <>
      <div className="observe-toolbar">
        <SearchBox value={keyword} onChange={setKeyword} placeholder="搜索代理组 / 节点名称…" />
      </div>

      {proxiesQuery.isLoading && <div className="empty-state">正在加载代理数据…</div>}
      {proxiesQuery.isError && (
        <div className="banner warn">
          加载代理列表失败：{proxiesQuery.error instanceof Error ? proxiesQuery.error.message : '未知错误'}
        </div>
      )}

      {filteredGroups.map((group) => {
        const g: ProxyItem = proxiesMap[group] ?? {}
        const nodeNames = arr<string>(g.all).filter((n) =>
          kw ? n.toLowerCase().includes(kw) || group.toLowerCase().includes(kw) : true
        )
        if (kw && !group.toLowerCase().includes(kw) && nodeNames.length === 0) return null
        // 搜索时自动展开命中的组；否则按用户记住的展开状态
        const open = kw ? true : expanded.has(group)
        const mounted = open || everOpened.has(group)
        return (
          <div
            className={`card group-card${testingGroup === group ? ' testing' : ''}${open ? ' open' : ''}`}
            key={group}
          >
            <div className="group-head">
              <button
                type="button"
                className="group-toggle"
                aria-expanded={open}
                onClick={() => toggleGroup(group)}
              >
                <ChevronDown size={18} className="g-chev" />
                <span className="g-main">
                  <span className="g-line">
                    <span className="gname">{group}</span>
                    <span className="gtype">{str(g.type, '--')}</span>
                    <span className="gcount">{arr<string>(g.all).length}</span>
                  </span>
                  <span className="g-now">
                    <span className="g-now-name">{str(g.now, '--')}</span>
                    {g.now && (
                      <DelayBadge
                        delay={delayBucket[g.now]?.d ?? lastDelayOf(g.now)}
                        testing={testingGroup === group || testingNode === g.now}
                      />
                    )}
                  </span>
                </span>
              </button>
              <button
                type="button"
                className={`icon-btn tap${testingGroup === group ? ' busy' : ''}`}
                onClick={() => testGroup(group)}
                disabled={testingGroup === group}
                aria-label={`整组测速 ${group}`}
                title="整组测速"
              >
                <Zap size={16} />
              </button>
            </div>
            <div className="group-body" aria-hidden={!open}>
              <div className="group-body-inner">
              {mounted && (
              <div className="node-grid">
                {(kw ? nodeNames : arr<string>(g.all)).map((name) => {
                  const history = arr<{ time?: string; delay?: number }>(proxiesMap[name]?.history)
                  const lastDelay = history.length > 0 ? history[history.length - 1]?.delay : undefined
                  return (
                    <NodeChip
                      key={name}
                      group={group}
                      name={name}
                      active={name === g.now}
                      delay={delayBucket[name]?.d ?? lastDelay}
                      testing={testingNode === name || testingGroup === group}
                      onSelect={selectNode}
                      onTest={testNode}
                    />
                  )
                })}
              </div>
              )}
              </div>
            </div>
          </div>
        )
      })}

      {!proxiesQuery.isLoading && filteredGroups.length === 0 && (
        <div className="empty-state">没有匹配的代理组</div>
      )}
    </>
  )
}

const EXPANDED_KEY = 'mihomo-panel:expanded-groups'

function loadExpanded(): Set<string> {
  try {
    const raw = JSON.parse(localStorage.getItem(EXPANDED_KEY) ?? '[]')
    return new Set(Array.isArray(raw) ? raw.filter((x) => typeof x === 'string') : [])
  } catch {
    return new Set()
  }
}

function saveExpanded(set: Set<string>) {
  try {
    localStorage.setItem(EXPANDED_KEY, JSON.stringify([...set]))
  } catch {
    /* ignore */
  }
}

/** 节点卡片：memo 化，测速/切换只重绘受影响的那几张，而不是整组几十上百张 */
const NodeChip = memo(function NodeChip({
  group,
  name,
  active,
  delay,
  testing,
  onSelect,
  onTest,
}: {
  group: string
  name: string
  active: boolean
  delay: number | undefined
  testing: boolean
  onSelect: (group: string, name: string) => void
  onTest: (name: string) => void
}) {
  return (
    <div
      role="button"
      tabIndex={0}
      aria-pressed={active}
      className={`node-chip${active ? ' on' : ''}`}
      onClick={() => onSelect(group, name)}
      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onSelect(group, name))}
    >
      <span className="node-name" title={name}>
        {name}
      </span>
      <span className="node-meta">
        <DelayBadge delay={delay} testing={testing} />
        <button
          type="button"
          className={`node-test${testing ? ' spinning' : ''}`}
          aria-label={`测速 ${name}`}
          onClick={(e) => {
            e.stopPropagation()
            onTest(name)
          }}
        >
          <RefreshCw size={13} />
        </button>
      </span>
    </div>
  )
})

/* ========================= 代理提供者 ========================= */

function ProxyProvidersPanel() {
  const { config, demoMode } = useServerStore()
  const pushToast = useUiStore((s) => s.pushToast)
  const qc = useQueryClient()
  const proxyProvidersQuery = useProxyProvidersQuery()
  const [updatingName, setUpdatingName] = useState<string | null>(null)

  const proxyProviders = Object.entries(proxyProvidersQuery.data?.providers ?? {})

  async function updateProxyProvider(name: string) {
    setUpdatingName(name)
    try {
      if (!demoMode) await Api.updateProxyProvider(config.baseUrl, config.secret, name)
      pushToast(`代理提供者「${name}」已更新`, 'success')
      qc.invalidateQueries({ queryKey: ['proxyProviders'] })
    } catch (err) {
      pushToast(err instanceof ApiError ? err.message : '更新代理提供者失败', 'error')
    } finally {
      setUpdatingName(null)
    }
  }

  return (
    <div className="card">
      {proxyProvidersQuery.isError && (
        <div className="banner warn" style={{ margin: 16 }}>
          加载代理提供者失败：
          {proxyProvidersQuery.error instanceof Error ? proxyProvidersQuery.error.message : '未知错误'}
        </div>
      )}
      {proxyProviders.length === 0 ? (
        <div className="empty-state">暂无代理提供者</div>
      ) : (
        proxyProviders.map(([name, p]) => (
          <div className="provider-row" key={name}>
            <span className="pname">{str(p.name, name)}</span>
            <span className="pmeta">
              {str(p.vehicleType)} · {arr(p.proxies).length} 个节点 · 更新于 {formatTime(p.updatedAt)}
            </span>
            <span className="sp" />
            <button
              type="button"
              className="pill-btn tap"
              onClick={() => updateProxyProvider(name)}
              disabled={updatingName === name}
            >
              <RefreshCw size={14} style={{ marginRight: 4 }} />
              {updatingName === name ? '更新中…' : '更新'}
            </button>
          </div>
        ))
      )}
    </div>
  )
}
