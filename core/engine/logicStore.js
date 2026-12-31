/* ====== 可视化逻辑 / 绑定配置 ======
 * 与业务 JS 端点定义叠加生效，保存在当前浏览器 localStorage（apiStudio:logic:v1）
 * 结构：
 * {
 *   version: 1,
 *   projects: {
 *     [projectId]: {
 *       slots: [{ name, ttl }],                    // 缓存 key 定义（扁平 key→value）；ttl 单位为秒，0=永久
 *       headers: [{ name, slot, path, template }], // 项目级请求头绑定
 *       endpoints: {
 *         [endpointId]: {
 *           outputs: [{ slot, from }],               // 响应 JSON 路径 -> 缓存槽
 *           inputs: [{ source, slot, path, value, target, key, template, overwrite }] // 缓存 key 或固定值 -> 表单参数 / 请求头
 *         }
 *       }
 *     }
 *   }
 * }
 */
import { reactive } from 'vue'

export const LOGIC_VERSION = 1
export const LOGIC_STORAGE_KEY = 'apiStudio:logic:v1'

function clone(v) {
  return v === undefined ? undefined : JSON.parse(JSON.stringify(v))
}

function emptyProject() {
  return { slots: [], endpoints: {}, headers: [], seeds: {} }
}

function text(v) {
  return String(v ?? '').trim()
}

function normalizeProject(raw) {
  const project = emptyProject()
  if (!raw || typeof raw !== 'object') return project

  if (Array.isArray(raw.slots)) {
    for (const s of raw.slots) {
      if (!s || typeof s !== 'object') continue
      const name = text(s.name)
      if (!name || project.slots.some((x) => x.name === name)) continue
      project.slots.push({ name, ttl: Math.max(0, Number(s.ttl) || 0) })
    }
  }

  const endpoints = raw.endpoints && typeof raw.endpoints === 'object' ? raw.endpoints : {}
  for (const [id, rawBindings] of Object.entries(endpoints)) {
    const bindings = normalizeEndpointBindings(rawBindings)
    if (bindings) project.endpoints[id] = bindings
  }

  if (Array.isArray(raw.headers)) {
    project.headers = raw.headers.map(normalizeHeaderBinding).filter(Boolean)
  }

  // 保证绑定中引用的缓存槽在槽定义列表中可见
  for (const ep of Object.values(project.endpoints)) {
    for (const b of [...ep.outputs, ...ep.inputs]) {
      if (b.slot && !project.slots.some((s) => s.name === b.slot)) {
        project.slots.push({ name: b.slot, ttl: 0 })
      }
    }
  }
  for (const h of project.headers) {
    if (h.slot && !project.slots.some((s) => s.name === h.slot)) {
      project.slots.push({ name: h.slot, ttl: 0 })
    }
  }
  project.seeds =
    raw.seeds && typeof raw.seeds === 'object' && !Array.isArray(raw.seeds)
      ? { ...raw.seeds }
      : {}
  return project
}

function normalizeEndpointBindings(rawBindings) {
  if (!rawBindings || typeof rawBindings !== 'object') return null
  const outputs = (Array.isArray(rawBindings.outputs) ? rawBindings.outputs : [])
    .filter((o) => o && typeof o === 'object' && text(o.slot))
    .map((o) => ({ slot: text(o.slot), from: text(o.from) }))
  const inputs = (Array.isArray(rawBindings.inputs) ? rawBindings.inputs : [])
    .map(normalizeInputBinding)
    .filter(Boolean)
  if (!outputs.length && !inputs.length) return null
  return { outputs, inputs }
}

function normalizeInputBinding(raw) {
  if (!raw || typeof raw !== 'object') return null
  const key = text(raw.key)
  if (!key) return null
  const target = raw.target === 'header' ? 'header' : 'param'
  if (raw.source === 'literal') {
    const value = String(raw.value ?? '')
    if (!value) return null
    return { source: 'literal', slot: '', path: '', target, key, template: '{value}', overwrite: raw.overwrite !== false, value }
  }
  const slot = text(raw.slot)
  if (!slot) return null
  return {
    source: 'cache',
    slot,
    path: text(raw.path),
    target,
    key,
    template: String(raw.template ?? '{value}'),
    overwrite: raw.overwrite !== false,
    value: '',
  }
}

function normalizeHeaderBinding(raw) {
  if (!raw || typeof raw !== 'object') return null
  const name = text(raw.name)
  if (!name) return null
  if (raw.source === 'literal') {
    const value = String(raw.value ?? '')
    if (!value) return null
    return { name, source: 'literal', slot: '', path: '', template: '{value}', value }
  }
  const slot = text(raw.slot)
  if (!slot) return null
  return {
    name,
    source: 'cache',
    slot,
    path: text(raw.path),
    template: String(raw.template ?? '{value}'),
    value: '',
  }
}

