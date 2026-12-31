/* ====== 注册表 ======
 * 业务层唯一入口：注册端点 / 分组 / 结果视图 / 缓存槽 / 项目包
 * 框架层不认识任何具体业务，只查这张表
 * 项目元数据（名称 / 后端 / Swagger 地址）由 configStore 管理；此处只负责业务端点与 Swagger 文档注册
 */
import { parseSwagger } from './swagger.js'

const endpoints = new Map()
const results = new Map()
const groups = []
/** 已注册的业务包：[{ id, startup: [端点 id...] }] */
const projectList = []
/** 手写包装端点的基线定义（未被 Swagger 补全前），用于重新导入时还原 */
const baseRefs = new Map()
let currentProject = null

/** 深拷贝普通对象 / 数组；保留函数等非 JSON 值（端点 param.default 可能是函数） */
function cloneData(v, seen = new WeakMap()) {
  if (v === null || typeof v !== 'object') return v
  if (Array.isArray(v)) return v.map((item) => cloneData(item, seen))
  const proto = Object.getPrototypeOf(v)
  if (proto !== Object.prototype && proto !== null) return v
  if (seen.has(v)) return seen.get(v)
  const out = {}
  seen.set(v, out)
  for (const [key, value] of Object.entries(v)) out[key] = cloneData(value, seen)
  return out
}

/** 声明业务项目包：setup 回调内注册的端点 / 分组自动归属该项目
 * @param {string} id 项目唯一 id（如 'demo' / 'hehuan'）
 * @param {Object|Function} metaOrSetup { startup?, auth?, showSwagger?, groupAliases? } 或直接传 setup 函数
 * @param {Function} [maybeSetup]
 */
export function registerProject(id, metaOrSetup, maybeSetup) {
  if (projectList.some((p) => p.id === id)) return
  const setup = typeof metaOrSetup === 'function' ? metaOrSetup : maybeSetup
  const meta = typeof metaOrSetup === 'function' || !metaOrSetup ? {} : metaOrSetup
  projectList.push({
    id,
    startup: Array.isArray(meta.startup) ? [...meta.startup] : [],
    auth: meta.auth || null,
    showSwagger: !!meta.showSwagger,
    groupAliases:
      meta.groupAliases && typeof meta.groupAliases === 'object' ? { ...meta.groupAliases } : {},
  })
  currentProject = id
  try {
    if (setup) setup()
  } finally {
    currentProject = null
  }
}

/** 已声明的业务包（不含纯 Swagger 项目） */
export function projects() {
  return projectList
}

/** 某项目启动后需要自动执行的端点 id（业务包声明） */
export function getStartupEndpoints(projectId) {
  return projectList.find((p) => p.id === projectId)?.startup || []
}

/** 项目级默认认证方式：{ slot, prefix }；端点未显式声明 auth 时使用 */
export function getProjectAuth(projectId) {
  return projectList.find((p) => p.id === projectId)?.auth || null
}

/** 有手写业务包的项目是否同时把 Swagger 原始分组展示到侧边栏 */
export function projectShowsSwagger(projectId) {
  return !!projectList.find((p) => p.id === projectId)?.showSwagger
}

/** 项目级 Swagger 分组重命名映射：原标签 → 显示标签 */
export function getProjectGroupAliases(projectId) {
  return projectList.find((p) => p.id === projectId)?.groupAliases || {}
}

/** 是否存在手写业务包 */
export function hasBusinessProject(projectId) {
  return projectList.some((p) => p.id === projectId)
}

/** 指定项目的侧边栏分组（project 为空的分组不属于任何项目） */
export function groupsByProject(project) {
  return groups.filter((g) => g.project === project)
}

/** 注册端点定义（EndpointDef），id 必须唯一；自动归属当前项目包 */
export function registerEndpoint(id, def) {
  const record = { id, ...def }
  if (!record.project && currentProject) record.project = currentProject
  endpoints.set(id, record)
  if (!record.swagger && record.swaggerRef) {
    baseRefs.set(id, {
      params: cloneData(record.params ?? []),
      response: cloneData(record.response ?? null),
    })
  }
}

/** 注册侧边栏分组：{ label, items: [端点 id...], source?: 'business'|'swagger', project? }
 * 同项目、同来源、同 label 已存在时合并（仅追加不重复的 id，Swagger 重复解析安全）
 */
