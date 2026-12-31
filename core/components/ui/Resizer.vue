<template>
  <!-- 拖拽调整大小手柄：x 横向改宽 / y 纵向改高，悬停高亮，拖动时随鼠标实时更新 modelValue -->
  <div
    class="shrink-0 self-stretch relative group transition-colors"
    :class="isX ? 'w-1 cursor-col-resize' : 'h-1 cursor-row-resize'"
    title="拖拽调整大小"
    @mousedown="start"
  >
    <div class="absolute inset-0 opacity-0 group-hover:opacity-100 bg-accent/40 transition-opacity"></div>
  </div>
</template>

<script setup>
import { computed, watch } from 'vue'

const props = defineProps({
  modelValue: { type: Number, required: true },
  /** x：横向拖拽改宽度；y：纵向拖拽改高度 */
  dir: { type: String, default: 'x' },
  min: { type: Number, default: 120 },
  max: { type: Number, default: 2000 },
  /** 非空时把最新尺寸写入 localStorage（apiStudio:key） */
  storageKey: { type: String, default: '' },
})
const emit = defineEmits(['update:modelValue'])

const isX = computed(() => props.dir === 'x')

watch(
  () => props.modelValue,
  (v) => {
    if (props.storageKey) localStorage.setItem(`apiStudio:${props.storageKey}`, String(v))
  },
)

function start(e) {
  if (e.button !== 0) return
  e.preventDefault()
  const base = props.modelValue
  const sx = e.clientX
  const sy = e.clientY
  const onMove = (ev) => {
    const delta = isX.value ? ev.clientX - sx : ev.clientY - sy
    emit('update:modelValue', Math.min(props.max, Math.max(props.min, base + delta)))
  }
  const onUp = () => {
    window.removeEventListener('mousemove', onMove)
    window.removeEventListener('mouseup', onUp)
    document.body.style.cursor = ''
    document.body.style.userSelect = ''
  }
  window.addEventListener('mousemove', onMove)
  window.addEventListener('mouseup', onUp)
  document.body.style.cursor = isX.value ? 'col-resize' : 'row-resize'
  document.body.style.userSelect = 'none'
}
</script>
