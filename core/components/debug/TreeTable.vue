<template>
  <div class="text-xs">
    <!-- 叶子层：字段表格 -->
    <table v-if="isLeaf" class="w-full">
      <thead>
        <tr class="text-left text-faint">
          <th v-for="k in leafKeys" :key="k" class="px-2 py-1 border-b border-edge font-normal">{{ k }}</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="row in rows" :key="keyOf(row)" class="hover:bg-panel-2">
          <td v-for="k in leafKeys" :key="k" class="px-2 py-1 border-b border-edge-soft truncate max-w-[12rem]">{{ row[k] }}</td>
        </tr>
      </tbody>
    </table>

    <!-- 非叶子层：展开行 + 递归子表 -->
    <div v-else>
      <template v-for="row in rows" :key="keyOf(row)">
        <button
          type="button"
          class="w-full flex items-center gap-1.5 px-1.5 py-1 text-left hover:bg-panel-2 cursor-pointer"
          @click="toggle(row)"
        >
          <Icon name="chevron-right" size="sm" class="transition-transform" :class="{ 'rotate-90': open.has(keyOf(row)) }" />
          <span class="font-semibold text-body">{{ row[level.nameKey] }}</span>
          <span class="text-faint text-[10px]">{{ childCount(row) }} 个子项</span>
        </button>
        <div v-if="open.has(keyOf(row))" class="ml-3 pl-2 border-l border-edge-soft">
          <TreeTable :data="childrenOf(row)" :def="def" :depth="depth + 1" />
        </div>
      </template>
    </div>
  </div>
</template>

<script setup>
import { computed, reactive } from 'vue'
import Icon from '../ui/Icon.vue'

defineOptions({ name: 'TreeTable' })

const props = defineProps({
  data: { type: [Array, Object], default: null },
  def: { type: Object, default: null },
  depth: { type: Number, default: 0 },
})

// 展开状态（行唯一键 → 是否展开），刷新后重置
const open = reactive(new Set())

const tree = computed(() => props.def?.result?.tree || [])
const level = computed(() => tree.value[props.depth])
const isLeaf = computed(() => !level.value?.childrenKey)

// 数据数组化：直接数组或对象内第一个数组字段（兼容 { xx: [...] } 包装）
const rows = computed(() => {
  const d = props.data
  if (Array.isArray(d)) return d
  if (d && typeof d === 'object') {
    const arr = Object.values(d).find(Array.isArray)
    return arr || []
  }
  return []
})

// 叶子层列：取首行全部字段（键顺序稳定即可）
const leafKeys = computed(() => (rows.value.length ? Object.keys(rows.value[0]) : []))

function keyOf(row) {
  return row?.id ?? row?.ycid ?? row?.name ?? JSON.stringify(row)
}

function childCount(row) {
  const kids = row?.[level.value.childrenKey]
  return Array.isArray(kids) ? kids.length : 0
}

function childrenOf(row) {
  return row?.[level.value.childrenKey] || []
}

function toggle(row) {
  const k = keyOf(row)
  if (open.has(k)) {
    open.delete(k)
  } else {
    open.add(k)
  }
}
</script>
