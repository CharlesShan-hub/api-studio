<template>
  <div class="flex flex-1 min-h-0">
    <div class="shrink-0 min-w-0 overflow-auto" :style="{ width: left + 'px' }">
      <slot name="left" />
    </div>
    <div
      class="w-1 cursor-col-resize bg-edge-soft hover:bg-accent transition-colors"
      :class="{ 'bg-accent': dragging }"
      @mousedown="onDown"
    ></div>
    <div class="flex-1 min-w-0 overflow-hidden">
      <slot name="right" />
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'

const props = defineProps({
  left: { type: Number, default: 440 },
  min: { type: Number, default: 220 },
})
const emit = defineEmits(['update:left'])

const dragging = ref(false)

/** 拖拽分栏：限 min ~ 屏宽 70% */
function onDown(e) {
  e.preventDefault()
  dragging.value = true
  const startX = e.clientX
  const startW = props.left
  const max = Math.round(window.innerWidth * 0.7)
  const move = (ev) => {
    emit('update:left', Math.max(props.min, Math.min(max, startW + (ev.clientX - startX))))
  }
  const up = () => {
    dragging.value = false
    document.body.style.userSelect = ''
    document.removeEventListener('mousemove', move)
    document.removeEventListener('mouseup', up)
  }
  document.body.style.userSelect = 'none'
  document.addEventListener('mousemove', move)
  document.addEventListener('mouseup', up)
}
</script>