function normalizeState(raw) {
  const state = { version: LOGIC_VERSION, projects: {} }
  if (!raw || typeof raw !== 'object' || !raw.projects || typeof raw.projects !== 'object') return state
  for (const [projectId, rawProject] of Object.entries(raw.projects)) {
    state.projects[projectId] = normalizeProject(rawProject)
  }
  return state
}

function loadState() {
  try {
    const saved = localStorage.getItem(LOGIC_STORAGE_KEY)
    if (!saved) return normalizeState(null)
    return normalizeState(JSON.parse(saved))
  } catch {
    return normalizeState(null)
  }
}

export const logicState = reactive(normalizeState(loadState()))

function persist() {
  try {
    localStorage.setItem(LOGIC_STORAGE_KEY, JSON.stringify(logicState))
  } catch {
    /* 隐私模式 / 存储满：当前内存配置仍可用 */
  }
}

function ensureProject(projectId) {
  if (!projectId) throw new Error('缺少项目 id')
  if (!logicState.projects[projectId]) {
    logicState.projects[projectId] = emptyProject()
  }
  const project = logicState.projects[projectId]
  if (!Array.isArray(project.slots)) project.slots = []
  if (!project.endpoints || typeof project.endpoints !== 'object') project.endpoints = {}
  if (!Array.isArray(project.headers)) project.headers = []
  if (!project.seeds || typeof project.seeds !== 'object') project.seeds = {}
  return project
}

export function getLogicProject(projectId) {
  return logicState.projects[projectId] || null
}

export function getProjectSlots(projectId) {
  return getLogicProject(projectId)?.slots || []
}

export function getProjectHeaders(projectId) {
  return getLogicProject(projectId)?.headers || []
}

export function getEndpointBindings(projectId, endpointId) {
  return getLogicProject(projectId)?.endpoints?.[endpointId] || { outputs: [], inputs: [] }
}

export function getSlotDefinition(projectId, slotName) {
  return getProjectSlots(projectId).find((s) => s.name === slotName) || null
}

export function addSlot(projectId, name, ttl = 0) {
  const slot = text(name)
    if (!slot) throw new Error('缓存 key 名称不能为空')
  const project = ensureProject(projectId)
  if (project.slots.some((s) => s.name === slot)) throw new Error(`缓存 key「${slot}」已存在`)
  project.slots.push({ name: slot, ttl: Math.max(0, Number(ttl) || 0) })
  persist()
  return slot
}

export function removeSlot(projectId, name) {
  const project = ensureProject(projectId)
  const idx = project.slots.findIndex((s) => s.name === name)
  if (idx === -1) return
  project.slots.splice(idx, 1)
  // 清理引用该缓存槽的绑定，避免留下悬空配置
  for (const ep of Object.values(project.endpoints)) {
    ep.outputs = ep.outputs.filter((o) => o.slot !== name)
    ep.inputs = ep.inputs.filter((i) => i.slot !== name)
  }
  project.headers = project.headers.filter((h) => h.slot !== name)
  persist()
}

function ensureSlot(project, name) {
  if (!project.slots.some((s) => s.name === name)) {
    project.slots.push({ name, ttl: 0 })
  }
}

export function saveEndpointBindings(projectId, endpointId, raw = {}) {
  if (!endpointId) throw new Error('缺少接口 id')
  const project = ensureProject(projectId)

  const outputs = []
  for (const [i, row] of (raw.outputs || []).entries()) {
    const slot = text(row?.slot)
    if (!slot) throw new Error(`响应绑定第 ${i + 1} 行缺少缓存 key`)
    ensureSlot(project, slot)
    outputs.push({ slot, from: text(row?.from) })
  }

  const inputs = []
  for (const [i, row] of (raw.inputs || []).entries()) {
    const key = text(row?.key)
    if (!key) throw new Error(`输入绑定第 ${i + 1} 行缺少目标名称`)
    const target = row?.target === 'header' ? 'header' : 'param'
    if (row?.source === 'literal') {
      const value = String(row?.value ?? '')
      if (!value) throw new Error(`输入绑定第 ${i + 1} 行缺少固定值`)
      inputs.push({
        source: 'literal',
        slot: '',
        path: '',
        target,
        key,
        template: '{value}',
        overwrite: row?.overwrite !== false,
        value,
      })
      continue
    }
    const slot = text(row?.slot)
    if (!slot) throw new Error(`输入绑定第 ${i + 1} 行缺少缓存 key`)
    ensureSlot(project, slot)
    inputs.push({
      source: 'cache',
      slot,
      path: text(row?.path),
      target,
      key,
      template: String(row?.template ?? '{value}'),
      overwrite: row?.overwrite !== false,
      value: '',
    })
  }

  if (!outputs.length && !inputs.length) delete project.endpoints[endpointId]
  else project.endpoints[endpointId] = { outputs, inputs }
  persist()
  return clone(project.endpoints[endpointId] || { outputs: [], inputs: [] })
}