export function registerGroup(g) {
  const project = g.project ?? currentProject
  const source = g.source || 'business'
  const existing = groups.find(
    (x) => x.project === project && x.label === g.label && x.source === source,
  )
  if (existing) {
    for (const id of g.items) if (!existing.items.includes(id)) existing.items.push(id)
    return
  }
  groups.push({ project, label: g.label, items: [...new Set(g.items)], source })
}

/* ====== Swagger 内置源注册表 ======
 * 业务层登记「url → 文档获取器」，Swagger 面板按 URL 取用（演示源无需网络）
 */
const swaggerSources = new Map()

/** 注册 Swagger 内置源：url → () => 文档对象 */
export function registerSwaggerSource(url, getter) {
  swaggerSources.set(url, getter)
}

/** 取内置源获取器，未登记返回 undefined（面板走真实 fetch） */
export function getSwaggerSource(url) {
  return swaggerSources.get(url)
}

/** 注册结果视图组件（kind → 组件），ResultPanel 按 def.result.kind 分发 */
export function registerResult(kind, comp) {
  results.set(kind, comp)
}

/** 取端点定义，不存在返回 undefined */
export function getEndpoint(id) {
  return endpoints.get(id)
}

/** 取结果视图组件，不存在返回 undefined */
export function getResult(kind) {
  return results.get(kind)
}

/** 全部侧边栏分组 */
export function allGroups() {
  return groups
}

/** 某项目由 Swagger 文档生成的分组（接口浏览） */
export function getSwaggerGroups(projectId) {
  return groups.filter((g) => g.project === projectId && g.source === 'swagger')
}

/** 端点总数（调试信息用） */
export function endpointCount() {
  return endpoints.size
}

/** 项目下可供调试/配置的端点列表（隐藏端点与已被手写端点覆盖的原始 Swagger 端点不列出） */
export function getProjectEndpoints(projectId) {
  const overridden = new Set()
  for (const def of endpoints.values()) {
    if (!def.swagger && def.project === projectId && def.swaggerRef) {
      overridden.add(swaggerRefId(def))
    }
  }
  const list = []
  for (const def of endpoints.values()) {
    if (def.project !== projectId || def.hidden) continue
    if (def.swagger && overridden.has(def.id)) continue
    list.push({
      id: def.id,
      title: def.title || def.id,
      method: def.method || '',
      url: def.url || '',
    })
  }
  return list
}

/** Swagger 端点 id 规则（与解析器 parseSwagger 保持一致） */
function swaggerEndpointId(method, path) {
  return `sw/${String(method).toUpperCase()}/${String(path).replace(/[{}]/g, '')}`
}

/** 从手写端点声明生成对应的 Swagger 端点 id */
function swaggerRefId(def) {
  return swaggerEndpointId(def.swaggerRef.method, def.swaggerRef.path)
}

/* ====== Swagger 补全 ======
 * 手写端点是给 Swagger 接口做包装：声明 swaggerRef（method + path）指向同项目 Swagger 接口
 * 注册 / 刷新 Swagger 文档后调用本函数：先从基线还原手写端点，再把对应接口的响应结构覆盖过来；
 * 输入参数（params）保留手写表单语义（select / 级联 / pick 等 Swagger 表达不了），缺失参数从同项目 Swagger 补充
 * @param {string} [projectId] 只处理指定项目；省略时处理全部
 * @returns {number} 补全的端点数
 */
export function applySwaggerRefs(projectId = null) {
  let n = 0
  for (const def of endpoints.values()) {
    if (!def.swaggerRef || def.swagger) continue
    if (projectId && def.project !== projectId) continue
    const base = baseRefs.get(def.id)
    if (base) {
      def.params = cloneData(base.params ?? [])
      def.response = cloneData(base.response ?? null)
    }
    const sw = endpoints.get(swaggerRefId(def))
    if (!sw || sw.project !== def.project) continue
    // 文件 / 流形态的响应（download / ws）保留手写声明，其余覆盖为 Swagger 解析结果
    if (sw.response && def.response?.type !== 'file' && def.response?.type !== 'stream') {
      def.response = cloneData(sw.response)
    }
    if (sw.params?.length) {
      const existing = new Set((def.params || []).map((p) => p.key))
      def.params = [
        ...(def.params || []),
        ...sw.params.filter((p) => !existing.has(p.key)).map(cloneData),
      ]
    }
    n++
  }
  return n
}

