/* ====== Swagger 解析器 ======
 * 纯逻辑：把 OpenAPI 3.x / Swagger 2.0 文档解析为标准 EndpointDef 列表
 * 产物经 registry.registerEndpoint 注册（id 前缀 sw/），与手写端点共存
 * 自动生成 docs（请求参数表 + 响应结构表）与 mock（响应 example / 类型占位）
 */
const METHODS = ['get', 'post', 'put', 'delete', 'patch']
const IN_CN = { query: '查询', path: '路径', header: '请求头', body: '请求体', formData: '表单', cookie: 'Cookie' }

/** 解析入口：自动识别文档版本，返回 { info, endpoints, groups } */
export function parseSwagger(doc) {
  if (!doc || typeof doc !== 'object') throw new Error('文档内容为空')
  const spec = doc.openapi?.startsWith('3.') ? 'openapi3' : doc.swagger === '2.0' ? 'swagger2' : ''
  if (!spec) throw new Error('无法识别的文档：需 OpenAPI 3.x 或 Swagger 2.0')

  const basePath = spec === 'swagger2' ? doc.basePath || '' : ''
  const endpoints = []
  const byTag = new Map() // tag → [id...]
  const tagOrder = []

  for (const [path, item] of Object.entries(doc.paths || {})) {
    if (!item || typeof item !== 'object') continue
    for (const m of METHODS) {
      const op = item[m]
      if (!op || typeof op !== 'object') continue
      const id = `sw/${m.toUpperCase()}/${path.replace(/[{}]/g, '')}`
      const tag = op.tags?.[0] || '未分组'
      if (!byTag.has(tag)) {
        byTag.set(tag, [])
        tagOrder.push(tag)
      }
      byTag.get(tag).push(id)
      endpoints.push({ id, tag, def: buildEndpoint(spec, doc, m, basePath + path, op) })
    }
  }

  const groups = tagOrder.map((label) => ({ label, items: byTag.get(label) }))
  return {
    info: { title: doc.info?.title || 'Swagger 文档', version: doc.info?.version || '' },
    endpoints,
    groups,
  }
}

/** 单个 operation → EndpointDef（params / response / docs / mock 自动生成） */
function buildEndpoint(spec, doc, method, url, op) {
  const params = collectParams(spec, doc, op)
  const resSchema = responseSchema(spec, doc, op)
  const example = extractExample(resSchema, doc, spec)

  return {
    title: op.summary || `${method.toUpperCase()} ${url}`,
    desc: op.description || '',
    method: method.toUpperCase(),
    url,
    params,
    // 任意 JSON 都可按递归树展示；需要表格/自定义视图时可在手写端点覆盖 result.kind
    result: { kind: 'json-tree' },
    status: 'test', // Swagger 解析接口默认测试使用（蓝），业务包装端点可覆盖
    swagger: true,
    mock: example === undefined ? null : () => example,
    response: buildResponse(resSchema, doc, spec),
    docs: buildDocs(op, resSchema, doc, spec),
  }
}

/** 取首个 JSON 媒体类型：springdoc 未指定 produces/consumes 时生成通配类型（斜杠星号），优先 application/json */
function jsonMedia(content) {
  if (!content || typeof content !== 'object') return undefined
  return content['application/json'] || Object.values(content)[0]
}

/** 收集请求参数：query/path/header + requestBody（OAS3）/ body（S2） */
function collectParams(spec, doc, op) {
  const out = []
  for (const p of op.parameters || []) {
    if (p.in === 'body') continue // swagger2 body 单独处理
    const schema = spec === 'openapi3' ? deref(p.schema, doc, spec) : p
    out.push(mergeParam(p.name, p.in, p.required, schema, p))
  }
  if (spec === 'openapi3') {
    const bodyMedia = jsonMedia(op.requestBody?.content)
    if (bodyMedia?.schema) {
      const schema = deref(bodyMedia.schema, doc, spec)
      for (const [k, s] of Object.entries(schema?.properties || {})) {
        out.push(mergeParam(k, 'body', schema.required?.includes(k), deref(s, doc, spec), s))
      }
    }
  }
  if (spec === 'swagger2') {
    const body = op.parameters?.find((p) => p.in === 'body')
    const schema = body?.schema ? deref(body.schema, doc, spec) : null
    for (const [k, s] of Object.entries(schema?.properties || {})) {
      out.push(mergeParam(k, 'body', schema.required?.includes(k), deref(s, doc, spec), s))
    }
  }
  return out
}

/** 参数定义合并：类型映射（控件 + 后端语义类型）+ 位置/必填说明 + example 占位 */
function mergeParam(key, loc, required, schema, raw) {
  const t = typeOf(schema)
  const ex = schema?.example ?? raw?.example
  return {
    key,
    label: raw?.description || key,
    desc: `${IN_CN[loc] || loc}${required ? ' · 必填' : ''}`,
    required: !!required,
    in: loc,
    type: t.type,
    apiType: t.apiType, // 后端语义类型（如 array<string>、integer），供类型列展示
    multi: t.multi,
    options: t.options,
    placeholder: ex !== undefined ? String(ex) : t.placeholder,
  }
}

/** schema → 表单类型：string→text / integer·number→text / boolean→bool / enum→select / array→multi-select·textarea / object→textarea
 * 同时返回 apiType：后端语义类型（array 用 <元素类型> 标注），与表单控件类型解耦 */
