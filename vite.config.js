import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import httpProxy from 'http-proxy'
import { readFileSync } from 'node:fs'

// projects.json / default.config.js 只作为程序默认基线；运行期项目与后端配置由前端 configStore 管理
// 请求带 X-Backend-Target 头（host:port）时动态转发到该后端，避免直连跨域（支持自定义 Swagger / SSO 路径）
// 未带该头的请求仅对下列默认后端前缀转发，并回退到 projects.json 默认项目的后端地址
const BACKEND_PREFIXES = ['/api', '/v3/api-docs', '/devLogin', '/loginByTicket', '/getSsoAuthUrl']
const PROJECTS = JSON.parse(readFileSync(new URL('./projects.json', import.meta.url), 'utf-8'))
const DEFAULT_TARGET =
  PROJECTS.projects.find((p) => p.id === PROJECTS.defaultProject)?.backend || 'localhost:7002'

const proxy = httpProxy.createProxyServer({ changeOrigin: true })
proxy.on('error', (err, req, res) => {
  if (!res.headersSent) {
    res.writeHead(502, { 'Content-Type': 'application/json' })
  }
  res.end(JSON.stringify({ code: 502, message: `后端代理失败：${err.message}` }))
})

/** 动态后端转发插件：按请求头 X-Backend-Target 选择目标地址 */
function backendProxy() {
  return {
    name: 'backend-dynamic-proxy',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const prefix = BACKEND_PREFIXES.find((p) => req.url.startsWith(p))
        // 前端运行时配置通过该请求头指定任意目标后端与路径（含用户自定义的 Swagger / SSO 地址）
        const target = req.headers['x-backend-target']
        if (!prefix && !target) return next()
        proxy.web(req, res, { target: `http://${target || DEFAULT_TARGET}` })
      })
    },
  }
}

export default defineConfig({
  plugins: [vue(), backendProxy()],
  server: {
    host: true,
    port: 8002,
  },
})
