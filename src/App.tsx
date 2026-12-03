import { Suspense, useEffect, useState } from 'react'
import { QueryClientProvider } from '@tanstack/react-query'
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { watchSystemTheme } from '@/stores/themeStore'
import { useServerStore } from '@/stores/serverStore'
import { createQueryClient } from '@/api/queryClient'
import AppLayout from '@/components/AppLayout'
import ToastHost from '@/components/ToastHost'
import LinkBanner from '@/components/LinkBanner'
import ConnectWizard from '@/components/ConnectWizard'
import LiveDataBridge from '@/components/LiveDataBridge'
import Presence from '@/components/Presence'
import PageSkeleton from '@/components/PageSkeleton'
import { pages, preloadAllPages } from '@/pages/routes'

const queryClient = createQueryClient()

export default function App() {
  const hasConfigured = useServerStore((s) => s.hasConfigured)
  const [wizardOpen, setWizardOpen] = useState(!hasConfigured)

  useEffect(() => watchSystemTheme(), [])
  useEffect(() => preloadAllPages(), [])

  useEffect(() => {
    if (!hasConfigured) setWizardOpen(true)
  }, [hasConfigured])

  // 主题类名由 themeStore 同步写到 <html> 上（见 applyThemeToDom），不再用 effect 延后设置

  return (
    <QueryClientProvider client={queryClient}>
      <LiveDataBridge />
      <HashRouter>
        <div className="app-root">
          <div className="app-bg" aria-hidden="true">
            <i className="s1" />
            <i className="s2" />
            <i className="s3" />
            <i className="s4" />
          </div>
          <AppLayout>
            <Suspense fallback={<PageSkeleton />}>
              <Routes>
                <Route path="/" element={<Navigate to="/dashboard" replace />} />
                <Route path="/dashboard" element={<pages.dashboard />} />
                <Route path="/proxies" element={<pages.proxies />} />
                <Route path="/connections" element={<pages.connections />} />
                <Route path="/rules" element={<pages.rules />} />
                <Route path="/logs" element={<pages.logs />} />
                <Route path="/config" element={<pages.config />} />
                <Route path="*" element={<Navigate to="/dashboard" replace />} />
              </Routes>
            </Suspense>
          </AppLayout>
          <ToastHost />
          <LinkBanner />
          <Presence when={wizardOpen}>
            <ConnectWizard onClose={() => setWizardOpen(false)} />
          </Presence>
        </div>
      </HashRouter>
    </QueryClientProvider>
  )
}
