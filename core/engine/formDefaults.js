/* ====== 表单默认值 ======
 * ParamForm 与 startup 自动执行共用同一套默认值规则
 */
export function defaultValueOf(p) {
  if (p.type === 'bool') return false
  if (p.type === 'multi-select') return []
  if (p.type === 'phases') return ['', '', '']
  const d = typeof p.default === 'function' ? p.default() : p.default
  return d ?? ''
}

/** 按端点参数声明生成初始表单值 */
export function buildDefaultForm(def) {
  const form = {}
  for (const p of def?.params || []) form[p.key] = defaultValueOf(p)
  return form
}
