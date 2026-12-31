<template>
  <!-- Swagger 适配器：文档配置只读（统一在「配置」面板修改）+ 接口浏览 + 临时粘贴导入 -->
  <div
    v-motion
    :initial="{ opacity: 0, x: 24 }"
    :enter="{ opacity: 1, x: 0, transition: { duration: 250 } }"
    :leave="{ opacity: 0, x: 24, transition: { duration: 200 } }"
    class="absolute right-0 top-10 bottom-0 flex z-40"
    data-panel="swagger"
    :style="{ width: ui.swaggerW + 'px' }"
  >
    <Resizer dir="x" :model-value="ui.swaggerW" :min="400" :max="720" storage-key="swaggerW" @update:model-value="ui.swaggerW = $event" />
    <div class="flex flex-1 min-w-0 flex-col bg-panel/80 backdrop-blur-md border-l border-edge shadow-xl">
    <div class="flex-shrink-0 h-9 px-3 flex items-center justify-between border-b border-edge">
      <span class="text-sm font-semibold text-body">Swagger 适配器</span>
      <button type="button" class="text-xs text-faint hover:text-body cursor-pointer" title="关闭" @click="close"><Icon name="x-mark" size="sm" /></button>
    </div>

    <!-- 分页：文档 | 接口浏览 -->
    <div class="flex-shrink-0 flex border-b border-edge">
      <button
        v-for="t in TABS"
        :key="t.key"
        type="button"
        class="flex-1 py-1.5 text-xs text-center border-b-2 bg-transparent cursor-pointer transition-colors"
        :class="tab === t.key ? 'text-body border-accent' : 'text-muted border-transparent hover:text-body'"
        @click="tab = t.key"
      >
        {{ t.label }}
      </button>
    </div>

    <div class="flex-1 overflow-auto min-h-0">
      <!-- ===== 文档 tab ===== -->
      <div v-if="tab === 'parse'" class="p-3 space-y-3">
        <div class="bg-bg border border-edge rounded-md p-2.5 space-y-1.5">
          <div class="flex items-center gap-2">
            <span class="text-xs font-semibold text-body">{{ active?.label || '未选择项目' }}</span>
            <span v-if="active" class="text-[10px] text-faint mono">{{ active.id }}</span>
          </div>
          <div class="flex items-center gap-2">
            <span class="text-[11px] text-muted w-16 shrink-0">后端地址</span>
            <code class="mono text-[11px] text-body truncate">{{ active?.backend || '-' }}</code>
          </div>
          <div class="flex items-center gap-2">
            <span class="text-[11px] text-muted w-16 shrink-0">文档地址</span>
            <code class="mono text-[11px] text-body truncate">{{ active?.swaggerPath || '-' }}</code>
          </div>
          <div class="text-[10px] text-faint">以上配置属于当前项目，可在顶栏「配置」面板修改。</div>
        </div>

        <div class="flex items-center gap-2">
          <button
            type="button"
            class="px-3 py-1.5 text-xs rounded bg-accent-deep hover:bg-accent text-white cursor-pointer disabled:opacity-50"
            :disabled="loading || !active"
            @click="refreshDoc"
          >{{ loading ? '刷新中…' : '刷新文档' }}</button>
          <span class="text-[11px] text-muted">
            {{ registeredCount ? `当前项目已注册 ${registeredCount} 个 Swagger 接口` : '当前项目尚未导入 Swagger 接口' }}
          </span>
        </div>

        <div class="border-t border-edge-soft pt-3">
          <label class="block mb-1 text-xs text-muted">手动导入（临时）：粘贴 Swagger JSON</label>
          <textarea
            v-model="jsonText"
            rows="4"
            class="w-full px-2 py-1.5 text-xs rounded bg-bg border border-edge text-body placeholder:text-faint outline-none focus:border-accent resize-none"
            placeholder='{ "openapi": "3.0.1", "info": { ... }, "paths": { ... } }'
          ></textarea>
          <button
            type="button"
            class="mt-1.5 px-3 py-1.5 text-xs rounded border border-edge text-muted hover:text-body hover:bg-panel-2 cursor-pointer"
            @click="parseText"
          >解析内容</button>
          <div class="mt-1 text-[10px] text-faint">手动导入仅作用于当前项目，刷新文档或刷新页面后会被配置中的文档替换。</div>
        </div>

        <!-- 临时导入预览 / 勾选 -->
        <div v-if="preview" class="space-y-2">
          <div class="flex items-center gap-2">
            <span class="text-xs font-semibold text-body">{{ preview.info?.title }}</span>
            <span v-if="preview.info?.version" class="text-[10px] text-faint">v{{ preview.info.version }}</span>
            <span class="flex-1"></span>
            <span class="text-[10px] text-faint">{{ preview.endpoints.length }} 个接口</span>
          </div>

          <div v-if="preview.endpoints.length" class="bg-bg border border-edge rounded-md divide-y divide-edge-soft">
            <label
              v-for="e in preview.endpoints"
              :key="e.id"
              class="flex items-center gap-2 px-2.5 py-1.5 cursor-pointer hover:bg-panel-2"
            >
              <input type="checkbox" :value="e.id" v-model="selected" class="accent-accent" />
              <Tag :tone="statusTone(e.def.status)">{{ e.def.method }}</Tag>
              <code class="mono text-[10px] text-muted truncate">{{ e.def.url }}</code>
              <span class="flex-1"></span>
              <span class="text-[10px] text-faint truncate">{{ e.def.title }}</span>
            </label>
          </div>
          <div v-else class="py-4 text-center text-xs text-faint">未解析到任何接口</div>

          <div v-if="preview.endpoints.length" class="flex items-center gap-1.5">
            <button type="button" class="px-2 py-1 text-[11px] rounded border border-edge text-muted hover:text-body cursor-pointer" @click="selectAll">全选</button>
            <button type="button" class="px-2 py-1 text-[11px] rounded border border-edge text-muted hover:text-body cursor-pointer" @click="selectNone">全不选</button>
            <span class="flex-1"></span>
            <button
              type="button"
              class="px-3 py-1 text-[11px] rounded bg-accent-deep hover:bg-accent text-white cursor-pointer disabled:opacity-50"
              :disabled="!selected.length"
              @click="importSelected"
            >导入选中（{{ selected.length }}）</button>
          </div>
        </div>
      </div>

      <!-- ===== 接口浏览 tab ===== -->
      <div v-else class="p-2.5 space-y-2">
        <div v-if="!browseCount" class="py-10 text-center text-xs text-faint">当前项目尚无 Swagger 接口 · 在「文档」页刷新文档</div>
        <template v-for="g in browseGroups" :key="g.label">
          <button
            type="button"
            class="w-full flex items-center gap-1.5 px-1 py-1 text-left text-[11px] text-muted hover:text-body cursor-pointer"
            @click="toggleBrowse(g.label)"
          >
            <Icon name="chevron-right" size="sm" class="transition-transform" :class="{ 'rotate-90': !isBrowseCollapsed(g.label) }" />
            <span class="font-semibold">{{ g.label }}</span>
            <span class="text-faint">{{ g.items.length }}</span>
          </button>
          <div v-if="!isBrowseCollapsed(g.label)" class="space-y-0.5">
            <button
              v-for="it in g.items"
              :key="it.id"
              type="button"
              class="w-full flex items-center gap-2 px-2.5 py-1.5 text-left rounded hover:bg-panel-2 cursor-pointer"
              @click="open(it.id)"
            >
              <Tag :tone="statusTone(it.def.status)">{{ it.def.method }}</Tag>
              <code class="mono text-[10px] text-muted truncate">{{ it.def.url }}</code>
              <span class="flex-1"></span>
              <span class="text-[10px] text-faint truncate">{{ it.def.title }}</span>
            </button>
          </div>
        </template>
      </div>
    </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, inject } from 'vue'