function typeOf(schema) {
  const type = schema?.type || (schema?.properties ? 'object' : 'string')
  if (type === 'boolean') return { type: 'bool', apiType: 'boolean' }
  if (type === 'array') {
    const items = schema.items || {}
    const itemType = items.type || (items.enum ? 'string' : '')
    if (items.enum) return { type: 'multi-select', multi: true, options: items.enum.map((v) => ({ label: String(v), value: v })), apiType: `array<${itemType}>` }
    return { type: 'textarea', multi: true, placeholder: '数组，如 1,2,3', apiType: `array<${itemType}>` }
  }
  if (type === 'object') return { type: 'textarea', placeholder: 'JSON 对象', apiType: 'object' }
  if (type === 'string') {
    if (schema.enum) return { type: 'select', options: schema.enum.map((v) => ({ label: String(v), value: v })), apiType: 'string' }
    if (schema.format === 'date-time') return { type: 'datetime-local', apiType: 'date-time' }
    if (schema.format === 'date') return { type: 'date', apiType: 'date' }
    return { type: 'text', apiType: 'string' }
  }
  return { type: 'text', placeholder: '数值', apiType: type }
}

/** $ref 解析：递归展开 components.schemas / definitions，环保护（深度限制） */
function deref(schema, doc, spec, seen = new Set(), depth = 0) {
  if (!schema || typeof schema !== 'object' || depth > 10) return schema
  if (!schema.$ref) return schema
  const name = String(schema.$ref).split('/').pop()
  const defs = spec === 'openapi3' ? doc.components?.schemas : doc.definitions
  const target = defs?.[name]
  if (!target || seen.has(name)) return { type: 'object', description: `引用 ${name}` }
  seen.add(name)
  const resolved = deref(target, doc, spec, seen, depth + 1)
  seen.delete(name)
  return resolved
}

/** 200 / 2xx 响应 schema（OAS3 取 content 的 JSON 媒体类型，springdoc 常为通配斜杠星号） */
function responseSchema(spec, doc, op) {
  const resp =
    op.responses?.['200'] ||
    op.responses?.['2xx'] ||
    Object.entries(op.responses || {}).find(([k]) => /^2/.test(k))?.[1]
  if (!resp) return null
  if (spec === 'openapi3') {
    const media = jsonMedia(resp.content)
    return media?.schema ? deref(media.schema, doc, spec) : null
  }
  return resp.schema ? deref(resp.schema, doc, spec) : null
}

/** 递归取响应 example；无 example 时按类型生成占位数据 */
function extractExample(schema, doc, spec, depth = 0) {
  if (!schema || typeof schema !== 'object' || depth > 8) return undefined
  const s = deref(schema, doc, spec)
  if (s?.example !== undefined) return s.example
  if (s?.properties) {
    const obj = {}
    for (const [k, v] of Object.entries(s.properties)) {
      const ev = extractExample(deref(v, doc, spec), doc, spec, depth + 1)
      if (ev !== undefined) obj[k] = ev
    }
    return Object.keys(obj).length ? obj : undefined
  }
  if (s?.type === 'array') {
    const item = extractExample(deref(s.items, doc, spec), doc, spec, depth + 1)
    return item !== undefined ? [item] : []
  }
  switch (s?.type) {
    case 'boolean':
      return true
    case 'integer':
    case 'number':
      return 0
    case 'string':
      return s.format === 'date-time' ? '2026-11-05 12:00:00' : 'string'
    default:
      return undefined
  }
}

/** 响应结构 → 结构化描述 { type, fields }（InputOutput 统一渲染响应表） */
function buildResponse(resSchema, doc, spec) {
  const s = resSchema ? deref(resSchema, doc, spec) : null
  if (!s) return null
  const type = s.type || (s.properties ? 'object' : 'any')
  const desc = { type }
  if (type === 'array') {
    desc.type = 'array'
    desc.fields = collectFields(deref(s.items, doc, spec), doc, spec)
  } else if (s.properties) {
    desc.fields = collectFields(s, doc, spec)
  }
  return desc
}

/** 生成 docs：接口说明 + 响应类型概述（输入输出表由 InputOutput 从 params / response 统一渲染） */
function buildDocs(op, resSchema, doc, spec) {
  const lines = []
  if (op.description) lines.push('## 接口说明', op.description, '')
  const s = resSchema ? deref(resSchema, doc, spec) : null
  if (s) {
    const t = s.type || (s.properties ? 'object' : 'any')
    lines.push('', '## 响应结构', `- 响应类型：${t === 'array' ? `数组（元素：${typeName(s.items)}）` : t}`)
  }
  return lines.join('\n')
}

/** 响应字段扁平化：嵌套对象 / 数组用字段路径（a.b / a[].c），返回结构化行 */
function collectFields(s, doc, spec, prefix = '', depth = 0) {
  const rows = []
  if (!s || typeof s !== 'object' || depth > 6) return rows
  const props = s.properties || {}
  for (const [k, raw] of Object.entries(props)) {
    const v = deref(raw, doc, spec)
    const path = prefix ? `${prefix}.${k}` : k
    rows.push({ key: path, type: typeName(v), required: (s.required || []).includes(k), desc: v?.description || '' })
    if (v?.properties) rows.push(...collectFields(v, doc, spec, path, depth + 1))
    if (v?.type === 'array' && v.items) {
      const it = deref(v.items, doc, spec)
      if (it?.properties) rows.push(...collectFields(it, doc, spec, `${path}[]`, depth + 1))
    }
  }
  return rows
}

/** 字段类型名：数组优先显示 $ref 名称（array<User>），否则带元素类型 */
function typeName(s) {
  const t = s?.type || (s?.properties ? 'object' : 'string')
  if (t === 'array') {
    const ref = s.items?.$ref
    if (ref) return `array<${String(ref).split('/').pop()}>`
    return `array<${s.items?.type || (s.items?.properties ? 'object' : 'any')}>`
  }
  return t
}