export function saveProjectHeaders(projectId, rawRows = []) {
  const project = ensureProject(projectId)
  const rows = []
  for (const [i, row] of rawRows.entries()) {
    const name = text(row?.name)
    if (!name) throw new Error(`请求头绑定第 ${i + 1} 行缺少 Header 名称`)
    if (row?.source === 'literal') {
      const value = String(row?.value ?? '')
      if (!value) throw new Error(`请求头绑定第 ${i + 1} 行缺少固定值`)
      rows.push({ name, source: 'literal', slot: '', path: '', template: '{value}', value })
      continue
    }
    const slot = text(row?.slot)
    if (!slot) throw new Error(`请求头绑定第 ${i + 1} 行缺少缓存 key`)
    ensureSlot(project, slot)
    rows.push({
      name,
      source: 'cache',
      slot,
      path: text(row?.path),
      template: String(row?.template ?? '{value}'),
      value: '',
    })
  }
  project.headers = rows
  persist()
  return clone(rows)
}

/**
 * 业务包可以注册“默认界面逻辑”（例如 IIA 的登录缓存、Authorization 绑定）。
 * 首次应用后会记录 seedKey；之后用户在界面里修改 / 删除都不会被默认值重新覆盖。
 * 已存在的用户配置优先，不会被默认值覆盖。
 */
export function seedProjectLogic(projectId, seedKey, defaults = {}) {
  if (!projectId || !seedKey) return
  const project = ensureProject(projectId)
  if (project.seeds[seedKey]) return

  for (const s of defaults.slots || []) {
    const name = text(s?.name)
    if (!name || project.slots.some((x) => x.name === name)) continue
    project.slots.push({ name, ttl: Math.max(0, Number(s.ttl) || 0) })
  }

  for (const [endpointId, rawBindings] of Object.entries(defaults.endpoints || {})) {
    const bindings = normalizeEndpointBindings(rawBindings)
    if (!bindings) continue
    const existing = project.endpoints[endpointId]
    if (!existing) {
      project.endpoints[endpointId] = bindings
      continue
    }
    // 只补充用户尚未配置的那一类（例如已经有输出绑定但还没有输入绑定），不覆盖用户已有行
    if (bindings.outputs.length && !existing.outputs.length) existing.outputs = bindings.outputs
    if (bindings.inputs.length && !existing.inputs.length) existing.inputs = bindings.inputs
  }

  for (const rawHeader of defaults.headers || []) {
    const h = normalizeHeaderBinding(rawHeader)
    if (!h) continue
    if (project.headers.some((x) => x.name.toLowerCase() === h.name.toLowerCase())) continue
    project.headers.push(h)
  }

  // 保证默认绑定引用的 key 也出现在 key 列表中
  for (const ep of Object.values(project.endpoints)) {
    for (const b of [...ep.outputs, ...ep.inputs]) {
      if (b.slot && !project.slots.some((s) => s.name === b.slot)) {
        project.slots.push({ name: b.slot, ttl: 0 })
      }
    }
  }
  for (const h of project.headers) {
    if (h.slot && !project.slots.some((s) => s.name === h.slot)) {
      project.slots.push({ name: h.slot, ttl: 0 })
    }
  }

  project.seeds[seedKey] = true
  persist()
}

export function serializeLogic() {
  return JSON.stringify(clone(logicState), null, 2)
}

export function exportLogic() {
  return clone(logicState)
}

export function importLogic(raw) {
  let data = raw
  if (typeof raw === 'string') {
    try {
      data = JSON.parse(raw)
    } catch (e) {
      throw new Error(`逻辑配置 JSON 解析失败：${e.message}`)
    }
  }
  if (!data || typeof data !== 'object' || Array.isArray(data) || !data.projects || typeof data.projects !== 'object') {
    throw new Error('逻辑配置格式无效：缺少 projects')
  }
  const next = normalizeState(data)
  logicState.version = next.version
  logicState.projects = next.projects
  persist()
}