import { parseSwagger } from '../../engine/swagger.js'
import {
  getEndpoint,
  getSwaggerGroups,
  replaceProjectSwagger,
} from '../../engine/registry.js'
import { getActiveProject } from '../../engine/configStore.js'
import { toast } from '../../engine/toast.js'
import Icon from '../ui/Icon.vue'
import Tag, { statusTone } from '../ui/Tag.vue'
import Resizer from '../ui/Resizer.vue'

const ui = inject('ui')
const openView = inject('openView', () => {}) // 打开主工作区调试页
const reloadProject = inject('reloadProject', async () => {})

const TABS = [
  { key: 'parse', label: '文档' },
  { key: 'browse', label: '接口浏览' },
]
const tab = ref('parse')
const active = computed(() => getActiveProject())
const loading = ref(false)
const jsonText = ref('')
const preview = ref(null)
const selected = ref([])

/** 刷新文档：由当前项目配置（后端地址 + Swagger 地址）重新拉取并注册全部接口 */
async function refreshDoc() {
  if (!active.value) return toast('请先在配置面板添加项目', 'error')
  loading.value = true
  try {
    await reloadProject()
  } finally {
    loading.value = false
  }
}

/** 解析粘贴的 JSON（仅预览，不立即注册） */
function parseText() {
  if (!jsonText.value.trim()) return toast('请先粘贴 Swagger JSON', 'error')
  try {
    preview.value = parseSwagger(JSON.parse(jsonText.value))
    selected.value = preview.value.endpoints.map((e) => e.id)
    toast(`已解析 ${preview.value.endpoints.length} 个接口，请勾选后导入`)
  } catch (e) {
    toast('JSON 解析失败：' + e.message, 'error')
  }
}

