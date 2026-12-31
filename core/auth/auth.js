/* ====== SSO 登录态管理 ======
 * 链路：启动 → ensureLogin() → 有 token 放行；否则先走后门自动登录（devLogin 静默拿 token）
 *       → 404 才跳认证中心（ticket 换 token）
 * 配置读取运行时 configStore.auth：前端保存后立即生效；false 时完全跳过登录，全部静默放行
 * auth 请求同样带 X-Backend-Target 头（vite 代理动态转发），路径前缀见 vite.config.js
 */
import { ref } from 'vue'
import { config, getActiveBackend } from '../engine/configStore.js'

let redirecting = false // 防止并发 401 触发多次跳转

function cfg() {
  return config.auth || {}
}

function tokenKey() {
  return cfg().tokenKey || 'apiStudioToken'
}

/** 用户手动退出标记的 sessionStorage 键（本次会话不再静默自动登录） */
function loggedOutKey() {
  return `${tokenKey()}LoggedOut`
}

function backendHeaders(extra = {}) {
  return { 'X-Backend-Target': getActiveBackend(), ...extra }
}

export function getToken() {
  return localStorage.getItem(tokenKey()) || ''
}

/** 全局响应式登录态（顶栏等 UI 用它自动刷新；业务请求仍读 localStorage） */
export const loggedIn = ref(!!getToken())

/** 是否处于「用户已退出」状态（退出后本次会话内不自动登录） */
export function isLoggedOut() {
  return sessionStorage.getItem(loggedOutKey()) === '1'
}

/** 设置/清除退出标记；拿到新 token 时清掉，恢复自动登录 */
export function markLoggedOut(v) {
  if (v) sessionStorage.setItem(loggedOutKey(), '1')
  else sessionStorage.removeItem(loggedOutKey())
}

/** 写入 / 清除 token（拿到新 token 即清退出标记并同步 UI） */
export function setToken(t) {
  const key = tokenKey()
  if (t) {
    localStorage.setItem(key, t)
    markLoggedOut(false)
  } else {
    localStorage.removeItem(key)
  }
  loggedIn.value = !!t
}

/** 注入到业务请求头的登录凭证（token-name 可配，默认 Authorization） */
export function authHeaders() {
  const t = getToken()
  return t ? { [cfg().tokenHeader || 'Authorization']: t } : {}
}

/** 认证中心回调的 ticket 换登录 token（token 在 result.token，兼容裸返回） */
async function loginByTicket(ticket) {
  const res = await fetch(`${cfg().loginUrl || '/loginByTicket'}?ticket=${encodeURIComponent(ticket)}`, { headers: backendHeaders() })
  const body = await res.json().catch(() => null)
  if (!res.ok || !body || body.isOk === false) {
    throw new Error(`ticket 登录失败：${body?.msg || res.status}`)
  }
  setToken(body?.result?.token ?? body?.token)
}

/** 自动登录：走后门 devLogin 静默拿 token（调试 / mock 后端存在时）；404 返回 false 落正式 SSO */
async function tryAutoLogin() {
  try {
    const res = await fetch(cfg().devLoginUrl || '/devLogin', {
      method: 'POST',
      headers: backendHeaders({ 'Content-Type': 'application/json' }),
      body: '{}',
    })
    if (res.status === 404) return false
    const body = await res.json().catch(() => null)
    const token = body?.result?.token ?? body?.token
    if (res.ok && token) {
      setToken(token)
      return true
    }
    return false
  } catch {
    return false
  }
}

/** 跳认证中心：取授权地址（后端 getSsoAuthUrl 拼接，回调地址 = 当前页） */
async function redirectToSso() {
  if (redirecting) return
  redirecting = true
  const loginUrl = location.origin + location.pathname
  const res = await fetch(`${cfg().ssoUrl || '/getSsoAuthUrl'}?loginUrl=${encodeURIComponent(loginUrl)}`, { headers: backendHeaders() })
  const body = await res.json().catch(() => null)
  if (res.ok && body && body.isOk !== false && body.result) {
    location.href = body.result
  } else {
    redirecting = false
    throw new Error(`获取 SSO 登录地址失败：${body?.msg || res.status}（后端是否已启动？）`)
  }
}

/** 启动守卫（main.js 按配置调用）：ticket 回调 → 有 token 放行 → 自动登录 → 跳 SSO */
export async function ensureLogin() {
  loggedIn.value = !!getToken()
  if (!cfg().enabled) return // 未开启自动登录：直接放行
  const url = new URL(location.href)
  const ticket = url.searchParams.get('ticket')
  if (ticket) {
    await loginByTicket(ticket)
    url.searchParams.delete('ticket')
    history.replaceState(null, '', url) // 地址栏不留 ticket
    return
  }
  if (getToken()) return
  if (isLoggedOut()) return // 用户手动退出过：保持未登录，不再静默自动登录
  if (await tryAutoLogin()) return // 本地联调：走后门静默拿 token；404 → 落正式 SSO
  await redirectToSso()
}

/** 业务请求收到 401 时调用：清旧 token 重走登录（开启自动登录时生效） */
export function onUnauthorized() {
  if (!cfg().enabled) return
  if (redirecting) return
  if (isLoggedOut()) return // 已退出：401 静默失败，不自动重新登录
  setToken('')
  tryAutoLogin()
    .then((ok) => { if (!ok) return redirectToSso() })
    .catch((e) => { redirecting = false; console.error(e) })
}
