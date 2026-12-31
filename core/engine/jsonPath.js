/* ====== JSON 路径工具 ======
 * 支持点路径与方括号路径：data.token、data.list[0].id、data.list[0]['user name']
 * 仅用于从任意 JSON 结构中安全取值，不使用 eval / new Function
 */

/** 解析路径为键序列（字符串键或数组下标） */
export function parsePath(path) {
  const text = String(path ?? '').trim()
  if (!text) return []
  const keys = []
  let i = 0
  while (i < text.length) {
    const ch = text[i]
    if (ch === '.') {
      i++
      continue
    }
    if (ch === '[') {
      i++
      while (i < text.length && text[i] === ' ') i++
      if (text[i] === '"' || text[i] === "'") {
        const quote = text[i++]
        let s = ''
        while (i < text.length && text[i] !== quote) {
          if (text[i] === '\\' && i + 1 < text.length) {
            s += text[i + 1]
            i += 2
          } else {
            s += text[i++]
          }
        }
        if (text[i] === quote) i++
        while (i < text.length && text[i] === ' ') i++
        if (text[i] === ']') i++
        keys.push(s)
      } else {
        let s = ''
        while (i < text.length && text[i] !== ']') s += text[i++]
        if (text[i] === ']') i++
        const t = s.trim()
        keys.push(/^-?\d+$/.test(t) ? Number(t) : t)
      }
      continue
    }
    let s = ''
    while (i < text.length && text[i] !== '.' && text[i] !== '[') s += text[i++]
    if (s) keys.push(s)
    else i++ // 防止异常路径死循环
  }
  return keys
}

/** 按路径从 JSON 取值；路径为空时返回原对象，路径不存在返回 fallback */
export function getByPath(data, path, fallback = undefined) {
  if (path === undefined || path === null || path === '') return data
  const keys = parsePath(path)
  let cur = data
  for (const k of keys) {
    if (cur === null || cur === undefined) return fallback
    cur = cur[k]
  }
  return cur === undefined ? fallback : cur
}

/** 拼接子节点路径：普通 key 用 .key，特殊 key 用 ['key']，数组下标用 [0] */
export function joinPath(base, key) {
  const root = String(base ?? '')
  if (typeof key === 'number') return `${root}[${key}]`
  const k = String(key)
  if (/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(k)) return root ? `${root}.${k}` : k
  return `${root}[${JSON.stringify(k)}]`
}
