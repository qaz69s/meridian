import type { RuleItem } from '@/types/mihomo'
import { useDeferredValue, useMemo, useState } from 'react'
import Tabs from '@/components/Tabs'
import { useRuleProvidersQuery, useRulesQuery } from '@/hooks/useMihomoQueries'
import { useServerStore } from '@/stores/serverStore'
import { useUiStore } from '@/stores/uiStore'
import { useQueryClient } from '@tanstack/react-query'
import { Api, ApiError } from '@/api/client'
import SearchBox from '@/components/SearchBox'
import { formatTime } from '@/utils/format'
import { arr, num, str } from '@/utils/safe'
import { RefreshCw } from '@/components/icons'

type Tab = 'rules' | 'providers'
const TABS: { value: Tab; label: string }[] = [
  { value: 'rules', label: '规则列表' },
  { value: 'providers', label: '规则提供者' },
]

/** 规则页：规则列表（GET /rules，可搜索）与规则提供者列表及更新（GET/PUT /providers/rules）。 */
export default function RulesPage() {
  const [tab, setTab] = useState<Tab>('rules')
  return (
    <>
      <div className="page-head">
        <h1>规则</h1>
      </div>
      <Tabs value={tab} options={TABS} onChange={setTab} />
      {tab === 'rules' ? <RulesPanel /> : <RuleProvidersPanel />}
    </>
  )
}

/* ========================= 规则列表 ========================= */

const PAGE = 300

function RulesPanel() {
  const rulesQuery = useRulesQuery()
  const [keyword, setKeyword] = useState('')
  const deferredKeyword = useDeferredValue(keyword)
  const rules = useMemo(() => arr<RuleItem>(rulesQuery.data?.rules), [rulesQuery.data])
  // 预先拼好小写检索串，规则成千上万条时搜索也不卡
  const index = useMemo(() => rules.map((r) => `${str(r.type)} ${str(r.payload)} ${str(r.proxy)}`.toLowerCase()), [rules])
  const kw = deferredKeyword.trim().toLowerCase()
  const filtered = useMemo(() => (kw ? rules.filter((_, i) => index[i].includes(kw)) : rules), [kw, rules, index])
  // 分批渲染：规则集动辄上万条，一次性塞进 DOM 会卡顿
  const [limit, setLimit] = useState(PAGE)
  const [limitKw, setLimitKw] = useState(kw)
  if (limitKw !== kw) {
    setLimitKw(kw)
    setLimit(PAGE)
  }

  return (
    <>
      <div className="observe-toolbar">
        <SearchBox value={keyword} onChange={setKeyword} placeholder="搜索规则类型 / 内容 / 出站…" />
        <span className="hint">共 {rules.length} 条规则</span>
      </div>
      {rulesQuery.isError && (
        <div className="banner warn">
          加载规则失败：{rulesQuery.error instanceof Error ? rulesQuery.error.message : '未知错误'}
        </div>
      )}
      <div className="card">
        {filtered.length === 0 ? (
          <div className="empty-state">{rules.length === 0 ? '暂无规则' : '没有匹配的规则'}</div>
        ) : (
          <div className="scroll-x">
            <table className="rule-table">
              <thead>
                <tr>
                  <th>类型</th>
                  <th>内容</th>
                  <th>出站</th>
                </tr>
              </thead>
              <tbody>
                {filtered.slice(0, limit).map((r, i) => (
                  <tr key={i}>
                    <td>{str(r.type, '--')}</td>
                    <td style={{ wordBreak: 'break-all' }}>{str(r.payload) || '--'}</td>
                    <td>{str(r.proxy, '--')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filtered.length > limit && (
              <div className="load-more">
                <button type="button" className="pill-btn tap" onClick={() => setLimit((n) => n + PAGE)}>
                  再显示 {Math.min(PAGE, filtered.length - limit)} 条（共 {filtered.length} 条）
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </>
  )
}

/* ========================= 规则提供者 ========================= */

function RuleProvidersPanel() {
  const { config, demoMode } = useServerStore()
  const pushToast = useUiStore((s) => s.pushToast)
  const qc = useQueryClient()
  const ruleProvidersQuery = useRuleProvidersQuery()
  const [updatingName, setUpdatingName] = useState<string | null>(null)

  const ruleProviders = Object.entries(ruleProvidersQuery.data?.providers ?? {})

  async function updateRuleProvider(name: string) {
    setUpdatingName(name)
    try {
      if (!demoMode) await Api.updateRuleProvider(config.baseUrl, config.secret, name)
      pushToast(`规则提供者「${name}」已更新`, 'success')
      qc.invalidateQueries({ queryKey: ['ruleProviders'] })
    } catch (err) {
      pushToast(err instanceof ApiError ? err.message : '更新规则提供者失败', 'error')
    } finally {
      setUpdatingName(null)
    }
  }

  return (
    <div className="card">
      {ruleProvidersQuery.isError && (
        <div className="banner warn" style={{ margin: 16 }}>
          加载规则提供者失败：
          {ruleProvidersQuery.error instanceof Error ? ruleProvidersQuery.error.message : '未知错误'}
        </div>
      )}
      {ruleProviders.length === 0 ? (
        <div className="empty-state">暂无规则提供者</div>
      ) : (
        ruleProviders.map(([name, p]) => (
          <div className="provider-row" key={name}>
            <span className="pname">{str(p.name, name)}</span>
            <span className="pmeta">
              {str(p.vehicleType)} · {str(p.behavior)} · {num(p.ruleCount)} 条 · 更新于 {formatTime(p.updatedAt)}
            </span>
            <span className="sp" />
            <button
              type="button"
              className="pill-btn tap"
              onClick={() => updateRuleProvider(name)}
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
