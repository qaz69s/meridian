import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import '@/styles/theme.css'
import '@/styles/layout.css'
import '@/styles/components.css'
import '@/styles/pages.css'
import '@/styles/motion.css'

const rootEl = document.getElementById('root')
if (!rootEl) {
  throw new Error('未找到 #root 节点，页面无法启动')
}

ReactDOM.createRoot(rootEl).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)

// PWA：生产环境注册 service worker（可安装到桌面、离线也能打开界面）
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      /* 不支持或非安全上下文时静默跳过 */
    })
  })
}
