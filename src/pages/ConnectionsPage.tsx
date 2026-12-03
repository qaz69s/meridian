import { memo, useDeferredValue, useMemo, useState } from 'react'
import { useConnections } from '@/hooks/useConnections'
import Presence from '@/components/Presence'
import { useStableCallback } from '@/hooks/useStableCallback'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { useServerStore } from '@/stores/serverStore'
import { useUiStore } from '@/stores/uiStore'
import { Api, ApiError } from '@/api/client'
import SearchBox from '@/components/SearchBox'
import ConfirmModal from '@/components/ConfirmModal'
import { formatBytes, formatRate, formatTime } from '@/utils/format'
import { arr, obj, str } from '@/utils/safe'
import type { ConnectionItem } from '@/types/mihomo'
import { Search, Trash2, X } from '@/components/icons'

/**
 * 连接页：实时连接列表（WebSocket /connections），支持搜索、
 * 关闭单条连接（DELETE /connections/{id}）或关闭全部（DELETE /connections）。
 */
export default function ConnectionsPage() {
  const { config, demoMode } = useServerStore()
  const pushToast = useUiStore((s) => s.pushToast)
  const { connections, downloadTotal, uploadTotal, rates } = useConnections()
  const [keyword, setKeyword] = useState('')
  const deferredKeyword = useDeferredValue(keyword)
  const [confirmCloseAll, setConfirmCloseAll] = useState(false)
  const [closingAll, setClosingAll] = useState(false)
  const [closingIds, setClosingIds] = useState<Set<string>>(new Set())
  const [localClosed, setLocalClosed] = useState<Set<string>>(new Set())
  const isMobile = useMediaQuery('(max-width: 900px)')

  const filtered = useMemo(() => {
    const kw = deferredKeyword.trim().toLowerCase()
    return connections.filter((c) => {
      if (localClosed.has(c.id)) return false
      if (!kw) return true
      const meta = obj(c.metadata)
      const host = str(meta.host) || str(meta.destinationIP)
      const haystack = `${host} ${str(c.rule)} ${str(c.rulePayload)} ${arr<string>(c.chains).join(' ')}`.toLowerCase()
      return haystack.includes(kw)
    })
  }, [connections, deferredKeyword, localClosed])

  const closeOne = useStableCallback(async (id: string) => {
    if (demoMode) {
      setLocalClosed((prev) => new Set(prev).add(id))
      pushToast('已关闭该连接（演示模式，仅本地隐藏）', 'success')
      return
    }
    setClosingIds((prev) => new Set(prev).add(id))
    try {
      await Api.closeConnection(config.baseUrl, config.secret, id)
      pushToast('已关闭该连接', 'success')
    } catch (err) {
      pushToast(err instanceof ApiError ? err.message : '关闭连接失败', 'error')
    } finally {
      setClosingIds((prev) => {
        const next = new Set(prev)
        next.delete(id)
        return next
      })
    }
  })

  async function closeAll() {
    setClosingAll(true)
    try {
      if (demoMode) {
        setLocalClosed(new Set(connections.map((c) => c.id)))
      } else {
        await Api.closeAllConnections(config.baseUrl, config.secret)
      }
      pushToast('已关闭全部连接', 'success')
      setConfirmCloseAll(false)
    } catch (err) {
      pushToast(err instanceof ApiError ? err.message : '关闭全部连接失败', 'error')
    } finally {
      setClosingAll(false)
    }
  }

  return (
    <>
      <div className="page-head">
        <h1>连接</h1>
      </div>

      <div className="observe-toolbar">
        <SearchBox value={keyword} onChange={setKeyword} placeholder="搜索主机 / 规则 / 链路…" />
        <span className="hint">
          累计 ↓{formatBytes(downloadTotal)} ↑{formatBytes(uploadTotal)}
        </span>
        <span className="sp" />
        <button
          type="button"
          className="pill-btn danger tap"
          onClick={() => setConfirmCloseAll(true)}
          disabled={connections.length === 0}
        >
          <Trash2 size={14} style={{ marginRight: 4 }} />
          关闭全部
        </button>
      </div>

      <div className="card">
        {filtered.length === 0 ? (
          <div className="empty-state">
            <Search size={32} />
            <div>{connections.length === 0 ? '暂无活动连接' : '没有匹配的连接'}</div>
          </div>
        ) : isMobile ? (
          <div className="conn-list">
            {filtered.map((c) => (
              <ConnectionCard
                key={c.id}
                conn={c}
                rate={rates.get(c.id)}
                closing={closingIds.has(c.id)}
                onClose={closeOne}
              />
            ))}
          </div>
        ) : (
          <div className="scroll-x">
            <table className="conn-table">
              <thead>
                <tr>
                  <th>主机</th>
                  <th>规则</th>
                  <th>链路</th>
                  <th>速率 ↓/↑</th>
                  <th>已用流量</th>
                  <th>开始时间</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((c) => (
                  <ConnectionRow
                    key={c.id}
                    conn={c}
                    rate={rates.get(c.id)}
                    closing={closingIds.has(c.id)}
                    onClose={closeOne}
                  />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Presence when={confirmCloseAll}>
        <ConfirmModal
          title="关闭全部连接？"
          description="这会立即断开当前所有活动连接，相关应用可能需要重新建立连接。"
          danger
          pending={closingAll}
          confirmLabel="关闭全部"
          onConfirm={closeAll}
          onCancel={() => setConfirmCloseAll(false)}
        />
      </Presence>
    </>
  )
}

/** 行组件 memo 化：每秒推送时只有数据真正变化的行才会重绘 */
const ConnectionRow = memo(function ConnectionRow({
  conn,
  rate,
  closing,
  onClose,
}: {
  conn: ConnectionItem
  rate?: { up: number; down: number }
  closing: boolean
  onClose: (id: string) => void
}) {
  const meta = obj(conn.metadata)
  const host = str(meta.host) || str(meta.destinationIP) || '--'
  const port = str(meta.destinationPort)
  const chains = arr<string>(conn.chains)
  const downFmt = formatRate(rate?.down ?? 0)
  const upFmt = formatRate(rate?.up ?? 0)
  return (
    <tr>
      <td title={`${host}${port ? ':' + port : ''}`}>
        {host}
        {port ? `:${port}` : ''}
      </td>
      <td title={str(conn.rulePayload)}>{str(conn.rule, '--')}</td>
      <td>
        <span className="chain-chip">
          {chains.length === 0 ? <span>--</span> : [...chains].reverse().map((c, i) => <span key={i}>{c}</span>)}
        </span>
      </td>
      <td>
        ↓{downFmt.value}
        {downFmt.unit} ↑{upFmt.value}
        {upFmt.unit}
      </td>
      <td>
        ↓{formatBytes(Number(conn.download) || 0)} ↑{formatBytes(Number(conn.upload) || 0)}
      </td>
      <td>{formatTime(conn.start)}</td>
      <td>
        <button type="button" className="close-btn tap" aria-label="关闭连接" onClick={() => onClose(conn.id)} disabled={closing}>
          <X size={14} />
        </button>
      </td>
    </tr>
  )
})

/** 手机端：卡片式连接条目，主机名一行、规则 → 出站一行、速率与流量一行 */
const ConnectionCard = memo(function ConnectionCard({
  conn,
  rate,
  closing,
  onClose,
}: {
  conn: ConnectionItem
  rate?: { up: number; down: number }
  closing: boolean
  onClose: (id: string) => void
}) {
  const meta = obj(conn.metadata)
  const host = str(meta.host) || str(meta.destinationIP) || '--'
  const port = str(meta.destinationPort)
  const process = str(meta.process)
  const chains = arr<string>(conn.chains)
  // mihomo 的 chains 从出站节点到代理组倒序排列，第一个就是最终出站
  const outbound = chains[0] ?? '--'
  const down = formatRate(rate?.down ?? 0)
  const up = formatRate(rate?.up ?? 0)
  const total = (Number(conn.download) || 0) + (Number(conn.upload) || 0)
  return (
    <div className="conn-card">
      <div className="conn-main">
        <div className="conn-host" title={`${host}${port ? ':' + port : ''}`}>
          {host}
          {port && <small>:{port}</small>}
        </div>
        <div className="conn-route">
          <span className="rule" title={str(conn.rulePayload)}>
            {str(conn.rule, '--')}
          </span>
          <span className="out">→ {outbound}</span>
        </div>
        <div className="conn-meta">
          <span className="down">
            ↓{down.value}
            {down.unit}
          </span>
          <span className="up">
            ↑{up.value}
            {up.unit}
          </span>
          <span>共 {formatBytes(total)}</span>
          <span>{formatTime(conn.start)}</span>
          {process && <span>{process}</span>}
        </div>
      </div>
      <button type="button" className="close-btn tap" aria-label="关闭连接" onClick={() => onClose(conn.id)} disabled={closing}>
        <X size={14} />
      </button>
    </div>
  )
})
