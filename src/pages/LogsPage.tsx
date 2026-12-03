import { memo, useDeferredValue, useMemo, useState } from 'react'
import { useLogs } from '@/hooks/useLogs'
import SearchBox from '@/components/SearchBox'
import { formatTime } from '@/utils/format'
import { str } from '@/utils/safe'
import { Pause, Play, Trash2 } from '@/components/icons'
import type { LogEntry } from '@/types/mihomo'

const LOG_LEVELS = [
  { value: '', label: '全部' },
  { value: 'info', label: '信息' },
  { value: 'warning', label: '警告' },
  { value: 'error', label: '错误' },
  { value: 'debug', label: '调试' },
]

const RENDER_LIMIT = 200

const LogLine = memo(function LogLine({ entry }: { entry: LogEntry }) {
  const type = str(entry.type, 'info')
  return (
    <div className="log-line">
      <span className="time">{formatTime(entry.time)}</span>
      <span className={`level-tag ${type}`}>{type}</span>
      <span className="payload">{str(entry.payload)}</span>
    </div>
  )
})

/** 日志页：实时日志（WebSocket /logs?level=），支持选择级别、暂停、清空、搜索。 */
export default function LogsPage() {
  const [keyword, setKeyword] = useState('')
  const deferredKeyword = useDeferredValue(keyword)
  const { logs, level, paused, setLevel, setPaused, clear } = useLogs()

  // 最新在上；只渲染最近 RENDER_LIMIT 条，缓冲区仍保留 500 条供搜索
  const visible = useMemo(() => {
    const kw = deferredKeyword.trim().toLowerCase()
    const list = kw ? logs.filter((l) => str(l.payload).toLowerCase().includes(kw)) : logs
    return list.slice(-RENDER_LIMIT).reverse()
  }, [logs, deferredKeyword])

  return (
    <>
      <div className="page-head">
        <h1>日志</h1>
      </div>

      <div className="observe-toolbar">
        <SearchBox value={keyword} onChange={setKeyword} placeholder="搜索日志内容…" />
        <div className="field" style={{ minWidth: 110 }}>
          <select value={level} onChange={(e) => setLevel(e.target.value)} aria-label="日志级别">
            {LOG_LEVELS.map((l) => (
              <option key={l.value} value={l.value}>
                {l.label}
              </option>
            ))}
          </select>
        </div>
        <button type="button" className="pill-btn tap" onClick={() => setPaused(!paused)}>
          {paused ? <Play size={14} style={{ marginRight: 4 }} /> : <Pause size={14} style={{ marginRight: 4 }} />}
          {paused ? '继续' : '暂停'}
        </button>
        <button type="button" className="pill-btn tap" onClick={clear}>
          <Trash2 size={14} style={{ marginRight: 4 }} />
          清空
        </button>
      </div>

      <div className="card log-console" role="log" aria-live={paused ? 'off' : 'polite'}>
        {visible.length === 0 ? (
          <div className="empty-state">
            <div>暂无日志</div>
          </div>
        ) : (
          visible.map((l) => <LogLine key={l.id} entry={l} />)
        )}
      </div>
    </>
  )
}
