<template>
  <button
    type="button"
    class="px-3 py-1.5 text-xs rounded border transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
    :class="variantClass"
    @click="$emit('click', $event)"
  >
    <slot />
  </button>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  variant: { type: String, default: 'primary' }, // primary | ghost | danger
})
defineEmits(['click'])

const variantClass = computed(() => {
  const map = {
    primary: 'bg-accent-deep hover:bg-accent border-accent-deep text-white font-medium',
    ghost: 'bg-transparent hover:bg-panel-2 border-edge text-muted hover:text-body',
    danger: 'bg-red-bg hover:bg-red-bg border-red-edge text-red',
  }
  return map[props.variant]
})
</script>
