<template>
  <!-- 色点 + 文字：颜色只表达状态，method 就是纯文字，无边框无底色 -->
  <span class="inline-flex items-center gap-1 text-[10px] font-semibold" :class="textClass">
    <span class="w-1.5 h-1.5 rounded-full" :class="dotClass" />
    <slot />
  </span>
</template>

<script>
/* ====== 端点状态 → 标签颜色 ======
 * 颜色只代表端点状态，与 method（GET/POST/WS 纯文字）解耦：
 * test 测试使用（蓝） / prod 正式 API（绿） / dev 开发中（橙）
 */
export const STATUS_TONE = { test: 'blue', prod: 'green', dev: 'orange' }

export function statusTone(status) {
  return STATUS_TONE[status] || 'blue' // 未声明状态默认按测试使用（蓝）
}
</script>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  tone: { type: String, default: 'green' }, // green | blue | orange | muted
})

const textClass = computed(() => {
  const map = {
    green: 'text-green',
    blue: 'text-blue',
    orange: 'text-yellow',
    muted: 'text-muted',
  }
  return map[props.tone]
})

const dotClass = computed(() => {
  const map = {
    green: 'bg-green',
    blue: 'bg-blue',
    orange: 'bg-yellow',
    muted: 'bg-muted/70',
  }
  return map[props.tone]
})
</script>
