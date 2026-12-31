<template>
  <div class="p-3">
    <div v-if="!entries.length" class="py-10 text-center text-faint text-xs">暂无数据</div>
    <div
      v-for="[k, v] in entries"
      :key="k"
      class="flex gap-3 py-1.5 border-b border-edge-soft last:border-0"
    >
      <span class="w-32 shrink-0 text-muted select-text">{{ k }}</span>
      <span class="text-body break-all select-text">{{ fmt(v) }}</span>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  data: { type: [Object, Array, String, Number, Boolean, null], default: null },
})

/** 对象 → 键值条目；数组取首元素（兼容 { list } 结构） */
const entries = computed(() => {
  const d = props.data && !Array.isArray(props.data) && props.data.list
    ? props.data.list
    : props.data
  if (!d || typeof d !== 'object') return []
  const target = Array.isArray(d) ? d[0] : d
  if (!target || typeof target !== 'object') return []
  return Object.entries(target)
})

/** 对象 / 数组压缩为 JSON */
function fmt(v) {
  if (v === undefined || v === null) return '—'
  return typeof v === 'object' ? JSON.stringify(v) : String(v)
}
</script>
