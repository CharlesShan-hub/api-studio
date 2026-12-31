/* ====== Runner：统一执行 ======
 * 所有「执行端点」（用户点执行 / preload / pick / 依赖喂数）都走这里：
 * 声明式校验 → 组装请求 → ApiLayer → 写缓存 → 记历史
 */
import { evaluate } from './validators.js'
import { call, download, buildBody, buildQuery } from './apiLayer.js'
import * as cacheStore from './cacheStore.js'
import { start } from './history.js'
import { getEndpoint } from './registry.js'
import { getByPath } from './jsonPath.js'
import { applyInputBindings, applyOutputBindings } from './bindings.js'

/** 按端点定义写缓存（key → value 扁平 JSON 映射）：
 * - cache: 'key' → 整个返回值存到 key
 * - cache: { slot, pick } → 旧写法兼容：取 pick 路径后存到 slot
 * - cache: { 'token.login': 'data.token', 'token.refresh': 'data.refreshToken' } → 多 key 写入，key 为缓存键，value 为响应 JSON 路径
 * - cache: [{ key/slot, from/pick }] → 多行数组写法，路径为空存整个返回值
 */
export function applyCache(def, result) {
  const c = def.cache
  if (!c) return
  const write = (key, path) => {
    const k = String(key ?? '').trim()
    if (!k) return
    const value = path ? getByPath(result, path) : result
    if (value !== undefined) cacheStore.set(k, value)
  }
  if (typeof c === 'string') {
    write(c, '')
    return
  }
  if (Array.isArray(c)) {
    for (const row of c) {
      if (!row || typeof row !== 'object') continue
      write(row.key ?? row.slot, row.from ?? row.pick ?? '')
    }
    return
  }
  if (typeof c === 'object') {
    if (typeof c.slot === 'string') {
      // 兼容旧写法 { slot, pick }；pick 现在也支持嵌套 JSON 路径
      write(c.slot, c.pick ?? '')
      return
    }
    for (const [key, source] of Object.entries(c)) {
      const path = typeof source === 'string' ? source : source?.from ?? source?.pick ?? ''
      write(key, path)
    }
  }
}

/** 执行端点定义，返回结果；失败抛 { msg, code } */
export async function execute(def, form = {}, { silent = false } = {}) {
  // 请求前应用可视化输入绑定（缓存槽 -> 表单参数）；无绑定时无副作用
  applyInputBindings(def, form)
  const t0 = performance.now()
  const rec = start(def.id, { ...form })
  try {
    const err = evaluate(def.validate, form)
    if (err) throw { msg: err }

    // 预载：执行主体前自动运行依赖端点（结果写缓存），失败不阻断主调用
    if (def.preload?.length) {
      for (const s of def.preload) {
        const d = getEndpoint(s.cmd)
        if (!d) continue
        try {
          await execute(d, {}, { silent: true })
        } catch {
          /* 预载失败不阻断 */
        }
      }
    }

    let result
    const mode = def.mode || 'json'
    if (mode === 'download') {
      result = await download(def, form)
    } else if (mode === 'ws') {
      // WS 模式：不发 HTTP，把表单参数透传给结果视图，由视图内部建立连接订阅
      result = buildBody(def.params, form)
    } else if (mode === 'bare') {
      result = await bareFetch(def, form)
    } else {
      result = await call(def, form)
    }
    applyCache(def, result)
    applyOutputBindings(def, result)
    rec.ok(result, Math.round(performance.now() - t0))
    return result
  } catch (e) {
    rec.err(e, Math.round(performance.now() - t0))
    throw e
  }
}

/** bare 模式：同源请求，不带后端目标头（无鉴权场景，v1 占位保留） */
async function bareFetch(def, form) {
  const res = await fetch(def.url + buildQuery(def.params, form))
  const rbody = await res.json().catch(() => null)
  if (!res.ok || (rbody && rbody.isOk === false)) {
    const e = new Error(rbody?.msg || `${def.url} -> ${res.status}`)
    e.code = rbody?.code
    throw e
  }
  return rbody?.result ?? rbody
}

export const runner = { execute, applyCache }
