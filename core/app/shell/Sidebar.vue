<template>
  <aside class="flex-shrink-0 flex flex-col border-r border-edge bg-panel" :style="{ width: ui.sidebarW + 'px' }">
    <div class="flex-1 min-h-0 flex flex-col p-2.5 gap-2">
      <input
        v-model="q"
        type="text"
        placeholder="搜索 API 名称 / 路径…"
        class="flex-shrink-0 px-2.5 py-2 text-xs rounded-md bg-bg border border-edge text-body placeholder:text-faint outline-none focus:border-accent"
      />
      <div class="flex-1 overflow-auto -mx-1 px-1 pb-1 space-y-1">
        <template v-for="g in visibleGroups" :key="g.label">
          <button
            type="button"
            class="w-full flex items-center gap-2 px-2.5 py-2 text-left text-xs text-muted hover:text-body hover:bg-panel-2 rounded-md cursor-pointer transition-colors"
            @click="toggleGroup(g.label)"
          >
            <Icon
              name="chevron-right"
              size="xs"
              class="transition-transform"
              :class="{ 'rotate-90': !isCollapsed(g.label) }"
            />
            <span class="font-semibold">{{ g.label }}</span>
            <span v-if="q && g.items.length" class="text-faint ml-auto">{{ g.items.length }}</span>
          </button>
          <template v-if="!isCollapsed(g.label)">
            <!-- 子项对齐线 + 组内紧凑：同组靠近、组间拉开 -->
            <div class="ml-2.5 pl-2 border-l border-edge space-y-0.5 mt-0.5 mb-1">
              <button
                v-for="id in g.items"
                :key="id"
                type="button"
                class="w-full flex items-center gap-2.5 px-2 py-1.5 text-left text-xs rounded-md cursor-pointer transition-colors"
                :class="id === activeId ? 'bg-accent/15 text-body' : 'text-muted hover:text-body hover:bg-panel-2'"
                @click="$emit('select', id)"
              >
                <Tag :tone="toneOf(id)">{{ labelOf(id) }}</Tag>
                <span class="truncate">{{ titleOf(id) }}</span>
              </button>
            </div>
          </template>
        </template>
        <div v-if="q && !visibleGroups.length" class="px-3 py-6 text-center text-xs text-faint">无匹配的 API</div>
      </div>
    </div>
  </aside>
</template>

<script setup>
import { ref, computed, inject, watch } from 'vue'
import {
  groupsByProject,
  getEndpoint,
  swaggerRefMatched,
  hasSwaggerEndpoints,
  hasBusinessProject,
  projectShowsSwagger,
} from '../../engine/registry.js'
import { config } from '../../engine/configStore.js'
import Icon from '../../components/ui/Icon.vue'
import Tag, { statusTone } from '../../components/ui/Tag.vue'

const ui = inject('ui') // sidebarTick 自增时触发 visibleGroups 重算（注册表非响应式）

const props = defineProps({
  activeId: { type: String, default: '' },
})
defineEmits(['select'])

const q = ref('')
// 默认全部分组折叠，点击分组名展开；搜索时强制全展开
// 按当前项目初始化，切换项目时重建（新项目的分组保持全折叠）
const collapsed = ref(new Set())
function resetCollapsed() {
  collapsed.value = new Set(groupsByProject(config.activeProject).map((g) => g.label))
}
resetCollapsed()
watch(() => config.activeProject, resetCollapsed)

function defOf(id) {
  return getEndpoint(id)
}

/** 搜索命中：匹配 命令 id / 标题 / url 路径 */
function match(id) {
  if (!q.value.trim()) return true
  const s = q.value.trim().toLowerCase()
  const d = defOf(id)
  return `${id} ${d?.title || ''} ${d?.url || ''}`.toLowerCase().includes(s)
}

/** 可见分组：
 * - 有手写业务包的项目：保持交集视图 —— 只显示在 Swagger 中匹配成功的包装端点（always 端点例外）
 * - 纯 Swagger 项目（前端新增、无业务包）：直接展示该项目的 Swagger 分组与原始端点
 * 未解析 Swagger 前左侧为空；always 端点（如 WS）也须在 Swagger 已导入后才显示
 */
const visibleGroups = computed(() => {
  ui.sidebarTick // 依赖注入计数，Swagger 注册后强制重算
  const pid = config.activeProject
  const business = hasBusinessProject(pid)
  const showSwagger = !business || projectShowsSwagger(pid)
  const projGroups = groupsByProject(pid).filter((g) =>
    g.source === 'swagger' ? showSwagger : business,
  )
  const groups = q.value.trim() ? projGroups.filter((g) => g.items.some(match)) : projGroups
  const seen = new Set()
  const out = []
  const swaggerReady = hasSwaggerEndpoints(pid)
  for (const g of groups) {
    const items = []
    for (const id of g.items) {
      const d = defOf(id)
      if (!d || d.hidden) continue
      if (g.source === 'swagger') {
        // Swagger 分组可能包含被手写端点接管的项（override 映射后），两类都允许显示
        if (!d.swagger && !d.swaggerRef) continue
      } else if (business) {
        if (!d.always && !swaggerRefMatched(d)) continue // 仅交集端点显示；always 端点（如 WS）在 Swagger 导入后常驻
        if (d.always && !swaggerReady) continue // 未导入 Swagger 前 always 端点也不显示
      } else if (!d.swagger) {
        continue
      }
      if (q.value.trim() && !match(id)) continue
      const sig = `${d?.method ?? ''} ${d?.title ?? id}`.toLowerCase()
      if (seen.has(sig)) continue
      seen.add(sig)
      items.push(id)
    }
    if (items.length) out.push({ label: g.label, items })
  }
  return out
})

function isCollapsed(label) {
  return !q.value.trim() && collapsed.value.has(label)
}
function toggleGroup(label) {
  const s = new Set(collapsed.value)
  s.has(label) ? s.delete(label) : s.add(label)
  collapsed.value = s
}

function titleOf(id) {
  return defOf(id)?.title ?? id
}
/** 标签文字：规划占位 / method / ws */
function labelOf(id) {
  const d = defOf(id)
  if (d?.placeholder) return '规划'
  if (d?.mode === 'ws') return 'ws'
  return d?.method ?? ''
}
/** 标签颜色：状态驱动（蓝=测试 / 绿=正式 / 橙=开发中），规划占位按开发中显示 */
function toneOf(id) {
  const d = defOf(id)
  if (d?.placeholder) return 'orange'
  return statusTone(d?.status)
}
</script>
