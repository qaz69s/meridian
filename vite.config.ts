import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'node:path'

// https://vitejs.dev/config/
// base 使用相对路径 './'，使构建产物可以被放进任意子目录（例如直接用文件管理器
// 或 nginx 的某个子路径托管），不依赖固定的站点根路径。
export default defineConfig({
  base: './',
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
  },
  server: {
    port: 5173,
    host: true,
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    // 第三方库单独成包：业务代码更新时，浏览器仍可复用已缓存的 vendor 文件（带内容哈希，可长期缓存）
    rollupOptions: {
      output: {
        manualChunks: {
          react: ['react', 'react-dom', 'react-router-dom'],
          data: ['@tanstack/react-query', 'zustand'],
        },
      },
    },
  },
})
