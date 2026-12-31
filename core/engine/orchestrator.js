/* ====== 编排器：API 间调用三件套 ======
 * preload  进入端点时预载依赖端点（有缓存命中可跳过，map 回填表单）
 * pick     下拉选中时自动调依赖端点，结果按 fill 映射回填表单
 * depends  表单用到某缓存槽且槽为空时，自动静默调来源端点喂数
 * 全部走 runner.execute，保证请求 / 错误 / 缓存 / 历史逻辑只有一份
 */
import { getEndpoint } from './registry.js'
import * as cacheStore from './cacheStore.js'
import { toast } from './toast.js'
import { runner } from './runner.js'

/** 声明式选项生成：静态 options 或缓存槽映射（parents 链定位树形子级；locals 覆盖父级值，供高级区本地选择用） */
export function resolveOptions(p, form, locals = {}) {
  if (p.options) return p.options.map((o) => ({ label: o.l, value: o.v }))
  if (!p.source) return []
  const data = cacheStore.get(p.source.slot)
  if (!data) return []
  const src = p.source
  let nodes = data
  let child = null
  if (src.parents) {
    for (const pk of src.parents) {
      const valField = child ? child.value : src.value
      const node = nodes.find((n) => String(n[valField]) === String(locals[pk] ?? form[pk]))
      child = child ? child.children : src.children
      nodes = node && child ? node[child.key] || [] : []
    }
  }
  // 扁平化：把顶层每个节点的子级数组拼成选项（如厂站列表 → 全量母线）
  if (src.flatten) {
    const { key, label, value } = src.flatten
    const out = []
    for (const n of nodes) for (const c of n[key] || []) out.push({ label: c[label], value: c[value] })
    return out
  }
  const labelField = child ? child.label : src.label
  const valueField = child ? child.value : src.value
  return (nodes || []).map((o) => ({ label: o[labelField], value: o[valueField] }))
}

/** preload 单对象 → 数组 */
function normalizePreload(preload) {
  if (!preload) return []
  return Array.isArray(preload) ? preload : [preload]
}

/** 预载：进入端点时执行依赖端点，可选回填左侧表单 */
export async function preload(def, form, { force = false } = {}) {
  for (const s of normalizePreload(def.preload)) {
    const d = getEndpoint(s.cmd)
    if (!d) continue
    let result = null
    if (!force && s.cache) {
      const slot = cacheStore.cacheTarget(d)
      result = slot ? cacheStore.get(slot) : null
    }
    if (result == null) {
      const p = typeof s.params === 'function' ? s.params(form) : s.params
      result = await runner.execute(d, p || {}, { silent: true })
    }
    if (typeof s.map === 'function') Object.assign(form, s.map(result) || {})
    else if (s.fill) Object.assign(form, s.fill)
  }
}

/** pick 联动：选中参数触发依赖端点，结果回填表单（失败静默 toast，不阻断） */
export async function pick(def, form, p) {
  const pk = def.pick
  if (!pk || pk.on !== p.key) return
  const d = pk.cmd ? getEndpoint(pk.cmd) : def
  try {
    const result = await runner.execute(d, form, { silent: true })
    if (pk.fill && result != null) {
      const row = Array.isArray(result) ? result[0] : result
      for (const [k, src] of Object.entries(pk.fill)) form[k] = row?.[src]
    }
  } catch (e) {
    toast(e?.msg || '联动加载失败', 'error')
  }
}

/** depends 自动喂数：对带 source 的参数，槽为空且 schema 声明来源时静默执行来源端点 */
const inflight = new Set()

export async function depends(params) {
  const jobs = []
  for (const p of params) {
    if (!p.source) continue
    const slot = p.source.slot
    if (cacheStore.has(slot) || inflight.has(slot)) continue
    const src = cacheStore.schemaOf()[slot]?.source
    const d = src ? getEndpoint(src) : null
    if (!d) continue
    inflight.add(slot)
    jobs.push(
      runner
        .execute(d, {}, { silent: true })
        .catch((e) => toast(e?.msg || `「${slot}」自动喂数失败`, 'error'))
        .finally(() => inflight.delete(slot)),
    )
  }
  await Promise.all(jobs)
}
