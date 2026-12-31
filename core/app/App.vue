<template>
  <div class="h-screen flex flex-col overflow-hidden">
    <TopBar />
    <div class="flex flex-1 min-h-0">
      <Sidebar :active-id="activeView" @select="openTab" />
      <Resizer dir="x" :model-value="ui.sidebarW" :min="160" :max="480" storage-key="sidebarW" @update:model-value="ui.sidebarW = $event" />
      <div class="flex-1 flex flex-col min-w-0">
        <TabBar
          :tabs="tabs"
          :active-id="activeTab"
          @switch="switchTab"
          @close="closeTab"
          @toggle-pin="togglePin"
        />
        <Workspace :tabs="tabs" :active-tab="activeTab" />
      </div>
    </div>

    <!-- 浮动面板：缓存检查器 / 执行历史 / Swagger 适配器（@leave 手动驱动 v-motion 的 :leave 退出动画） -->
    <Transition @leave="onPanelLeave"><CacheInspector v-if="ui.cacheOpen" /></Transition>
    <Transition @leave="onPanelLeave"><HistoryPanel v-if="ui.historyOpen" /></Transition>
    <Transition @leave="onPanelLeave"><SwaggerPanel v-if="ui.swaggerOpen" /></Transition>
    <Transition @leave="onPanelLeave"><LogicPanel v-if="ui.logicOpen" /></Transition>
    <Transition @leave="onPanelLeave"><ConfigPanel v-if="ui.configOpen" /></Transition>
    <ToastHost />
  </div>
</template>

<script setup>
import { reactive, provide, watch } from 'vue'
import TopBar from './shell/TopBar.vue'
import Sidebar from './shell/Sidebar.vue'
import TabBar from './shell/TabBar.vue'
import Workspace from './views/Workspace.vue'
import CacheInspector from './views/CacheInspector.vue'
import HistoryPanel from './views/HistoryPanel.vue'
import SwaggerPanel from '../components/swagger/SwaggerPanel.vue'
import ConfigPanel from '../components/config/ConfigPanel.vue'
import LogicPanel from '../components/config/LogicPanel.vue'
import ToastHost from '../components/ui/Toast.vue'
import Resizer from '../components/ui/Resizer.vue'
import { useTabs } from '../engine/useTabs.js'
import {
  fetchSwaggerDocument,
  replaceProjectSwagger,
  clearProjectSwagger,
  getEndpoint,
  getStartupEndpoints,
} from '../engine/registry.js'
import { runner } from '../engine/runner.js'
import { toast } from '../engine/toast.js'
import { config, getActiveProject, setActiveProject } from '../engine/configStore.js'
import { buildDefaultForm } from '../engine/formDefaults.js'

const {
  tabs,
  activeTab,
  activeView,
  openTab,
  switchTab,
  closeTab,
  togglePin,
  closeAll,
} = useTabs()

// 浮动面板开关状态（TopBar 控制，面板自身关闭按钮也控制）
// sidebarTick：Swagger 注册等改动分组后自增，驱动 Sidebar 重新计算（注册表为模块级非响应式数组）
// 面板宽度：持久化到 localStorage，Resizer 拖拽实时更新
function loadPanelW(key, fallback) {
  const v = Number(localStorage.getItem(`apiStudio:${key}`))
  return Number.isFinite(v) && v >= 120 ? v : fallback
}
const ui = reactive({
  cacheOpen: false,
  historyOpen: false,
  swaggerOpen: false,
  configOpen: false,
  logicOpen: false,
  activeEndpointId: '',
  sidebarTick: 0,
  sidebarW: loadPanelW('sidebarW', 224),
  cacheW: loadPanelW('cacheW', 416),
  historyW: loadPanelW('historyW', 384),
  swaggerW: loadPanelW('swaggerW', 480),
  configW: loadPanelW('configW', 560),
  logicW: loadPanelW('logicW', 620),
})
provide('ui', ui)
watch(activeView, (v) => { ui.activeEndpointId = v || '' }, { immediate: true })

let loadSeq = 0

/** 导入当前项目的 Swagger：先拉取解析（失败不动旧数据），再按项目替换注册并补全手写端点
 * 连续触发时只允许最后一次生效，避免旧请求覆盖新配置
 */
async function reloadProject() {
  const project = getActiveProject()
  if (!project) {
    ui.sidebarTick++
    return
  }
  const seq = ++loadSeq
  try {
    const parsed = await fetchSwaggerDocument({ backend: project.backend, path: project.swaggerPath })
    if (seq !== loadSeq) return
    const r = replaceProjectSwagger(project.id, parsed)
    toast(
      `${project.label} Swagger 已导入：${r.total} 个接口${r.enriched ? `，${r.enriched} 个手写端点已补全` : ''}`,
      'success',
    )
  } catch (e) {
    if (seq !== loadSeq) return
    // 配置无效 / 后端不可达时清掉旧文档，避免继续展示并请求旧后端的接口
    clearProjectSwagger(project.id)
    ui.sidebarTick++
    toast(`${project.label} Swagger 导入失败：${e?.message || e}`, 'error')
    return
  }

  // 启动自动执行端点（如本地调试登录）：返回的 token 自动写入缓存槽，供后续端点取用
  for (const eid of getStartupEndpoints(project.id)) {
    if (seq !== loadSeq) return
    const def = getEndpoint(eid)
    if (!def) continue
    try {
      await runner.execute(def, buildDefaultForm(def))
    } catch (e) {
      toast(`${def.title} 自动执行失败：${e?.msg || e?.message || e}`, 'error')
    }
  }
  if (seq === loadSeq) ui.sidebarTick++ // 驱动侧边栏按新项目重算分组
}

/** 切换业务项目：清空已打开的调试页；配置变化由下方 watch 统一触发 Swagger 重新导入 */
async function setProject(id) {
  if (id === config.activeProject) return
  closeAll()
  try {
    setActiveProject(id)
  } catch (e) {
    toast(e?.message || '切换项目失败', 'error')
  }
}
provide('setProject', setProject)
provide('reloadProject', reloadProject)

// 当前项目或其连接配置变化时自动重新导入（初始加载也会执行一次）
watch(
  () => {
    const p = getActiveProject()
    return p ? `${p.id}|${p.backend}|${p.swaggerPath}` : ''
  },
  async (key, oldKey) => {
    if (!key) return
    const p = getActiveProject()
    if (oldKey !== undefined && oldKey.split('|')[0] !== p.id) closeAll()
    await reloadProject()
  },
  { immediate: true },
)

// 浮动面板互斥：同时最多打开一个（打开任一自动关闭其余面板）
// 互斥由 TopBar 的 toggle 显式执行，避免 watch 竞态误关刚打开的面板

// Swagger 面板「接口浏览」点选端点时打开主工作区调试页
provide('openView', openTab)

/** 面板退出：v-motion 已挂 motionInstance，委托其 leave 播放 :leave 变体后再移除 */
function onPanelLeave(el, done) {
  if (el.motionInstance?.leave) el.motionInstance.leave(done)
  else done()
}
</script>
