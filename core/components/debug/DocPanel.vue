<template>
  <div class="doc px-3 py-2" v-html="html"></div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  docs: { type: String, default: '' },
})

/** 轻量渲染 docs：支持 ## / ### 标题、- 列表、| 表格、**粗体**、`代码`；先整体 HTML 转义防注入 */
function fmtDocs(raw) {
  const lines = raw.split('\n')
  const out = []
  let inList = false
  let i = 0
  while (i < lines.length) {
    const t = escapeHtml(lines[i]).trim()
    if (t.startsWith('|')) {
      if (inList) { out.push('</ul>'); inList = false }
      const table = [t]
      while (i + 1 < lines.length && escapeHtml(lines[i + 1]).trim().startsWith('|')) {
        table.push(escapeHtml(lines[++i]).trim())
      }
      out.push(renderTable(table))
    } else if (/^###\s+/.test(t)) {
      if (inList) { out.push('</ul>'); inList = false }
      out.push(`<div class="doc-h3">${t.replace(/^###\s+/, '')}</div>`)
    } else if (/^##\s+/.test(t)) {
      if (inList) { out.push('</ul>'); inList = false }
      out.push(`<div class="doc-h2">${t.replace(/^##\s+/, '')}</div>`)
    } else if (/^-\s+/.test(t)) {
      if (!inList) { out.push('<ul class="doc-ul">'); inList = true }
      out.push(`<li>${inline(t.replace(/^-\s+/, ''))}</li>`)
    } else if (t === '') {
      if (inList) { out.push('</ul>'); inList = false }
    } else {
      if (inList) { out.push('</ul>'); inList = false }
      out.push(`<p>${inline(t)}</p>`)
    }
    i++
  }
  if (inList) out.push('</ul>')
  return out.join('')
}

/** 渲染 markdown 表格：首行表头，第二行 --- 分隔，其余为数据行 */
function renderTable(rows) {
  const head = splitRow(rows[0]).map((c) => `<th>${inline(c)}</th>`).join('')
  const bodyStart = rows.length > 1 && /^[\s|:-]+$/.test(rows[1].replace(/[^\s|:-]/g, '')) ? 2 : 1
  const body = rows
    .slice(bodyStart)
    .map((r) => `<tr>${splitRow(r).map((c) => `<td>${inline(c)}</td>`).join('')}</tr>`)
    .join('')
  return `<table class="doc-table"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>`
}

/** 行拆单元格：兼容带或不带首尾竖线 */
function splitRow(r) {
  const cells = r.split('|').map((c) => c.trim())
  return r.startsWith('|') ? cells.slice(1, -1) : cells.filter(Boolean)
}

function escapeHtml(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

/** 行内标记：**粗体** 与 `代码`（在转义之后做，插入的标签是安全的） */
function inline(s) {
  return s
    .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
    .replace(/`([^`]+)`/g, '<code class="doc-code">$1</code>')
}

const html = computed(() => fmtDocs(props.docs))
</script>

<style>
/* v-html 注入的内容，样式需全局 */
.doc-h2 { font-size: 13px; font-weight: 600; color: var(--text); margin: 10px 0 4px; }
.doc-h3 { font-size: 12px; font-weight: 600; color: var(--muted); margin: 8px 0 3px; }
.doc-ul { margin: 4px 0; padding-left: 16px; }
.doc-ul li { font-size: 12px; color: var(--muted); line-height: 1.7; }
.doc p { font-size: 12px; color: var(--muted); line-height: 1.7; margin: 4px 0; }
.doc-table { width: 100%; border-collapse: collapse; margin: 6px 0; font-size: 11px; }
.doc-table th { text-align: left; font-weight: 600; color: var(--text); background: var(--panel-2); padding: 3px 8px; border: 1px solid var(--edge); }
.doc-table td { color: var(--muted); padding: 3px 8px; border: 1px solid var(--edge); line-height: 1.6; }
.doc-code {
  padding: 0 4px;
  font-family: Consolas, "SF Mono", monospace;
  font-size: 11px;
  color: var(--yellow);
  background: var(--panel-2);
  border: 1px solid var(--edge-soft);
  border-radius: 3px;
}
</style>
