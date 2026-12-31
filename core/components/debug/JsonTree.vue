<template>
  <!-- 通用 JSON 递归树：任意对象/数组/标量，不依赖特定业务结构 -->
  <div class="text-xs font-mono leading-relaxed" :class="depth === 0 ? 'p-3' : ''">
    <!-- 对象 / 数组节点 -->
    <template v-if="isContainer">
      <div class="flex items-center gap-1 group">
        <button
          type="button"
          class="flex min-w-0 flex-1 items-center gap-1.5 py-0.5 text-left cursor-pointer hover:bg-panel-2 rounded"
          @click="open = !open"
        >
          <Icon :name="open ? 'chevron-down' : 'chevron-right'" size="xs" class="text-faint shrink-0" />
          <span v-if="label" class="j-key">{{ label }}</span>
          <span v-if="label" class="text-faint">:</span>
          <span class="text-faint">{{ summary }}</span>
        </button>
        <button
          v-if="path"
          type="button"
          class="opacity-0 group-hover:opacity-100 text-faint hover:text-body cursor-pointer px-1"
          :title="`复制路径 ${path}`"
          @click="copyPath"
        >
          <Icon name="copy" size="xs" />
        </button>
      </div>
      <div v-if="open" class="ml-2.5 pl-2.5 border-l border-edge-soft">
        <JsonTree
          v-for="child in visibleChildren"
          :key="child.key"
          :data="child.value"
          :label="child.label"
          :path="child.path"
          :depth="depth + 1"
        />
        <div v-if="overflowCount" class="py-1 text-[10px] text-faint">
          还有 {{ overflowCount }} 项未展开 · 完整数据见「json」tab
        </div>
      </div>
    </template>

    <!-- 标量节点 -->
    <div v-else class="group flex items-center gap-1.5 py-0.5">
      <span v-if="label" class="j-key shrink-0">{{ label }}</span>
      <span v-if="label" class="text-faint shrink-0">:</span>
      <span class="min-w-0 break-all" :class="valueClass">{{ displayValue }}</span>
      <button
        v-if="path"
        type="button"
        class="opacity-0 group-hover:opacity-100 text-faint hover:text-body cursor-pointer px-1"
        :title="`复制路径 ${path}`"
        @click="copyPath"
      >
        <Icon name="copy" size="xs" />
      </button>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import Icon from '../ui/Icon.vue'
import { joinPath } from '../../engine/jsonPath.js'
import { toast } from '../../engine/toast.js'

defineOptions({ name: 'JsonTree' })

const props = defineProps({
  data: { type: null, default: null },
  label: { type: String, default: '' },
  path: { type: String, default: '' },
  depth: { type: Number, default: 0 },
})

/** 默认展开两层（根 + 第一层），更深的节点点击展开 */
const open = ref(props.depth < 2)
const MAX_ITEMS = 100

const isContainer = computed(() => props.data !== null && typeof props.data === 'object')
const isArray = computed(() => Array.isArray(props.data))
const entries = computed(() => {
  if (!isContainer.value) return []
  if (isArray.value) {
    return props.data.map((v, i) => ({
      key: `[${i}]`,
      label: `[${i}]`,
      value: v,
      path: joinPath(props.path, i),
    }))
  }
  return Object.entries(props.data).map(([k, v]) => ({
    key: k,
    label: k,
    value: v,
    path: joinPath(props.path, k),
  }))
})
const visibleChildren = computed(() => entries.value.slice(0, MAX_ITEMS))
const overflowCount = computed(() => Math.max(0, entries.value.length - MAX_ITEMS))
const summary = computed(() => (isArray.value ? `[${props.data.length}]` : `{${entries.value.length}}`))

const displayValue = computed(() => {
  const v = props.data
  if (v === undefined) return 'undefined'
  if (typeof v === 'string') return JSON.stringify(v)
  if (v === null || typeof v === 'number' || typeof v === 'boolean') return String(v)
  try {
    return JSON.stringify(v)
  } catch {
    return String(v)
  }
})

const valueClass = computed(() => {
  const v = props.data
  if (typeof v === 'string') return 'j-str'
  if (typeof v === 'number') return 'j-num'
  if (typeof v === 'boolean' || v === null) return 'j-lit'
  return 'text-faint'
})

async function copyPath() {
  if (!props.path) return
  try {
    await navigator.clipboard.writeText(props.path)
    toast(`已复制路径 ${props.path}`, 'success')
  } catch {
    toast(`路径：${props.path}`, 'info')
  }
}
</script>
