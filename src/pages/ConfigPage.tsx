import { useState } from 'react'
import { useServerStore, normalizeBaseUrl } from '@/stores/serverStore'
import { useThemeStore } from '@/stores/themeStore'
import { useUiStore } from '@/stores/uiStore'
import { useTestConnection } from '@/hooks/useTestConnection'
import { useVersionQuery } from '@/hooks/useMihomoQueries'
import { Api, ApiError } from '@/api/client'
import Segmented from '@/components/Segmented'
import ApplyButton from '@/components/ApplyButton'
import Switch from '@/components/Switch'
import ConfirmModal from '@/components/ConfirmModal'
import Presence from '@/components/Presence'
import { withThemeTransition } from '@/lib/motion'
import type { ThemeMode } from '@/types/mihomo'
import { Database, RotateCcw, Server, ShieldAlert } from '@/components/icons'

const THEME_OPTIONS: { value: ThemeMode; label: string }[] = [
  { value: 'auto', label: '自动' },
  { value: 'light', label: '明亮' },
  { value: 'dark', label: '暗色' },
]

/**
 * 配置页：连接地址与 secret 编辑和测试连接、主题切换、重载配置、
 * 刷新 GeoIP 数据库、重启核心、版本信息、演示模式。危险操作需二次确认。
 */
