/**
 * 简单的“测试连接”逻辑：调用 /version，成功即视为连接可用。
 * 供首次连接向导和设置页复用。
 */
import { useState } from 'react'
import { Api, ApiError } from '@/api/client'

export interface TestConnectionResult {
  ok: boolean
  message: string
}

export function useTestConnection() {
  const [testing, setTesting] = useState(false)

  async function test(baseUrl: string, secret: string): Promise<TestConnectionResult> {
    setTesting(true)
    try {
      const v = await Api.getVersion(baseUrl, secret)
      const versionText = typeof v?.version === 'string' ? v.version : '未知版本'
      return { ok: true, message: `连接成功，内核版本：${versionText}` }
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : String(err)
      return { ok: false, message: msg }
    } finally {
      setTesting(false)
    }
  }

  return { test, testing }
}