/** 临时导入勾选端点并归属当前项目；替换该项目原有的 Swagger 文档注册 */
function importSelected() {
  if (!active.value) return toast('请先选择项目', 'error')
  if (!preview.value || !selected.value.length) return
  const r = replaceProjectSwagger(active.value.id, preview.value, { selectedIds: selected.value })
  ui.sidebarTick++
  toast(
    `已临时导入 ${r.total} 个端点${r.enriched ? `，${r.enriched} 个手写端点已补全` : ''}；刷新文档或刷新页面后会被配置中的文档替换`,
    'success',
  )
  preview.value = null
  selected.value = []
  jsonText.value = ''
}

function selectAll() {
  selected.value = preview.value.endpoints.map((e) => e.id)
}
function selectNone() {
  selected.value = []
}

/** 当前项目已注册的 Swagger 接口数量 */
const registeredCount = computed(() => {
  ui.sidebarTick
  const pid = active.value?.id
  if (!pid) return 0
  return getSwaggerGroups(pid).reduce((n, g) => n + g.items.length, 0)
})

/** 接口浏览：当前项目的 Swagger 端点按分组列出 */
const browseGroups = computed(() => {
  ui.sidebarTick
  const pid = active.value?.id
  if (!pid) return []
  return getSwaggerGroups(pid)
    .map((g) => ({
      label: g.label,
      items: g.items
        .map((id) => ({ id, def: getEndpoint(id) }))
        // 手写包装端点可能已接管原始 Swagger 端点（如 IIA 登录），一并保留展示
        .filter((it) => it.def),
    }))
    .filter((g) => g.items.length)
})
const browseCount = computed(() => browseGroups.value.reduce((n, g) => n + g.items.length, 0))

const browseCollapsed = ref(new Set())
function isBrowseCollapsed(label) {
  return browseCollapsed.value.has(label)
}
function toggleBrowse(label) {
  const s = new Set(browseCollapsed.value)
  s.has(label) ? s.delete(label) : s.add(label)
  browseCollapsed.value = s
}

/** 打开端点调试页（主工作区），面板保持打开便于继续浏览 */
function open(id) {
  openView(id)
}

function close() {
  ui.swaggerOpen = false
}
</script>
