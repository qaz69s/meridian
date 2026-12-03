import { useLiveStore } from '@/stores/liveStore'
import { useEffect, useMemo, useState } from 'react'
import { useConfigsQuery, useProxiesQuery, useSelectProxy, useVersionQuery } from '@/hooks/useMihomoQueries'
import { useTween } from '@/hooks/useTween'
import Select from '@/components/Select'
import { useServerStore } from '@/stores/serverStore'
import { useUiStore } from '@/stores/uiStore'
import { TRAFFIC_HISTORY_LEN, useTraffic } from '@/hooks/useTraffic'
import { useMemoryUsage } from '@/hooks/useMemoryUsage'
import { useConnections } from '@/hooks/useConnections'
import { Api, ApiError } from '@/api/client'
import { useQueryClient } from '@tanstack/react-query'
import Segmented from '@/components/Segmented'
import ApplyButton from '@/components/ApplyButton'
import Sparkline from '@/components/Sparkline'
import { formatBytes, formatRate } from '@/utils/format'
import { arr, str } from '@/utils/safe'
import type { ConfigsInfo, ProxyItem, RunMode } from '@/types/mihomo'
import { demoConfig } from '@/utils/demoData'
import { Download, Upload } from '@/components/icons'

const MODE_OPTIONS: { value: RunMode; label: string }[] = [
  { value: 'rule', label: '规则' },
  { value: 'direct', label: '直连' },
  { value: 'global', label: '全局' },
]

/**
 * 仪表盘：出站模式、全局出站选择、运行状态、实时下载/上传速率曲线、
 * 内存占用、活动连接数与累计流量。这是打开面板后看到的第一页。
 */
