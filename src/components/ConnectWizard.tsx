import { useState } from 'react'
import { useLeaving } from './presenceContext'
import { useBackClose } from '@/hooks/useBackClose'
import { useServerStore, normalizeBaseUrl } from '@/stores/serverStore'
import { useTestConnection } from '@/hooks/useTestConnection'
import { useUiStore } from '@/stores/uiStore'
import Switch from './Switch'
import { Plug } from './icons'

interface ConnectWizardProps {
  onClose: () => void
}

/**
 * 首次打开时的连接向导弹窗：填写 baseUrl / secret，测试连接，或直接开启演示模式预览界面。
 */
export default function ConnectWizard({ onClose }: ConnectWizardProps) {
  const leaving = useLeaving()
  useBackClose(!leaving, onClose)
  const { config, setConfig, demoMode, setDemoMode } = useServerStore()
  const { test, testing } = useTestConnection()
  const pushToast = useUiStore((s) => s.pushToast)

  const [baseUrl, setBaseUrl] = useState(config.baseUrl || 'http://127.0.0.1:9090')
  const [secret, setSecret] = useState(config.secret || '')
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null)

  async function handleTestAndSave() {
    const normalized = normalizeBaseUrl(baseUrl)
    const r = await test(normalized, secret)
    setResult(r)
    if (r.ok) {
      setConfig({ baseUrl: normalized, secret })
      setDemoMode(false)
      pushToast('已连接到 mihomo 控制器', 'success')
      onClose()
    }
  }

  function handleSaveWithoutTest() {
    setConfig({ baseUrl: normalizeBaseUrl(baseUrl), secret })
    setDemoMode(false)
    onClose()
  }

  function handleUseDemo() {
    setDemoMode(true)
    pushToast('已开启演示模式，当前展示的是模拟数据', 'info')
    onClose()
  }

  return (
    <div className={`modal-mask${leaving ? ' leaving' : ''}`}>
      <div className="modal-box" role="dialog" aria-modal="true" aria-label="连接到 mihomo">
        <h2>
          <Plug size={18} style={{ verticalAlign: '-3px', marginRight: 6 }} />
          连接到 mihomo
        </h2>
        <div className="modal-desc">
          填写 mihomo（Clash Meta）的 external-controller 地址与 secret 即可开始使用。也可以先用
          “演示模式” 预览界面功能。
        </div>

        <div className="stack">
          <div className="field">
            <label htmlFor="wizard-baseurl">控制器地址（external-controller）</label>
            <input
              id="wizard-baseurl"
              value={baseUrl}
              onChange={(e) => setBaseUrl(e.target.value)}
              placeholder="http://127.0.0.1:9090"
              autoComplete="off"
              inputMode="url"
            />
            <span className="hint">例如 http://127.0.0.1:9090 或 https://your-domain:9090</span>
          </div>
          <div className="field">
            <label htmlFor="wizard-secret">密钥（secret，可留空）</label>
            <input
              id="wizard-secret"
              value={secret}
              onChange={(e) => setSecret(e.target.value)}
              placeholder="与 mihomo 配置文件中 secret 字段一致"
              type="password"
              autoComplete="off"
            />
          </div>

          {result && (
            <div className={`banner ${result.ok ? 'info' : 'warn'}`} role="status">
              {result.message}
            </div>
          )}

          <div className="row compact card-solid" style={{ justifyContent: 'space-between' }}>
            <div>
              <div style={{ fontWeight: 600 }}>演示模式</div>
              <div className="hint">未连接时也能用模拟数据预览全部界面</div>
            </div>
            <Switch checked={demoMode} onChange={setDemoMode} aria-label="演示模式" />
          </div>
        </div>

        <div className="modal-actions" style={{ flexWrap: 'wrap' }}>
          <button type="button" className="pill-btn tap" onClick={handleUseDemo}>
            使用演示模式
          </button>
          <button type="button" className="pill-btn tap" onClick={handleSaveWithoutTest}>
            直接保存
          </button>
          <button type="button" className="pill-btn primary tap" onClick={handleTestAndSave} disabled={testing}>
            {testing ? '测试中…' : '测试并连接'}
          </button>
        </div>
      </div>
    </div>
  )
}
