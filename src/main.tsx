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
