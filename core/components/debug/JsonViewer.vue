<template>
  <pre class="p-3.5 text-xs leading-relaxed text-body font-mono whitespace-pre-wrap break-words" v-html="html"></pre>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  data: { type: [Object, Array, String, Number, Boolean, null], default: null },
})

/** 任意值转缩进 JSON 文本（无引用值原样字符串化） */
function prettyOf(v) {
  try {
    return JSON.stringify(v, null, 2)
  } catch {
    return String(v)
  }
}

/** HTML 转义（字符串值可能含 < > &，避免 v-html 注入） */
function esc(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

/** 轻量 JSON 语法高亮：key / 字符串 / 数字 / 布尔·null，其他标点保持原色 */
function highlight(v) {
  const s = esc(prettyOf(v))
  return s.replace(
    /("(?:\\u[a-fA-F0-9]{4}|\\[^u]|[^\\"])*")(\s*:)|("(?:\\u[a-fA-F0-9]{4}|\\[^u]|[^\\"])*")|\b(true|false|null)\b|(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)/g,
    (m, key, colon, str, lit, num) => {
      if (key) return `<span class="j-key">${key}</span>${colon}`
      if (str) return `<span class="j-str">${str}</span>`
      if (lit) return `<span class="j-lit">${lit}</span>`
      if (num) return `<span class="j-num">${num}</span>`
      return m
    },
  )
}

const html = computed(() => highlight(props.data))
</script>

<style>
/* JSON 高亮配色（one dark 风）：v-html 注入的 span 需全局样式 */
.j-key { color: var(--j-key); }
.j-str { color: var(--j-str); }
.j-num { color: var(--j-num); }
.j-lit { color: var(--j-lit); }
</style>
