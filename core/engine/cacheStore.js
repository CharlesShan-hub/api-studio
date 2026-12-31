/* ====== 缓存槽 ======
 * 具名缓存 Map（响应式）：端点声明 cache 后，Runner 执行成功自动写入
 * CACHE_SCHEMA 由业务层声明：槽名 → { source: 来源端点 id, ttl: 过期毫秒 }
 */
import { reactive } from 'vue'

export const slots = reactive(new Map())
const meta = new Map() // 槽名 → { ts, ttl }，用于 ttl 过期判断

let schema = {}

export function registerCacheSchema(s) {
  schema = { ...schema, ...s }
}

export function schemaOf() {
  return schema
}

export function get(slot) {
  const m = meta.get(slot)
  if (m && m.ttl && Date.now() - m.ts > m.ttl) {
    slots.delete(slot)
    meta.delete(slot)
    return undefined
  }
  return slots.get(slot)
}

/** 写槽；ttl 优先取缓存槽声明，其次调用方显式传入 */
export function set(slot, data, ttl) {
  slots.set(slot, data)
  meta.set(slot, { ts: Date.now(), ttl: ttl ?? schema[slot]?.ttl })
}

export function clear(slot) {
  slots.delete(slot)
  meta.delete(slot)
}

export function clearAll() {
  slots.clear()
  meta.clear()
}

export function has(slot) {
  return slots.has(slot)
}

/** def.cache → 缓存槽名（支持字符串或 { slot, pick }） */
export function cacheTarget(def) {
  const c = def.cache
  if (!c) return ''
  return typeof c === 'string' ? c : c.slot
}

/** 全部槽位快照（CacheInspector 用）：[{ slot, data, source, ttl }] */
export function all() {
  return Array.from(slots.keys()).map((slot) => ({
    slot,
    data: slots.get(slot),
    source: schema[slot]?.source ?? '',
    ttl: schema[slot]?.ttl,
  }))
}
