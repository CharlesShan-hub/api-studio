<template>
  <div class="flex-1 min-h-0 bg-bg">
    <!-- 空态：欢迎卡片 -->
    <div v-if="tabs.length === 0" class="h-full flex items-center justify-center">
      <div class="text-center">
        <div class="text-base font-semibold text-body">ApiStudio · 统一 API 调试框架</div>
        <div class="mt-1.5 text-xs text-faint">从左侧分组选择要调试的 API，参数填好后点「执行」查看返回</div>
      </div>
    </div>
    <!-- 标签页：每个 tab 一个 CommandPage，仅激活的显示 -->
    <div v-for="t in tabs" :key="t.id" v-show="t.id === activeTab" class="h-full">
      <CommandPage :def="defOf(t.viewId)" />
    </div>
  </div>
</template>

<script setup>
import CommandPage from '../../components/debug/CommandPage.vue'
import { getEndpoint } from '../../engine/registry.js'

defineProps({
  tabs: { type: Array, default: () => [] },
  activeTab: { type: String, default: '' },
})

function defOf(viewId) {
  return getEndpoint(viewId)
}
</script>