/** 交集判断：手写包装端点是否在同项目 Swagger 中匹配成功 */
export function swaggerRefMatched(def) {
  if (!def?.swaggerRef) return false
  const sw = endpoints.get(swaggerRefId(def))
  return !!sw && sw.project === def.project
}

/** 指定项目是否已导入 Swagger（存在 sw/ 前缀端点） */
export function hasSwaggerEndpoints(projectId = null) {
  for (const def of endpoints.values()) {
    if (!def.swagger) continue
    if (projectId === null || def.project === projectId) return true
  }
  return false
}

/** 清理某项目已注册的 Swagger 端点与文档分组，并把手写端点还原到基线（不补全） */
export function clearProjectSwagger(projectId) {
  for (const [id, def] of endpoints) {
    if (def.swagger && def.project === projectId) endpoints.delete(id)
  }
  const kept = groups.filter((g) => !(g.project === projectId && g.source === 'swagger'))
  groups.splice(0, groups.length, ...kept)
  applySwaggerRefs(projectId)
}

/**
 * 用解析后的 Swagger 文档替换某项目的 Swagger 端点与分组
 * @param {string} projectId 归属项目
 * @param {{endpoints: Array, groups: Array}} parsed parseSwagger 的产物
 * @param {{selectedIds?: Iterable<string>|null}} [options] 为空表示导入全部
 * @returns {{total:number, enriched:number}}
 */
export function replaceProjectSwagger(projectId, parsed, { selectedIds = null } = {}) {
  if (!projectId) throw new Error('缺少项目 id')
  if (!parsed || !Array.isArray(parsed.endpoints)) throw new Error('Swagger 文档无效')
  const selected = selectedIds == null ? null : new Set(selectedIds)

  // 先清理旧文档注册并还原手写端点基线，再注册新文档
  for (const [id, def] of endpoints) {
    if (def.swagger && def.project === projectId) endpoints.delete(id)
  }
  const kept = groups.filter((g) => !(g.project === projectId && g.source === 'swagger'))
  groups.splice(0, groups.length, ...kept)
  applySwaggerRefs(projectId)

  let total = 0
  for (const e of parsed.endpoints) {
    if (selected && !selected.has(e.id)) continue
    registerEndpoint(e.id, { ...e.def, project: projectId, swagger: true })
    total++
  }
  // 手写包装端点命中同项目同 method+path 的 Swagger 端点时，由手写端点接管展示与执行；
  // 原始 sw 端点仍保留在注册表里，供 applySwaggerRefs 补全 response / params，但不再出现在分组中
  const overrides = new Map()
  for (const def of endpoints.values()) {
    if (def.swagger || !def.swaggerRef || def.project !== projectId) continue
    const rawId = swaggerRefId(def)
    const raw = endpoints.get(rawId)
    if (raw?.swagger && raw.project === projectId && !overrides.has(rawId)) {
      overrides.set(rawId, def.id)
    }
  }
  for (const g of parsed.groups || []) {
    const items = g.items
      .filter((id) => !selected || selected.has(id))
      .map((id) => overrides.get(id) || id)
    if (!items.length) continue
    const aliases = getProjectGroupAliases(projectId)
    registerGroup({ project: projectId, source: 'swagger', label: aliases[g.label] || g.label, items })
  }
  const enriched = applySwaggerRefs(projectId)
  return { total, enriched }
}

/** 拉取并解析 Swagger 文档（不注册；供连接测试 / 自动导入共用） */
export async function fetchSwaggerDocument({ backend, path = '/v3/api-docs' } = {}) {
  if (!backend) throw new Error('缺少后端地址')
  const abs = /^https?:\/\//i.test(path)
  const res = abs
    ? await fetch(path)
    : await fetch(path, { headers: { 'X-Backend-Target': backend } })
  if (!res.ok) throw new Error(`拉取失败：${res.status} ${path}`)
  return parseSwagger(await res.json())
}

/** 项目一键导入 Swagger：按项目后端 + 文档路径拉取，解析注册全部接口并补全手写包装端点
 * 拉取 / 解析失败时保留已有注册状态不变
 */
export async function autoImportSwagger({ projectId, backend, path = '/v3/api-docs' } = {}) {
  if (!projectId) throw new Error('缺少项目 id')
  const parsed = await fetchSwaggerDocument({ backend, path })
  const r = replaceProjectSwagger(projectId, parsed)
  return { total: r.total, enriched: r.enriched }
}
