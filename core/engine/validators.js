/* ====== 声明式校验 ======
 * def.validate 支持两种形态：
 * 1. { on: [key...], rule: 'min <= max', msg: '...' }  简单比较表达式（数值）
 * 2. (form) => 错误文案 | ''   自定义函数校验
 * 返回错误文案（空串 = 通过）
 */

/** 求值声明式规则：把 on 中的键代入 rule 表达式，返回布尔 */
function evalRule(v, form) {
  const names = v.on
  const values = names.map((k) => Number(form[k]))
  try {
    // eslint-disable-next-line no-new-func
    return new Function(...names, `return (${v.rule})`)(...values)
  } catch {
    return false
  }
}

export function evaluate(validate, form) {
  if (!validate) return ''
  if (typeof validate === 'function') {
    const msg = validate(form)
    return typeof msg === 'string' ? msg : ''
  }
  if (!validate.rule) return ''
  return evalRule(validate, form) ? '' : (validate.msg || '校验不通过')
}
