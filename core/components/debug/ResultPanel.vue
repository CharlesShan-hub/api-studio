<template>
  <div class="flex flex-col h-full min-h-0">
    <div class="flex flex-shrink-0 border-b border-edge">
      <button
        v-for="t in TABS"
        :key="t.key"
        type="button"
        class="flex-1 py-1.5 text-xs text-center border-b-2 bg-transparent cursor-pointer transition-colors"
        :class="view === t.key ? 'text-body border-accent' : 'text-muted border-transparent hover:text-body'"
        @click="view = t.key"
      >
        {{ t.label }}
      </button>
    </div>

    <div class="flex-1 overflow-auto min-h-0">
      <!-- 就绪 / 请求中 / 错误 三态 -->
      <div v-if="status === 'idle'" class="py-10 text-center text-faint text-xs">{{ idleText }}</div>
      <div v-else-if="status === 'loading'" class="py-10 text-center text-muted text-xs">请求中…</div>
      <div v-else-if="status === 'error'" class="m-3.5 p-3.5 text-xs text-red bg-red-bg border border-red-edge rounded whitespace-pre-wrap break-all">
        {{ error }}
      </div>

      <!-- 成功态：结果视图（注册表分发） / JSON -->
      <template v-else-if="view === 'result'">
        <component v-if="resultComp" :is="resultComp" :data="data" :def="def" />
        <JsonTree v-else :data="data" />
      </template>
      <JsonViewer v-else :data="data" />
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { getResult } from '../../engine/registry.js'
import JsonTree from './JsonTree.vue'
import JsonViewer from './JsonViewer.vue'

const props = defineProps({
  status: { type: String, default: 'idle' }, // idle | loading | ok | error
  data: { type: [Object, Array, String, Number, Boolean, null], default: null },
  error: { type: String, default: '' },
  elapsed: { type: Number, default: 0 },
  result: { type: Object, default: null }, // def.result，如 { kind: 'data-table' }
  placeholder: { type: Boolean, default: false }, // 二期规划占位：右侧只留空框架
  def: { type: Object, default: null },
})

const TABS = [
  { key: 'json', label: 'json' },
  { key: 'result', label: '结果' },
]
const view = ref('result')

const resultKind = computed(() => props.result?.kind ?? '')
const resultComp = computed(() => (resultKind.value ? getResult(resultKind.value) : null))

const idleText = computed(() => (props.placeholder ? '二期规划接口 · 待实现，右侧框架预留' : '填写左侧参数后点击「执行」'))
</script>
