<template>
  <!-- 执行历史：每次执行的时间 / 端点 / 入参 / 耗时 / 状态，点击展开结果回看 -->
  <div
    v-motion
    :initial="{ opacity: 0, x: 24 }"
    :enter="{ opacity: 1, x: 0, transition: { duration: 250 } }"
    :leave="{ opacity: 0, x: 24, transition: { duration: 200 } }"
    class="absolute top-10 bottom-0 flex z-40"
    :style="{ width: ui.historyW + 'px', right: ui.cacheOpen ? ui.cacheW + 'px' : '0px' }"
  >
    <Resizer dir="x" :model-value="ui.historyW" :min="320" :max="640" storage-key="historyW" @update:model-value="ui.historyW = $event" />
    <div class="flex flex-1 min-w-0 flex-col bg-panel/80 backdrop-blur-md border-l border-edge shadow-xl">
    <div class="flex-shrink-0 h-9 px-3 flex items-center justify-between border-b border-edge">
      <span class="text-sm font-semibold text-body">执行历史</span>
      <div class="flex items-center gap-2">
        <button type="button" class="flex items-center gap-1 text-xs text-muted hover:text-red cursor-pointer" @click="clearHistory()"><Icon name="trash" size="sm" />清空</button>
        <button type="button" class="text-xs text-faint hover:text-body cursor-pointer" title="关闭" @click="close"><Icon name="x-mark" size="sm" /></button>
      </div>
    </div>

    <div class="flex-1 overflow-auto p-2 space-y-1.5">
      <div v-if="!history.length" class="py-10 text-center text-xs text-faint">暂无执行记录</div>
      <div
        v-for="h in history"
        :key="h.id"
        class="bg-bg border border-edge rounded-md cursor-pointer hover:border-accent"
        @click="toggle(h.id)"
      >
        <div class="px-2.5 py-1.5 flex items-center gap-2">
          <span class="w-1.5 h-1.5 rounded-full flex-shrink-0" :class="h.status === 'ok' ? 'bg-green' : h.status === 'error' ? 'bg-red' : 'bg-yellow'"></span>
          <span class="text-xs text-body truncate">{{ titleOf(h.defId) }}</span>
          <span class="text-[10px] text-faint flex-shrink-0">{{ h.time }}</span>
          <span v-if="h.status !== 'running'" class="text-[10px] text-faint flex-shrink-0">{{ h.elapsed }}ms</span>
        </div>
        <div class="px-2.5 pb-1 text-[10px] text-faint font-mono truncate">
          {{ h.status === 'error' ? h.error : paramsText(h.params) }}
        </div>
        <JsonViewer v-if="openId === h.id && h.status === 'ok' && h.result !== undefined" :data="h.result" />
      </div>
    </div>
    </div>
  </div>
</template>

<script setup>
import { inject, ref } from 'vue'
import { history, clearHistory } from '../../engine/history.js'
import { getEndpoint } from '../../engine/registry.js'
import JsonViewer from '../../components/debug/JsonViewer.vue'
import Icon from '../../components/ui/Icon.vue'
import Resizer from '../../components/ui/Resizer.vue'

const ui = inject('ui')
const openId = ref('')

function titleOf(defId) {
  return getEndpoint(defId)?.title ?? defId
}

function paramsText(params) {
  const s = JSON.stringify(params)
  return s.length > 60 ? s.slice(0, 60) + '…' : s
}

function toggle(id) {
  openId.value = openId.value === id ? '' : id
}

function close() {
  ui.historyOpen = false
}
</script>
