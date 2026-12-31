<template>
  <div class="flex flex-col h-full min-h-0 p-3 space-y-2.5">
    <!-- 连接状态 + 地址 + 帧计数 -->
    <div class="flex items-center gap-2">
      <span class="text-xs font-semibold text-body">WebSocket</span>
      <span class="inline-flex items-center gap-1.5 text-[10px]" :class="stateChip">
        <span class="w-1.5 h-1.5 rounded-full" :class="stateDot" />
        {{ stateText }}
      </span>
      <code class="mono text-[10px] text-faint truncate flex-1">{{ url }}</code>
      <span class="text-[10px] text-faint">{{ frames.length }} 帧</span>
    </div>

    <!-- 订阅的遥测点 -->
    <div v-if="ycIds.length" class="flex flex-wrap gap-1">
      <span v-for="yc in ycIds" :key="yc" class="text-[10px] px-1.5 py-px rounded bg-bg border border-edge text-muted">{{ yc }}</span>
    </div>

    <!-- 帧流（最新在前） -->
    <div class="flex-1 min-h-0 overflow-auto space-y-1.5 bg-bg border border-edge rounded-md p-2">
      <div v-for="(f, i) in frames" :key="i" class="border-b border-edge-soft last:border-0 pb-1.5">
        <span class="mono text-[10px] text-faint">{{ f.time }}</span>
        <JsonViewer :data="f.frame" />
      </div>
      <div v-if="!frames.length" class="py-8 text-center text-xs text-faint">
        {{ state === 'open' ? '等待推送…' : '连接建立后自动订阅并接收推送' }}
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { wsUrl, createWsStream } from '../../engine/ws.js'
import { resolveTarget } from '../../engine/configStore.js'
import JsonViewer from './JsonViewer.vue'

const props = defineProps({
  data: { type: [Object, Array, null], default: null }, // 表单参数：ycIds / interval
  def: { type: Object, default: null }, // 端点定义：url / target
})

const state = ref('idle') // connecting | open | reconnecting | closed
const frames = ref([])

// 请求时按运行时配置解析（显式 target → 所属项目 → 当前项目），配置修改后自动重连
const target = computed(() => resolveTarget(props.def))
const url = computed(() => wsUrl(target.value, props.def?.url || '/ws/demo'))
const ycIds = computed(() => {
  const v = props.data?.ycIds
  const list = Array.isArray(v) ? v : String(v || '').split(',')
  return list.map((s) => String(s).trim()).filter(Boolean)
})
const heartbeatMs = computed(() => Number(props.data?.interval || 10) * 1000)

const STATE_TEXT = { idle: '待启动', connecting: '连接中', open: '已连接', reconnecting: '重连中', closed: '已关闭' }
const STATE_DOT = { idle: 'bg-muted/70', connecting: 'bg-blue', open: 'bg-green', reconnecting: 'bg-yellow', closed: 'bg-muted/70' }
const STATE_CHIP = { idle: 'text-muted', connecting: 'text-blue', open: 'text-green', reconnecting: 'text-yellow', closed: 'text-muted' }
const stateText = computed(() => STATE_TEXT[state.value])
const stateDot = computed(() => STATE_DOT[state.value])
const stateChip = computed(() => STATE_CHIP[state.value])

let stream = null

function connect() {
  stream?.close()
  stream = createWsStream({
    url: url.value,
    heartbeatMs: heartbeatMs.value,
    onState: (s) => (state.value = s),
    onFrame: (frame) => {
      frames.value.unshift({ time: new Date().toLocaleTimeString(), frame })
      if (frames.value.length > 200) frames.value.length = 200 // 帧流截断，防内存膨胀
    },
  })
  stream.subscribe({ ID: 'apiStudio', type: 'yc', data: ycIds.value })
}

onMounted(connect)

// 后端地址或端点路径变化时重连（例如在配置面板修改当前项目后端）
watch(url, (next, prev) => {
  if (prev && next !== prev) {
    frames.value = []
    connect()
  }
})

onBeforeUnmount(() => stream?.close())
</script>
