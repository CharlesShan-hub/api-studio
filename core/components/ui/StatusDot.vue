<template>
  <span
    class="inline-block w-2 h-2 rounded-full"
    :class="on ? 'bg-green' : 'bg-yellow'"
    :title="on ? '已连接 / 已登录' : '未连接 / 未登录'"
  ></span>
</template>

<script setup>
defineProps({
  on: { type: Boolean, default: false },
})
</script>
