<template>
  <div class="flex-shrink-0 h-10 px-3 flex items-center gap-3 border-b border-edge bg-panel/80 backdrop-blur-md">
    <span class="w-5 h-5 flex items-center justify-center text-white bg-accent rounded"><Icon name="command" size="sm" /></span>
    <span class="text-sm font-semibold text-body">ApiStudio</span>
    <span class="text-[10px] text-muted border border-edge rounded px-1 py-px">{{ env }}</span>

    <div class="flex-1"></div>

    <!-- 业务项目切换：demo / hehuan，侧边栏与 Swagger 默认后端跟随 -->
    <select
      :value="config.activeProject"
      @change="onProjectChange"
      title="切换业务项目"
      class="text-[11px] text-body bg-bg border border-edge rounded px-1.5 py-px outline-none focus:border-accent cursor-pointer"
    >
      <option v-for="p in config.projects" :key="p.id" :value="p.id">{{ p.label }}</option>
    </select>

    <!-- 后端取当前项目配置；可在「配置」面板修改 -->
    <span class="text-[11px] text-muted">后端</span>
    <span class="text-[11px] mono text-muted border border-edge rounded px-1.5 py-px">{{ activeProject?.backend }}</span>

    <!-- 浮动面板开关 -->
    <button
      v-motion
      :hover="{ scale: 1.05 }"
      type="button"
      class="px-2.5 py-1 text-xs rounded border transition-colors cursor-pointer"
      :class="ui.cacheOpen ? 'bg-accent-deep border-accent text-white' : 'border-edge text-muted hover:text-body hover:bg-panel-2'"
      @click="toggleCache"
    >缓存</button>
    <button
      v-motion
      :hover="{ scale: 1.05 }"
      type="button"
      class="px-2.5 py-1 text-xs rounded border transition-colors cursor-pointer"
      :class="ui.historyOpen ? 'bg-accent-deep border-accent text-white' : 'border-edge text-muted hover:text-body hover:bg-panel-2'"
      @click="toggleHistory"
    >历史</button>
    <button
      v-motion
      :hover="{ scale: 1.05 }"
      type="button"
      class="px-2.5 py-1 text-xs rounded border transition-colors cursor-pointer"
      :class="ui.swaggerOpen ? 'bg-accent-deep border-accent text-white' : 'border-edge text-muted hover:text-body hover:bg-panel-2'"
      @click="toggleSwagger"
    >Swagger</button>
    <button
      v-motion
      :hover="{ scale: 1.05 }"
      type="button"
      class="px-2.5 py-1 text-xs rounded border transition-colors cursor-pointer"
      :class="ui.logicOpen ? 'bg-accent-deep border-accent text-white' : 'border-edge text-muted hover:text-body hover:bg-panel-2'"
      @click="toggleLogic"
    >逻辑</button>
    <button
      v-motion
      :hover="{ scale: 1.05 }"
      type="button"
      class="px-2.5 py-1 text-xs rounded border transition-colors cursor-pointer"
      :class="ui.configOpen ? 'bg-accent-deep border-accent text-white' : 'border-edge text-muted hover:text-body hover:bg-panel-2'"
      @click="toggleConfig"
    >配置</button>
  </div>
</template>

<script setup>
import { computed, inject } from 'vue'
import { config, getActiveProject } from '../../engine/configStore.js'
import Icon from '../../components/ui/Icon.vue'

const ui = inject('ui')
const setProject = inject('setProject', () => {})
const activeProject = computed(() => getActiveProject())

function onProjectChange(e) {
  setProject(e.target.value)
}

/** 三个浮动面板互斥：打开任一时自动关闭其余两个（显式执行，避免 watch 竞态误关） */
function togglePanel(key) {
  const v = !ui[key]
  ui[key] = v
  if (v) {
    for (const k of ['cacheOpen', 'historyOpen', 'swaggerOpen', 'configOpen', 'logicOpen']) {
      if (k !== key) ui[k] = false
    }
  }
}
const toggleCache = () => togglePanel('cacheOpen')
const toggleHistory = () => togglePanel('historyOpen')
const toggleSwagger = () => togglePanel('swaggerOpen')
const toggleConfig = () => togglePanel('configOpen')
const toggleLogic = () => togglePanel('logicOpen')
const env = import.meta.env.DEV ? 'dev' : 'prod'
</script>
