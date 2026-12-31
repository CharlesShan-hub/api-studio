/* ====== 运行时配置中心 ======
 * 配置来源：程序默认值（projects.json / default.config.js）→ 用户配置（localStorage）
 * 所有引擎与组件通过本模块读取当前生效配置；修改后立即持久化并驱动 Vue 响应式更新
 * 注意：localStorage 仅对当前浏览器生效；导出 / 导入 JSON 可在浏览器间迁移配置
 */
import { reactive } from 'vue'
import defaultConfig from '../config/default.config.js'

export const CONFIG_VERSION = 1
export const CONFIG_STORAGE_KEY = 'apiStudio:config:v1'
export const ACTIVE_PROJECT_STORAGE_KEY = 'apiStudio:activeProject'

const FALLBACK_BACKEND = `${defaultConfig.backend.host}:${defaultConfig.backend.port}`
export const FALLBACK_SWAGGER_PATH = defaultConfig.swagger?.path || '/v3/api-docs'

const PROJECT_ID_RE = /^[A-Za-z][A-Za-z0-9_-]*$/
const BACKEND_RE = /^[A-Za-z0-9._-]+(?::(\d{1,5}))?$/

function clone(v) {
  return v === undefined ? undefined : JSON.parse(JSON.stringify(v))
}

