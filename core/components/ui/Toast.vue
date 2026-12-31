<template>
  <div class="fixed top-12 right-3 z-50 flex flex-col gap-2 w-80">
    <div
      v-for="t in toasts"
      :key="t.id"
      v-motion
      :initial="{ opacity: 0, x: 24 }"
      :enter="{ opacity: 1, x: 0, transition: { duration: 250 } }"
      :leave="{ opacity: 0, x: 24, transition: { duration: 200 } }"
      class="px-3 py-2 text-xs rounded border shadow-lg flex items-center gap-2"
      :class="toneClass(t.type)"
    >
      <Icon :name="iconOf(t.type)" size="sm" class="shrink-0" />
      <span class="min-w-0 break-words">{{ t.msg }}</span>
    </div>
  </div>
</template>

<script setup>
import { toasts } from '../../engine/toast.js'
import Icon from './Icon.vue'

/** 按类型映射配色（语义色 token） */
function toneClass(type) {
  const map = {
    info: 'bg-panel-2 border-edge text-body',
    success: 'bg-green/15 border-green/60 text-green',
    error: 'bg-red-bg border-red-edge text-red',
  }
  return map[type] || map.info
}

/** 按类型映射图标 */
function iconOf(type) {
  const map = { info: 'info', success: 'check-circle', error: 'x-circle' }
  return map[type] || 'info'
}
</script>
