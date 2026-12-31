/* ====== 运行时绑定执行 ======
 * 把 logicStore 中的可视化绑定应用到执行链路：
 * - 响应成功：按 JSON 路径把结果写入缓存槽
 * - 请求前：从缓存槽取值，按模板填入表单参数
 * - 请求头：项目级 + 端点级 header 绑定在 apiLayer 中解析
 */
import * as cacheStore from './cacheStore.js'
import { getByPath } from './jsonPath.js'
import {
  getEndpointBindings,
  getProjectHeaders,
  getSlotDefinition,
} from './logicStore.js'

/** 模板替换：{value} 替换为取到的值（对象会转 JSON 字符串） */
export function renderTemplate(template, value) {
  if (value === undefined || value === null) return undefined
  const text = typeof value === 'object' ? JSON.stringify(value) : String(value)
  const tpl = String(template ?? '{value}')
  return tpl.includes('{value}') ? tpl.replaceAll('{value}', text) : tpl
}

/** 解析输入绑定值：
 * - source='literal'：直接使用固定值（如登录邮箱、密码）
 * - 默认（缓存 key）：从缓存按 JSON 路径取值并套用模板
 * 缓存不存在 / 路径不存在返回 undefined
 */
export function resolveBindingValue(binding) {
  if (binding?.source === 'literal') {
    if (binding.value === undefined || binding.value === null) return undefined
    return String(binding.value)
  }
  if (!binding?.slot) return undefined
  const slotData = cacheStore.get(binding.slot)
  if (slotData === undefined) return undefined
  const value = binding.path ? getByPath(slotData, binding.path) : slotData
  if (value === undefined || value === null) return undefined
  return renderTemplate(binding.template ?? '{value}', value)
}

/** 执行前把输入绑定写入表单对象（仅 target=param） */
export function applyInputBindings(def, form) {
  if (!def?.project || !form) return 0
  const { inputs } = getEndpointBindings(def.project, def.id)
  let n = 0
  for (const binding of inputs) {
    if (binding.target !== 'param') continue
    const value = resolveBindingValue(binding)
    if (value === undefined) continue
    if (binding.overwrite === false) {
      const cur = form[binding.key]
      if (cur !== undefined && cur !== null && cur !== '') continue
    }
    form[binding.key] = value
    n++
  }
  return n
}

/** 响应成功后按输出绑定写入缓存槽 */
export function applyOutputBindings(def, result) {
  if (!def?.project) return 0
  const { outputs } = getEndpointBindings(def.project, def.id)
  let n = 0
  for (const binding of outputs) {
    const value = binding.from ? getByPath(result, binding.from) : result
    if (value === undefined) continue
    const slotDef = getSlotDefinition(def.project, binding.slot)
    const ttl = slotDef?.ttl ? slotDef.ttl * 1000 : undefined
    cacheStore.set(binding.slot, value, ttl)
    n++
  }
  return n
}

/** 解析本次请求需要注入的 Header（项目级请求头绑定 + 端点输入绑定 target=header） */
export function resolveHeaderBindings(def) {
  const headers = {}
  if (!def?.project) return headers
  for (const binding of getProjectHeaders(def.project)) {
    const value = resolveBindingValue(binding)
    if (value !== undefined) headers[binding.name] = value
  }
  const { inputs } = getEndpointBindings(def.project, def.id)
  for (const binding of inputs) {
    if (binding.target !== 'header') continue
    const value = resolveBindingValue(binding)
    if (value !== undefined) headers[binding.key] = value
  }
  return headers
}