function storageGet(key) {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function storageSet(key, value) {
  try {
    localStorage.setItem(key, value)
  } catch {
    /* 隐私模式 / 存储满：内存配置仍然生效，仅无法跨刷新保留 */
  }
}

function storageRemove(key) {
  try {
    localStorage.removeItem(key)
  } catch {
    /* ignore */
  }
}

/** 后端地址规范化：去掉协议与尾部斜杠，统一存 host:port */
export function normalizeBackend(v) {
  return String(v ?? '')
    .trim()
    .replace(/^https?:\/\//i, '')
    .replace(/\/+$/, '')
}

function defaultAuth() {
  const a = defaultConfig.auth || {}
  return {
    enabled: !!a.enabled,
    tokenKey: a.tokenKey || 'apiStudioToken',
    tokenHeader: a.tokenHeader || 'Authorization',
    devLoginUrl: a.devLoginUrl || '/devLogin',
    loginUrl: a.loginUrl || '/loginByTicket',
    ssoUrl: a.ssoUrl || '/getSsoAuthUrl',
  }
}

function defaultProjects() {
  const list = Array.isArray(defaultConfig.projects) ? defaultConfig.projects : []
  if (!list.length) {
    return [
      {
        id: 'default',
        label: '默认项目',
        backend: FALLBACK_BACKEND,
        swaggerPath: FALLBACK_SWAGGER_PATH,
      },
    ]
  }
  return list.map((p) => ({
    id: String(p.id || '').trim(),
    label: String(p.label || p.id || '').trim(),
    backend: normalizeBackend(p.backend) || FALLBACK_BACKEND,
    swaggerPath: String(p.swaggerPath || FALLBACK_SWAGGER_PATH).trim(),
  }))
}

/** 程序默认配置（每次返回全新副本，防止被运行时修改污染） */
export function getDefaultConfig() {
  const projects = defaultProjects()
  const defaultProject =
    projects.find((p) => p.id === defaultConfig.defaultProject)?.id ||
    projects[0]?.id ||
    ''
  return {
    version: CONFIG_VERSION,
    defaultProject,
    projects,
    auth: defaultAuth(),
  }
}

function isHttpUrl(v) {
  return /^https?:\/\/\S+$/i.test(v)
}

function validateUrlLike(value, label, errors) {
  const v = String(value ?? '').trim()
  if (!v) {
    errors.push(`${label}不能为空`)
    return
  }
  if (v.startsWith('/')) {
    if (/\s/.test(v)) errors.push(`${label}不能包含空白字符`)
    return
  }
  if (!isHttpUrl(v)) errors.push(`${label}需以 / 开头或为 http(s) 完整地址`)
}

/** 校验单个项目输入，返回中文错误列表（空数组表示合法） */
export function validateProjectInput(input, { projects = config.projects, originalId } = {}) {
  const errors = []
  const id = String(input?.id ?? '').trim()
  const label = String(input?.label ?? '').trim()
  const backend = normalizeBackend(input?.backend)
  const swaggerPath = String(input?.swaggerPath ?? '').trim()

  if (!id) errors.push('项目 ID 不能为空')
  else if (!PROJECT_ID_RE.test(id)) errors.push('项目 ID 只能以字母开头，且只包含字母、数字、下划线、短横线')
  else if (projects.some((p) => p.id === id && p.id !== originalId)) errors.push(`项目 ID「${id}」已存在`)

  if (!label) errors.push('项目名称不能为空')
  else if (label.length > 60) errors.push('项目名称不能超过 60 个字符')

  if (!backend) errors.push('后端地址不能为空')
  else {
    const m = BACKEND_RE.exec(backend)
    if (!m) errors.push('后端地址格式应为 host:port（如 localhost:7001）')
    else if (m[1] !== undefined) {
      const port = Number(m[1])
      if (port < 1 || port > 65535) errors.push('后端端口需在 1-65535 之间')
    }
  }

  validateUrlLike(swaggerPath, 'Swagger 地址', errors)
  return errors
}

/** 校验认证配置输入 */
export function validateAuthInput(input) {
  const errors = []
  const tokenKey = String(input?.tokenKey ?? '').trim()
  const tokenHeader = String(input?.tokenHeader ?? '').trim()
  if (!tokenKey) errors.push('token 存储键不能为空')
  if (!tokenHeader) errors.push('token 请求头名不能为空')
  validateUrlLike(input?.devLoginUrl, '自动登录地址', errors)
  validateUrlLike(input?.loginUrl, 'ticket 登录地址', errors)
  validateUrlLike(input?.ssoUrl, 'SSO 授权地址', errors)
  return errors
}

function normalizeProject(input) {
  return {
    id: String(input?.id ?? '').trim(),
    label: String(input?.label ?? '').trim(),
    backend: normalizeBackend(input?.backend),
    swaggerPath: String(input?.swaggerPath ?? '').trim(),
  }
}

function normalizeAuth(input) {
  const base = defaultAuth()
  if (!input || typeof input !== 'object') return base
  return {
    enabled: typeof input.enabled === 'boolean' ? input.enabled : base.enabled,
    tokenKey: String(input.tokenKey ?? base.tokenKey).trim(),
    tokenHeader: String(input.tokenHeader ?? base.tokenHeader).trim(),
    devLoginUrl: String(input.devLoginUrl ?? base.devLoginUrl).trim(),
    loginUrl: String(input.loginUrl ?? base.loginUrl).trim(),
    ssoUrl: String(input.ssoUrl ?? base.ssoUrl).trim(),
  }
}

/** 校验整份配置（导入 / 读取本地存储时使用） */
export function validateConfig(raw) {
  const errors = []
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return ['配置必须是 JSON 对象']
  if (raw.version !== undefined && !Number.isInteger(raw.version)) errors.push('配置版本号无效')
  else if (Number(raw.version) > CONFIG_VERSION) errors.push(`配置版本 ${raw.version} 高于当前支持的版本 ${CONFIG_VERSION}`)

  if (!Array.isArray(raw.projects) || raw.projects.length === 0) {
    errors.push('至少需要配置一个项目')
  } else {
    const seen = new Set()
    for (const p of raw.projects) {
      const id = String(p?.id ?? '').trim()
      if (seen.has(id)) errors.push(`项目 ID「${id}」重复`)
      seen.add(id)
      for (const e of validateProjectInput(p, { projects: [], originalId: id })) errors.push(e)
    }
    if (raw.defaultProject && !raw.projects.some((p) => p.id === raw.defaultProject)) {
      errors.push(`默认项目「${raw.defaultProject}」不在项目列表中`)
    }
  }
  if (raw.auth !== undefined) {
    if (!raw.auth || typeof raw.auth !== 'object' || Array.isArray(raw.auth)) errors.push('认证配置格式无效')
    else for (const e of validateAuthInput(normalizeAuth(raw.auth))) errors.push(e)
  }
  return errors
}

function normalizeConfig(raw) {
  const defaults = getDefaultConfig()
  if (!raw || typeof raw !== 'object') return defaults
  const projects = Array.isArray(raw.projects)
    ? raw.projects.map(normalizeProject)
    : defaults.projects
  const defaultProject =
    raw.defaultProject && projects.some((p) => p.id === raw.defaultProject)
      ? raw.defaultProject
      : projects[0]?.id || defaults.defaultProject
  return {
    version: CONFIG_VERSION,
    defaultProject,
    projects,
    auth: normalizeAuth(raw.auth ? { ...defaults.auth, ...raw.auth } : defaults.auth),
  }
}

function loadStoredConfig() {
  const defaults = getDefaultConfig()
  const text = storageGet(CONFIG_STORAGE_KEY)
  if (!text) return defaults
  try {
    const raw = JSON.parse(text)
    const errors = validateConfig(raw)
    if (errors.length) {
      console.warn('[configStore] 本地配置无效，已回退到默认配置：', errors)
      return defaults
    }
    return normalizeConfig(raw)
  } catch (e) {
    console.warn('[configStore] 本地配置解析失败，已回退到默认配置：', e)
    return defaults
  }
}

const initial = loadStoredConfig()

/** 当前生效配置（响应式） */
export const config = reactive({
  version: CONFIG_VERSION,
  defaultProject: initial.defaultProject,
  projects: initial.projects,
  auth: initial.auth,
  activeProject: initial.defaultProject,
})

function findStoredActive() {
  const saved = storageGet(ACTIVE_PROJECT_STORAGE_KEY)
  return config.projects.some((p) => p.id === saved) ? saved : null
}

config.activeProject = findStoredActive() || config.defaultProject

/** 导出可迁移 / 可备份的纯配置对象（不含当前选中项目） */
export function exportConfig() {
  return {
    version: CONFIG_VERSION,
    defaultProject: config.defaultProject,
    projects: clone(config.projects),
    auth: clone(config.auth),
  }
}

export function serializeConfig() {
  return JSON.stringify(exportConfig(), null, 2)
}

function persistConfig() {
  storageSet(CONFIG_STORAGE_KEY, JSON.stringify(exportConfig()))
}

function persistActive() {
  storageSet(ACTIVE_PROJECT_STORAGE_KEY, config.activeProject)
}

export function getProjects() {
  return config.projects
}

export function getProject(id) {
  return config.projects.find((p) => p.id === id) || null
}

export function getActiveProject() {
  return getProject(config.activeProject) || config.projects[0] || null
}

export function getActiveBackend() {
  return getActiveProject()?.backend || FALLBACK_BACKEND
}

export function getProjectBackend(id) {
  return getProject(id)?.backend || FALLBACK_BACKEND
}

/** 切换当前项目（运行时选择，单独持久化，不改变默认项目） */
export function setActiveProject(id) {
  if (!getProject(id)) throw new Error(`项目「${id}」不存在`)
  config.activeProject = id
  persistActive()
}

export function setDefaultProject(id) {
  if (!getProject(id)) throw new Error(`项目「${id}」不存在`)
  config.defaultProject = id
  persistConfig()
}

/** 新增或更新项目（id 为唯一键；已有项目的 id 不允许在表单中修改） */
export function saveProject(input, { originalId } = {}) {
  const project = normalizeProject(input)
  const key = originalId ?? project.id
  // 新增时 originalId 为空，必须完整检查 ID 冲突；编辑时只忽略自身原 ID
  const errors = validateProjectInput(project, {
    projects: config.projects,
    originalId: originalId || undefined,
  })
  if (errors.length) throw new Error(errors.join('；'))

  const idx = config.projects.findIndex((p) => p.id === key)
  const isRename = !!originalId && originalId !== project.id
  if (isRename) {
    if (config.projects.some((p) => p.id === project.id)) throw new Error(`项目 ID「${project.id}」已存在`)
    if (key && !getProject(key) && idx === -1) throw new Error(`项目「${key}」不存在`)
  }
  if (idx >= 0) config.projects[idx] = project
  else config.projects.push(project)

  if (isRename) {
    if (config.defaultProject === key) config.defaultProject = project.id
    if (config.activeProject === key) config.activeProject = project.id
    persistActive()
  }
  persistConfig()
  return project
}

export function removeProject(id) {
  if (config.projects.length <= 1) throw new Error('至少保留一个项目')
  const idx = config.projects.findIndex((p) => p.id === id)
  if (idx === -1) throw new Error(`项目「${id}」不存在`)
  config.projects.splice(idx, 1)
  if (config.defaultProject === id) config.defaultProject = config.projects[0].id
  if (config.activeProject === id) {
    config.activeProject = config.defaultProject
    persistActive()
  }
  persistConfig()
}

export function updateAuth(patch) {
  const merged = normalizeAuth({ ...config.auth, ...patch })
  const errors = validateAuthInput(merged)
  if (errors.length) throw new Error(errors.join('；'))
  config.auth = merged
  persistConfig()
}

export function resetConfig() {
  const d = getDefaultConfig()
  storageRemove(CONFIG_STORAGE_KEY)
  storageRemove(ACTIVE_PROJECT_STORAGE_KEY)
  config.version = CONFIG_VERSION
  config.defaultProject = d.defaultProject
  config.projects = d.projects
  config.auth = d.auth
  config.activeProject = d.defaultProject
}

/** 导入 JSON 字符串或对象：校验通过后立即生效并持久化 */
export function importConfig(raw) {
  let data = raw
  if (typeof raw === 'string') {
    try {
      data = JSON.parse(raw)
    } catch (e) {
      throw new Error(`JSON 解析失败：${e.message}`)
    }
  }
  // 先校验原始输入（含版本号），再做规范化
  const rawErrors = validateConfig(data)
  if (rawErrors.length) throw new Error(`配置无效：${rawErrors.join('；')}`)
  const normalized = normalizeConfig(data)
  const errors = validateConfig(normalized)
  if (errors.length) throw new Error(`配置无效：${errors.join('；')}`)

  config.version = CONFIG_VERSION
  config.defaultProject = normalized.defaultProject
  config.projects = normalized.projects
  config.auth = normalized.auth
  if (!getProject(config.activeProject)) config.activeProject = config.defaultProject
  persistActive()
  persistConfig()
}

/**
 * 解析端点实际请求的目标后端（请求时调用，保证配置修改立即生效）：
 * 端点显式 target → 端点所属项目后端 → 当前项目后端 → 程序默认后端
 */
export function resolveTarget(def) {
  if (def?.target) return def.target
  if (def?.project) return getProjectBackend(def.project)
  return getActiveBackend()
}

export { FALLBACK_BACKEND }
