<template>
  <div class="py-12 text-center text-faint text-xs">
    {{ text }}
  </div>
</template>

<script setup>
defineProps({
  text: { type: String, default: '暂无数据' },
})
</script>
