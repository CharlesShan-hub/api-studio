<template>
  <div class="flex-shrink-0 h-9 flex items-end px-1.5 border-b border-edge bg-panel overflow-x-auto">
    <template v-if="tabs.length">
      <div
        v-for="t in tabs"
        :key="t.id"
        class="group flex items-center gap-1.5 px-3 py-1.5 text-xs border-b-2 cursor-pointer whitespace-nowrap transition-colors"
        :class="t.id === activeId ? 'text-body border-accent bg-panel-2' : 'text-muted border-transparent hover:text-body'"
        @click="$emit('switch', t.id)"
        @dblclick="$emit('toggle-pin', t.id)"
      >
        <Icon v-if="t.pinned" name="pin" size="xs" class="text-accent" />
        {{ t.title }}
        <button
          type="button"
          class="text-faint hover:text-red opacity-0 group-hover:opacity-100 transition-opacity"
          title="关闭"
          @click.stop="$emit('close', t.id)"
        ><Icon name="x-mark" size="sm" /></button>
      </div>
    </template>
    <span v-else class="px-3 py-1.5 text-xs text-faint">从左侧选择要调试的 API</span>
  </div>
</template>

<script setup>
import Icon from '../../components/ui/Icon.vue'

defineProps({
  tabs: { type: Array, default: () => [] },
  activeId: { type: String, default: '' },
})
defineEmits(['switch', 'close', 'toggle-pin'])
</script>