export default function ConfigPage() {
  const { config, setConfig, demoMode, setDemoMode } = useServerStore()
  const { mode: themeMode, setMode: setThemeMode } = useThemeStore()
  const pushToast = useUiStore((s) => s.pushToast)
  const { test, testing } = useTestConnection()
  const versionQuery = useVersionQuery()

  const [baseUrl, setBaseUrl] = useState(config.baseUrl)
  const [secret, setSecret] = useState(config.secret)
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null)

  const connDirty = normalizeBaseUrl(baseUrl) !== config.baseUrl || secret !== config.secret

  async function handleTest() {
    const r = await test(normalizeBaseUrl(baseUrl), secret)
    setTestResult(r)
  }

  function applyConnection() {
    setConfig({ baseUrl: normalizeBaseUrl(baseUrl), secret })
    pushToast('已保存连接设置', 'success')
  }

  /* ---------- 危险操作：重载配置 / 刷新 GeoIP / 重启核心 ---------- */
  type DangerAction = 'reload' | 'geo' | 'restart' | null
  const [confirmAction, setConfirmAction] = useState<DangerAction>(null)
  const [actionPending, setActionPending] = useState(false)

  async function runDangerAction() {
    if (!confirmAction) return
    setActionPending(true)
    try {
      if (demoMode) {
        await new Promise((r) => setTimeout(r, 500))
      } else if (confirmAction === 'reload') {
        await Api.reloadConfigs(config.baseUrl, config.secret)
      } else if (confirmAction === 'geo') {
        await Api.updateGeoDatabases(config.baseUrl, config.secret)
      } else if (confirmAction === 'restart') {
        await Api.restartCore(config.baseUrl, config.secret)
      }
      const labels: Record<string, string> = { reload: '重载配置', geo: '刷新 GeoIP 数据库', restart: '重启核心' }
      pushToast(`${labels[confirmAction]}已执行`, 'success')
      setConfirmAction(null)
    } catch (err) {
      pushToast(err instanceof ApiError ? err.message : '操作失败', 'error')
    } finally {
      setActionPending(false)
    }
  }

  const ACTION_META: Record<string, { title: string; desc: string }> = {
    reload: { title: '重载配置？', desc: '将强制重新应用一次完整配置（PUT /configs?force=true），短时间内可能影响现有连接。' },
    geo: { title: '刷新 GeoIP 数据库？', desc: '将从远端下载并更新 GeoIP / GeoSite 数据库，视网络情况可能耗时较长。' },
    restart: { title: '重启核心？', desc: '将重启 mihomo 核心进程，期间所有连接会被中断，面板也会短暂失去连接。' },
  }

  return (
    <>
      <div className="page-head">
        <h1>配置</h1>
      </div>

      <div className="settings-section">
        <h3>
          <Server size={15} style={{ verticalAlign: '-2px', marginRight: 6 }} />
          连接设置
        </h3>
        <div className="card" style={{ padding: 18 }}>
          <div className="stack">
            <div className="field">
              <label htmlFor="cfg-baseurl">控制器地址（external-controller）</label>
              <input
                id="cfg-baseurl"
                value={baseUrl}
                onChange={(e) => setBaseUrl(e.target.value)}
                placeholder="http://127.0.0.1:9090"
                inputMode="url"
                autoComplete="off"
              />
            </div>
            <div className="field">
              <label htmlFor="cfg-secret">密钥（secret）</label>
              <input
                id="cfg-secret"
                type="password"
                value={secret}
                onChange={(e) => setSecret(e.target.value)}
                placeholder="与 mihomo 配置文件中 secret 字段一致"
                autoComplete="off"
              />
            </div>
            {testResult && (
              <div className={`banner ${testResult.ok ? 'info' : 'warn'}`} role="status">
                {testResult.message}
              </div>
            )}
            <div className="row compact" style={{ padding: 0 }}>
              <button type="button" className="pill-btn tap" onClick={handleTest} disabled={testing}>
                {testing ? '测试中…' : '测试连接'}
              </button>
              <span className="sp" />
              <ApplyButton dirty={connDirty} onClick={applyConnection} label="保存" />
            </div>
          </div>
        </div>
      </div>

      <div className="settings-section">
        <h3>演示模式</h3>
        <div className="card row">
          <div>
            <div style={{ fontWeight: 600 }}>未连接时用模拟数据预览界面</div>
            <div className="hint">开启后所有页面展示模拟数据，不会对真实服务器发起写操作</div>
          </div>
          <span className="sp" />
          <Switch checked={demoMode} onChange={setDemoMode} aria-label="演示模式" />
        </div>
      </div>

      <div className="settings-section">
        <h3>外观</h3>
        <div className="card row">
          <b style={{ fontSize: 15, fontWeight: 700 }}>
            主题
          </b>
          <span className="sp" />
          <Segmented value={themeMode} options={THEME_OPTIONS} onChange={(m) => withThemeTransition(() => setThemeMode(m))} aria-label="主题模式" />
        </div>
      </div>

      <div className="settings-section">
        <h3>
          <ShieldAlert size={15} style={{ verticalAlign: '-2px', marginRight: 6 }} />
          核心操作（危险）
        </h3>
        <div className="card danger-row" style={{ padding: 6 }}>
          <div className="row compact">
            <div>
              <div style={{ fontWeight: 600 }}>重载配置</div>
              <div className="hint">PUT /configs?force=true</div>
            </div>
            <span className="sp" />
            <button type="button" className="pill-btn danger tap" onClick={() => setConfirmAction('reload')}>
              <RotateCcw size={14} style={{ marginRight: 4 }} />
              重载
            </button>
          </div>
          <div className="row compact">
            <div>
              <div style={{ fontWeight: 600 }}>刷新 GeoIP 数据库</div>
              <div className="hint">POST /configs/geo</div>
            </div>
            <span className="sp" />
            <button type="button" className="pill-btn danger tap" onClick={() => setConfirmAction('geo')}>
              <Database size={14} style={{ marginRight: 4 }} />
              刷新
            </button>
          </div>
          <div className="row compact">
            <div>
              <div style={{ fontWeight: 600 }}>重启核心</div>
              <div className="hint">POST /restart</div>
            </div>
            <span className="sp" />
            <button type="button" className="pill-btn danger tap" onClick={() => setConfirmAction('restart')}>
              <ShieldAlert size={14} style={{ marginRight: 4 }} />
              重启
            </button>
          </div>
        </div>
      </div>

      <div className="settings-section">
        <h3>关于</h3>
        <div className="card" style={{ padding: 18 }}>
          <div className="version-info">
            <span>
              内核版本：<b>{versionQuery.data?.version ?? (demoMode ? '演示版本' : '--')}</b>
            </span>
            <span>
              Meta：<b>{versionQuery.data?.meta ? '是' : '否'}</b>
            </span>
            <span>
              Premium：<b>{versionQuery.data?.premium ? '是' : '否'}</b>
            </span>
            <span>
              面板版本：<b>1.0.0</b>
            </span>
          </div>
        </div>
      </div>

      <Presence when={!!confirmAction}>
        {confirmAction && (
        <ConfirmModal
          title={ACTION_META[confirmAction].title}
          description={ACTION_META[confirmAction].desc}
          danger
          pending={actionPending}
          confirmLabel="确认执行"
          onConfirm={runDangerAction}
          onCancel={() => setConfirmAction(null)}
        />
        )}
      </Presence>
    </>
  )
}
