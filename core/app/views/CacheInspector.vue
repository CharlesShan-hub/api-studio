<template>
  <!-- 缓存检查器：全部槽位一览（值预览 / 来源端点 / 刷新 / 清空 / 复制 JSON） -->
  <div
    v-motion
    :initial="{ opacity: 0, x: 24 }"
    :enter="{ opacity: 1, x: 0, transition: { duration: 250 } }"
    :leave="{ opacity: 0, x: 24, transition: { duration: 200 } }"
    class="absolute right-0 top-10 bottom-0 flex z-40"
    :style="{ width: ui.cacheW + 'px' }"
  >
    <Resizer dir="x" :model-value="ui.cacheW" :min="320" :max="640" storage-key="cacheW" @update:model-value="ui.cacheW = $event" />
    <div class="flex flex-1 min-w-0 flex-col bg-panel/80 backdrop-blur-md border-l border-edge shadow-xl">
    <div class="flex-shrink-0 h-9 px-3 flex items-center justify-between border-b border-edge">
      <span class="text-sm font-semibold text-body">缓存检查器</span>
      <div class="flex items-center gap-2">
        <button type="button" class="flex items-center gap-1 text-xs text-muted hover:text-body cursor-pointer" @click="refreshAll"><Icon name="refresh" size="sm" />全部刷新</button>
        <button type="button" class="flex items-center gap-1 text-xs text-muted hover:text-red cursor-pointer" @click="clearAll"><Icon name="trash" size="sm" />全部清空</button>
        <button type="button" class="text-xs text-faint hover:text-body cursor-pointer" title="关闭" @click="close"><Icon name="x-mark" size="sm" /></button>
      </div>
    </div>

    <div class="flex-1 overflow-auto p-2.5 space-y-2">
      <div v-if="!items.length" class="py-10 text-center text-xs text-faint">
        暂无缓存槽 · 执行声明 cache 的端点后自动写入
      </div>
      <div v-for="it in items" :key="it.slot" class="bg-bg border border-edge rounded-md">
        <div class="px-2.5 py-1.5 flex items-center gap-2 border-b border-edge-soft">
          <code class="mono text-xs text-accent">{{ it.slot }}</code>
          <span v-if="it.source" class="text-[10px] text-faint">来源 {{ it.source }}</span>
          <span v-if="it.ttl" class="text-[10px] text-faint">ttl {{ (it.ttl / 1000) }}s</span>
          <div class="flex-1"></div>
          <button type="button" class="flex items-center gap-0.5 text-[10px] text-muted hover:text-body cursor-pointer" @click="refresh(it)"><Icon name="refresh" size="xs" />刷新</button>
          <button type="button" class="flex items-center gap-0.5 text-[10px] text-muted hover:text-red cursor-pointer" @click="clearSlot(it)"><Icon name="trash" size="xs" />清空</button>
          <button type="button" class="flex items-center gap-0.5 text-[10px] text-muted hover:text-body cursor-pointer" @click="copy(it)"><Icon name="copy" size="xs" />复制</button>
        </div>
        <pre class="px-2.5 py-1.5 text-[10px] leading-relaxed text-muted font-mono whitespace-pre-wrap break-all">{{ preview(it) }}</pre>
      </div>
    </div>
    </div>
  </div>
</template>

<script setup>
import { computed, inject } from 'vue'
import * as cacheStore from '../../engine/cacheStore.js'
import { getEndpoint } from '../../engine/registry.js'
import { runner } from '../../engine/runner.js'
import { toast } from '../../engine/toast.js'
import Icon from '../../components/ui/Icon.vue'
import Resizer from '../../components/ui/Resizer.vue'

const ui = inject('ui')

const items = computed(() => cacheStore.all())

/** 值预览：压缩 JSON 截断 260 字符 */
function preview(it) {
  const s = JSON.stringify(it.data)
  return s.length > 260 ? s.slice(0, 260) + '…' : s
}

/** 刷新：重新执行来源端点（silent，成功后自动写回槽） */
async function refresh(it) {
  const d = getEndpoint(it.source)
  if (!d) return
  try {
    await runner.execute(d, {}, { silent: true })
    toast(`「${it.slot}」已刷新`, 'success')
  } catch (e) {
    toast(e?.msg || '刷新失败', 'error')
  }
}

async function refreshAll() {
  for (const it of items.value) {
    if (it.source) await refresh(it)
  }
}

function clearSlot(it) {
  cacheStore.clear(it.slot)
  toast(`「${it.slot}」已清空`)
}

function clearAll() {
  cacheStore.clearAll()
  toast('全部缓存已清空')
}

async function copy(it) {
  try {
    await navigator.clipboard.writeText(JSON.stringify(it.data, null, 2))
    toast('已复制槽位 JSON', 'success')
  } catch {
    toast('复制失败', 'error')
  }
}

function close() {
  ui.cacheOpen = false
}
</script>