export default function DashboardPage() {
  const { config, demoMode } = useServerStore()
  const pushToast = useUiStore((s) => s.pushToast)
  const qc = useQueryClient()

  const versionQuery = useVersionQuery()
  const configsQuery = useConfigsQuery()
  const proxiesQuery = useProxiesQuery()

  const traffic = useTraffic()
  const memory = useMemoryUsage()
  const conns = useConnections()

  /* ---------- 出站模式（点「应用」才提交） ---------- */
  const serverMode = (str(configsQuery.data?.mode, 'rule') as RunMode) || 'rule'
  const [pendingMode, setPendingMode] = useState<RunMode>(serverMode)
  const [applyingMode, setApplyingMode] = useState(false)

  useEffect(() => {
    setPendingMode(serverMode)
  }, [serverMode])

  async function applyMode() {
    setApplyingMode(true)
    const key = ['configs', config.baseUrl, demoMode]
    const prev = qc.getQueryData<ConfigsInfo>(key)
    // 乐观更新：分段器与提示立即切换，失败再回滚
    if (prev) qc.setQueryData<ConfigsInfo>(key, { ...prev, mode: pendingMode })
    try {
      if (demoMode) demoConfig.mode = pendingMode
      else await Api.patchConfigs(config.baseUrl, config.secret, { mode: pendingMode })
      pushToast(`出站模式已切换为「${MODE_OPTIONS.find((m) => m.value === pendingMode)?.label}」${demoMode ? '（演示）' : ''}`, 'success')
      qc.invalidateQueries({ queryKey: ['configs'] })
    } catch (err) {
      if (prev) qc.setQueryData(key, prev)
      pushToast(err instanceof ApiError ? err.message : '切换出站模式失败', 'error')
    } finally {
      setApplyingMode(false)
    }
  }

  /* ---------- 全局出站选择（GLOBAL 组） ---------- */
  const globalGroup: ProxyItem | undefined = proxiesQuery.data?.proxies?.GLOBAL
  const globalOptions = arr<string>(globalGroup?.all)
  const [pendingGlobal, setPendingGlobal] = useState('')
  const [applyingGlobal, setApplyingGlobal] = useState(false)

  useEffect(() => {
    setPendingGlobal(str(globalGroup?.now, ''))
  }, [globalGroup?.now])

  const selectProxy = useSelectProxy()
  async function applyGlobal() {
    if (!pendingGlobal) return
    setApplyingGlobal(true)
    try {
      await selectProxy('GLOBAL', pendingGlobal)
      pushToast(`全局出站已切换为「${pendingGlobal}」${demoMode ? '（演示）' : ''}`, 'success')
    } catch (err) {
      pushToast(err instanceof ApiError ? err.message : '切换全局出站失败', 'error')
    } finally {
      setApplyingGlobal(false)
    }
  }

  const modeDirty = pendingMode !== serverMode
  const globalDirty = pendingGlobal !== str(globalGroup?.now, '') && !!pendingGlobal

  const online = !demoMode && !!config.baseUrl && !versionQuery.isError
  const link = useLiveStore((s) => s.link)
  const reconnecting = !demoMode && link === 'down'
  const connected = demoMode || (online && !reconnecting && !versionQuery.isError && versionQuery.data !== undefined)

  const downHistory = useMemo(() => traffic.history.map((h) => h.down), [traffic.history])
  const upHistory = useMemo(() => traffic.history.map((h) => h.up), [traffic.history])
  // 数字补间：每秒跳变的速率/计数平滑滚动
  const downFmt = formatRate(useTween(traffic.current.down, 800))
  const upFmt = formatRate(useTween(traffic.current.up, 800))
  const connCount = Math.round(useTween(conns.connections.length, 500))
  const dlTotal = useTween(conns.downloadTotal, 800)
  const ulTotal = useTween(conns.uploadTotal, 800)
  const memInuse = useTween(memory.inuse, 800)

  return (
    <>
      <div className="page-head">
        <h1>仪表盘</h1>
      </div>

      {!demoMode && !config.baseUrl && (
        <div className="banner warn">
          <span>尚未配置 mihomo 控制器地址，当前无法获取真实数据。</span>
          <span className="sp" />
          <a href="#/config">前往配置</a>
        </div>
      )}
      {!demoMode && config.baseUrl && versionQuery.isError && (
        <div className="banner warn">
          <span>连接失败：{versionQuery.error instanceof Error ? versionQuery.error.message : '未知错误'}</span>
        </div>
      )}

      <div className="stack">
        <div className="card row ctl-row">
          <b className="ctl-title">出站模式</b>
          <div className="ctl-body">
            <Segmented value={pendingMode} options={MODE_OPTIONS} onChange={setPendingMode} aria-label="出站模式" />
          </div>
          <ApplyButton dirty={modeDirty} pending={applyingMode} onClick={applyMode} />
        </div>

        <div className={`card row ctl-row${serverMode !== 'global' ? ' inactive' : ''}`}>
          <div className="ctl-title">
            <b>全局出站</b>
            {serverMode !== 'global' && <span className="ctl-hint">仅在「全局」模式下生效</span>}
          </div>
          <span className="sp" />
          <div className="field ctl-body ctl-select">
            <Select
              value={pendingGlobal}
              onChange={setPendingGlobal}
              options={globalOptions.map((name) => ({ value: name, label: name }))}
              placeholder="（暂无可选节点）"
              aria-label="全局出站节点"
            />
          </div>
          <ApplyButton dirty={globalDirty} pending={applyingGlobal} onClick={applyGlobal} />
        </div>

        <div className="card row">
          <span className={`dot ${connected ? 'ok live' : reconnecting ? 'warn live' : 'bad'}`} />
          <b style={{ fontWeight: 800 }}>{connected ? '运行中' : reconnecting ? '重连中…' : '未连接'}</b>
          <span className="sp" />
          <span className="run-indicator sub">
            内核版本：{str(versionQuery.data?.version, demoMode ? '演示版本' : '--')}
            {versionQuery.data?.meta ? ' · Meta' : ''}
          </span>
        </div>

        <div className="grid-2">
          <div className="stat-card">
            <div className="stat-k">
              <i className="ib">
                <Download size={14} />
              </i>
              下载
            </div>
            <div className="stat-v">
              {downFmt.value}
              <small>{downFmt.unit}</small>
            </div>
            <Sparkline data={downHistory} color="var(--dl)" capacity={TRAFFIC_HISTORY_LEN - 1} />
          </div>
          <div className="stat-card upload">
            <div className="stat-k">
              <i className="ib">
                <Upload size={14} />
              </i>
              上传
            </div>
            <div className="stat-v">
              {upFmt.value}
              <small>{upFmt.unit}</small>
            </div>
            <Sparkline data={upHistory} color="var(--ul)" capacity={TRAFFIC_HISTORY_LEN - 1} />
          </div>
        </div>

        <div className="grid-4">
          <div className="card mini-card">
            <div className="mini-k">活动连接</div>
            <div className="mini-v">{connCount}</div>
          </div>
          <div className="card mini-card">
            <div className="mini-k">累计下载</div>
            <div className="mini-v">{formatBytes(dlTotal)}</div>
          </div>
          <div className="card mini-card">
            <div className="mini-k">累计上传</div>
            <div className="mini-v">{formatBytes(ulTotal)}</div>
          </div>
          <div className="card mini-card">
            <div className="mini-k">内存占用</div>
            <div className="mini-v">{formatBytes(memInuse)}</div>
          </div>
        </div>
      </div>
    </>
  )
}
