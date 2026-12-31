/* ====== ApiLayer：唯一 HTTP 出口 ======
 * 全工程唯一 import fetch 的地方；业务代码想发请求只能经它（或 Runner）
 * 统一做：X-Backend-Target 头、错误结构 { msg, code }
 * 目标后端在请求时按运行时配置解析（端点显式 target → 所属项目 → 当前项目）
 */
import { getActiveBackend, resolveTarget } from './configStore.js'
import { authHeaders, onUnauthorized } from '../auth/auth.js'
import { getProjectAuth } from './registry.js'
import * as cacheStore from './cacheStore.js'
import { resolveHeaderBindings } from './bindings.js'

/** 统一请求头：后端地址头（请求时解析出的目标后端或当前项目后端）+ 可选扩展 */
function baseHeaders(extra = {}, target) {
  return { 'X-Backend-Target': target || getActiveBackend(), ...extra }
}

/** 解析端点生效的认证配置：
 * 端点显式 auth（字符串槽名 / { slot, prefix } / null 禁用）优先，否则继承项目级认证
 */
function authSpecOf(def) {
  if (def && Object.prototype.hasOwnProperty.call(def, 'auth')) {
    if (def.auth === null || def.auth === false || def.auth === '') return null
    if (typeof def.auth === 'string') return { slot: def.auth, prefix: def.authPrefix || '' }
    if (typeof def.auth === 'object') return def.auth
  }
  return def?.project ? getProjectAuth(def.project) : null
}

/** 从缓存槽取登录 token 加 Authorization 头（支持项目级 Bearer 前缀） */
function cacheAuthHeaders(def) {
  const spec = authSpecOf(def)
  if (!spec) return {}
  const slot = typeof spec === 'string' ? spec : spec.slot
  if (!slot) return {}
  const v = cacheStore.get(slot)
  const token = typeof v === 'string' ? v : v?.token
  if (!token) return {}
  const prefix = spec.prefix ?? ''
  return { Authorization: `${prefix}${token}` }
}

/** GET 拼 query：multi 参数按逗号拆分逐个 append，空值跳过 */
export function buildQuery(params, form) {
  const q = new URLSearchParams()
  for (const p of params) {
    const v = form[p.key]
    if (v === undefined || v === null || v === '') continue
    if (p.multi) {
      String(v)
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .forEach((s) => q.append(p.key, s))
    } else {
      q.set(p.key, String(v))
    }
  }
  const s = q.toString()
  return s ? `?${s}` : ''
}

/** POST 拼 body：multi 参数拆成数组，空值跳过 */
export function buildBody(params, form) {
  const body = {}
  for (const p of params) {
    const v = form[p.key]
    if (v === undefined || v === null || v === '') continue
    body[p.key] = p.multi ? String(v).split(',').map((s) => s.trim()).filter(Boolean) : v
  }
  return body
}

/** 包装错误：附上业务错误码 code，供前端识别 */
function wrapErr(rbody, fallbackMsg) {
  const e = new Error(rbody?.msg || fallbackMsg)
  e.code = rbody?.code
  return e
}

/** 按端点定义调用：走真实请求（X-Backend-Target 头决定后端，登录凭证经 auth 注入） */
export async function call(def, params) {
  const url = def.url + buildQuery(def.params, params)
  const payload = buildBody(def.params, params)
  const isGet = def.method === 'GET'
  const target = resolveTarget(def)
  // 可视化请求头绑定（项目级 + 端点级）；后应用，因此优先于默认认证头
  const logicHeaders = resolveHeaderBindings(def)
  const res = await fetch(isGet ? url : def.url, {
    method: def.method,
    headers: baseHeaders({ ...authHeaders(), ...cacheAuthHeaders(def), ...(isGet ? {} : { 'Content-Type': 'application/json' }), ...logicHeaders }, target),
    body: isGet ? undefined : JSON.stringify(payload),
  })
  if (res.status === 401) onUnauthorized() // 凭证过期：清旧 token 自动重登（未开启自动登录时静默）
  const rbody = await res.json().catch(() => null)
  if (!res.ok || (rbody && rbody.isOk === false)) {
    throw wrapErr(rbody, `${def.url} -> ${res.status}`)
  }
  return rbody?.result ?? rbody
}

/** 二进制下载：响应为字节流（Content-Disposition 带文件名），触发浏览器下载，返回下载摘要 */
export async function download(def, params) {
  const target = resolveTarget(def)
  const logicHeaders = resolveHeaderBindings(def)
  const res = await fetch(def.url, {
    method: 'POST',
    headers: baseHeaders({ ...authHeaders(), ...cacheAuthHeaders(def), 'Content-Type': 'application/json', ...logicHeaders }, target),
    body: JSON.stringify(buildBody(def.params, params)),
  })
  if (res.status === 401) onUnauthorized()
  if (!res.ok) {
    const rbody = await res.json().catch(() => null)
    throw wrapErr(rbody, `${def.url} -> ${res.status}`)
  }
  const blob = await res.blob()
  const cd = res.headers.get('Content-Disposition') || ''
  const m = /filename\*=UTF-8''([^;]+)/.exec(cd) || /filename="?([^";]+)"?/.exec(cd)
  const fileName = m ? decodeURIComponent(m[1]) : 'report.pdf'
  return saveBlob(blob, fileName)
}

/** Blob → 浏览器下载（mock 与真实下载共用） */
function saveBlob(blob, fileName) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = fileName
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
  return { downloaded: fileName, size: blob.size }
}
