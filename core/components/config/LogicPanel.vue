<template>
  <!-- 逻辑 / 绑定配置：缓存 key、响应写入缓存、请求输入绑定、项目请求头绑定 -->
  <div
    v-motion
    :initial="{ opacity: 0, x: 24 }"
    :enter="{ opacity: 1, x: 0, transition: { duration: 250 } }"
    :leave="{ opacity: 0, x: 24, transition: { duration: 200 } }"
    class="absolute right-0 top-10 bottom-0 flex z-40"
    data-panel="logic"
    :style="{ width: ui.logicW + 'px' }"
  >
    <Resizer dir="x" :model-value="ui.logicW" :min="500" :max="900" storage-key="logicW" @update:model-value="ui.logicW = $event" />
    <div class="flex flex-1 min-w-0 flex-col bg-panel/80 backdrop-blur-md border-l border-edge shadow-xl">
      <div class="flex-shrink-0 h-9 px-3 flex items-center justify-between border-b border-edge">
        <span class="text-sm font-semibold text-body">逻辑 / 绑定</span>
        <button type="button" class="text-xs text-faint hover:text-body cursor-pointer" title="关闭" @click="close"><Icon name="x-mark" size="sm" /></button>
      </div>

      <div class="flex-1 overflow-auto p-3 space-y-4">
        <section class="text-xs text-muted">
          当前项目：<span class="text-body font-semibold">{{ activeProject?.label || config.activeProject }}</span>
          <code class="mono text-[10px] text-faint ml-1">{{ config.activeProject }}</code>
        </section>

        <!-- 缓存 key 管理 -->
        <section class="space-y-2 border-t border-edge-soft pt-3">
          <div class="text-xs font-semibold text-body">缓存 key</div>
          <div class="text-[10px] text-faint">缓存本质是一个扁平 JSON 对象：key → value（类似 Redis）；key 支持点号命名，例如 token.login、token.refresh。</div>
          <div class="space-y-1">
            <div
              v-for="s in slots"
              :key="s.name"
              class="flex items-center gap-2 bg-bg border border-edge rounded px-2 py-1"
            >
              <code class="mono text-xs text-accent">{{ s.name }}</code>
              <span class="text-[10px] text-faint">{{ s.ttl ? `TTL ${s.ttl}s` : '永久' }}</span>
              <span v-if="s.inRuntime" class="text-[10px] text-green shrink-0">缓存中</span>
              <span v-if="!s.defined && s.inRuntime" class="text-[10px] text-faint shrink-0">运行时</span>
              <span class="flex-1"></span>
              <button type="button" class="text-muted hover:text-red cursor-pointer" title="删除配置并清空缓存值" @click="deleteSlot(s.name)"><Icon name="trash" size="xs" /></button>
            </div>
            <div v-if="!slots.length" class="text-[11px] text-faint">还没有缓存 key，可在下方添加，或在保存响应绑定时自动创建。</div>
          </div>
          <div class="flex items-center gap-1.5">
            <input
              v-model.trim="newSlotName"
              type="text"
              placeholder="缓存 key 名称，如 token.login"
              class="flex-1 min-w-0 px-2 py-1 text-xs rounded bg-bg border border-edge text-body placeholder:text-faint outline-none focus:border-accent"
              @keyup.enter="createSlot"
            />
            <input
              v-model="newSlotTtl"
              type="number"
              min="0"
              placeholder="TTL 秒，空=永久"
              class="w-32 px-2 py-1 text-xs rounded bg-bg border border-edge text-body placeholder:text-faint outline-none focus:border-accent"
            />
            <button
              type="button"
              class="flex items-center gap-1 px-2.5 py-1 text-[11px] rounded border border-edge text-muted hover:text-body hover:bg-panel-2 cursor-pointer"
              @click="createSlot"
            ><Icon name="plus" size="xs" />添加</button>
          </div>
        </section>

        <!-- 接口绑定 -->
        <section class="space-y-2 border-t border-edge-soft pt-3">
          <div class="text-xs font-semibold text-body">接口绑定</div>
          <div class="flex items-center gap-1.5">
            <span class="text-[11px] text-muted shrink-0">接口</span>
            <select
              v-model="selectedEndpointId"
              class="flex-1 min-w-0 px-2 py-1 text-xs rounded bg-bg border border-edge text-body outline-none focus:border-accent"
            >
              <option v-if="!endpointList.length" value="">当前项目暂无接口</option>
              <option v-for="e in endpointList" :key="e.id" :value="e.id">{{ e.method }} {{ e.url }} · {{ e.title }}</option>
            </select>
          </div>
          <div v-if="selectedEndpointId" class="text-[10px] text-faint mono break-all">{{ selectedEndpointId }}</div>

          <template v-if="selectedEndpointId">
            <!-- 响应写入缓存 -->
            <div class="pt-1 text-[11px] font-semibold text-body">响应写入缓存</div>
            <div class="text-[10px] text-faint">执行成功后按响应 JSON 路径取值，写入对应的缓存 key；路径留空表示整个返回值。可从调试页结果树悬停节点复制路径。</div>
            <div v-for="(row, i) in outputs" :key="'out-' + i" class="flex items-center gap-1.5">
              <input
                v-model.trim="row.from"
                type="text"
                placeholder="data.token（留空=整个返回值）"
                class="flex-1 min-w-0 px-2 py-1 text-xs rounded bg-bg border border-edge text-body placeholder:text-faint outline-none focus:border-accent mono"
              />
              <span class="text-xs text-faint">→</span>
              <input
                v-model.trim="row.slot"
                type="text"
                list="logic-slot-list"
                placeholder="缓存 key，如 token.login"
                class="w-36 px-2 py-1 text-xs rounded bg-bg border border-edge text-body placeholder:text-faint outline-none focus:border-accent"
              />
              <button type="button" class="text-muted hover:text-red cursor-pointer" title="删除该行" @click="outputs.splice(i, 1)"><Icon name="trash" size="xs" /></button>
            </div>
            <button
              type="button"
              class="flex items-center gap-1 px-2 py-1 text-[11px] rounded border border-edge text-muted hover:text-body hover:bg-panel-2 cursor-pointer"
              @click="outputs.push({ from: '', slot: '' })"
            ><Icon name="plus" size="xs" />响应绑定</button>

            <!-- 请求输入绑定 -->
            <div class="pt-2 text-[11px] font-semibold text-body">请求输入绑定</div>
            <div class="text-[10px] text-faint">输入绑定支持从缓存 key 取值（可配 JSON 路径与模板），也支持固定值直接写入（如登录邮箱、密码）。模板中 <code>{value}</code> 替换为取到的值。</div>
            <div v-for="(row, i) in inputs" :key="'in-' + i" class="border border-edge rounded p-2 space-y-1.5 bg-bg">
              <div class="flex items-center gap-1.5">
                <select
                  v-model="row.source"
                  class="px-1.5 py-1 text-xs rounded bg-bg border border-edge text-body outline-none focus:border-accent shrink-0"
                >
                  <option value="cache">缓存 key</option>
                  <option value="literal">固定值</option>
                </select>
                <template v-if="row.source === 'literal'">
                  <input
                    v-model="row.value"
                    type="text"
                    placeholder="固定值，如登录邮箱 / 密码"
                    class="flex-1 min-w-0 px-2 py-1 text-xs rounded bg-bg border border-edge text-body placeholder:text-faint outline-none focus:border-accent"
                  />
                </template>
                <template v-else>
                <input
                  v-model.trim="row.slot"
                  type="text"
                  list="logic-slot-list"
                  placeholder="缓存 key"
                  class="w-28 px-2 py-1 text-xs rounded bg-bg border border-edge text-body placeholder:text-faint outline-none focus:border-accent"
                />
                <input
                  v-model.trim="row.path"
                  type="text"
                  placeholder="路径，如 token（留空=整个槽）"
                  class="flex-1 min-w-0 px-2 py-1 text-xs rounded bg-bg border border-edge text-body placeholder:text-faint outline-none focus:border-accent mono"
                />
                </template>
                <select
                  v-model="row.target"
                  class="px-1.5 py-1 text-xs rounded bg-bg border border-edge text-body outline-none focus:border-accent"
                >
                  <option value="param">表单参数</option>
                  <option value="header">请求头</option>
                </select>
                <button type="button" class="text-muted hover:text-red cursor-pointer" title="删除该行" @click="inputs.splice(i, 1)"><Icon name="trash" size="xs" /></button>
              </div>
              <div class="flex items-center gap-1.5">
                <input
                  v-model.trim="row.key"
                  type="text"
                  :list="row.target === 'param' ? 'logic-param-list' : undefined"
                  :placeholder="row.target === 'param' ? '目标参数 key' : '目标 Header 名'"
                  class="w-40 px-2 py-1 text-xs rounded bg-bg border border-edge text-body placeholder:text-faint outline-none focus:border-accent"
                />
                <input
                  v-if="row.source !== 'literal'"
                  v-model="row.template"
                  type="text"
                  placeholder="模板，如 Bearer {value}"
                  class="flex-1 min-w-0 px-2 py-1 text-xs rounded bg-bg border border-edge text-body placeholder:text-faint outline-none focus:border-accent"
                />
                <div v-else class="flex-1 min-w-0 text-[10px] text-faint">固定值会直接写入目标，不需要缓存 key / 路径 / 模板</div>
                <label v-if="row.target === 'param'" class="flex items-center gap-1 text-[10px] text-muted cursor-pointer shrink-0">
                  <input v-model="row.overwrite" type="checkbox" class="accent-accent" />
                  覆盖已有值
                </label>
              </div>
            </div>
            <button
              type="button"
              class="flex items-center gap-1 px-2 py-1 text-[11px] rounded border border-edge text-muted hover:text-body hover:bg-panel-2 cursor-pointer"
              @click="inputs.push({ source: 'cache', slot: '', path: '', value: '', target: 'param', key: '', template: '{value}', overwrite: true })"
            ><Icon name="plus" size="xs" />输入绑定</button>
            <div v-if="paramKeys.length" class="text-[10px] text-faint">当前接口参数：{{ paramKeys.join('、') }}</div>

            <div class="flex items-center gap-2 pt-1">
              <button
                type="button"
                class="px-3 py-1 text-[11px] rounded bg-accent-deep hover:bg-accent text-white cursor-pointer"
                @click="saveEndpoint"
              >保存接口绑定</button>
              <span class="text-[10px] text-faint">保存后立即生效；切换接口前请先保存</span>
            </div>
          </template>
        </section>

        <!-- 项目请求头绑定 -->
        <section class="space-y-2 border-t border-edge-soft pt-3">
          <div class="text-xs font-semibold text-body">项目请求头绑定</div>
          <div class="text-[10px] text-faint">对整个项目所有接口生效；可从缓存 key 取值（如 Authorization ← token.login，模板 Bearer {value}），也可固定写入一个 Header 值。</div>
          <div v-for="(row, i) in headersDraft" :key="'hdr-' + i" class="border border-edge rounded p-2 space-y-1.5 bg-bg">
            <div class="flex items-center gap-1.5">
              <input
                v-model.trim="row.name"
                type="text"
                placeholder="Header 名，如 Authorization"
                class="flex-1 min-w-0 px-2 py-1 text-xs rounded bg-bg border border-edge text-body placeholder:text-faint outline-none focus:border-accent"
              />
              <select
                v-model="row.source"
                class="px-1.5 py-1 text-xs rounded bg-bg border border-edge text-body outline-none focus:border-accent shrink-0"
              >
                <option value="cache">缓存 key</option>
                <option value="literal">固定值</option>
              </select>
              <button type="button" class="text-muted hover:text-red cursor-pointer" title="删除该行" @click="headersDraft.splice(i, 1)"><Icon name="trash" size="xs" /></button>
            </div>
            <div v-if="row.source === 'literal'" class="flex items-center gap-1.5">
              <input
                v-model="row.value"
                type="text"
                placeholder="固定 Header 值，如 Bearer xxxxx"
                class="flex-1 min-w-0 px-2 py-1 text-xs rounded bg-bg border border-edge text-body placeholder:text-faint outline-none focus:border-accent"
              />
            </div>
            <div v-else class="flex items-center gap-1.5">
              <input
                v-model.trim="row.slot"
                type="text"
                list="logic-slot-list"
                placeholder="缓存 key"
                class="w-32 px-2 py-1 text-xs rounded bg-bg border border-edge text-body placeholder:text-faint outline-none focus:border-accent"
              />
              <input
                v-model.trim="row.path"
                type="text"
                placeholder="值路径，如 token"
                class="flex-1 min-w-0 px-2 py-1 text-xs rounded bg-bg border border-edge text-body placeholder:text-faint outline-none focus:border-accent mono"
              />
              <input
                v-model="row.template"
                type="text"
                placeholder="Bearer {value}"
                class="w-44 px-2 py-1 text-xs rounded bg-bg border border-edge text-body placeholder:text-faint outline-none focus:border-accent"
              />
            </div>
          </div>
          <button
            type="button"
            class="flex items-center gap-1 px-2 py-1 text-[11px] rounded border border-edge text-muted hover:text-body hover:bg-panel-2 cursor-pointer"
            @click="headersDraft.push({ name: '', source: 'cache', slot: '', path: '', template: 'Bearer {value}', value: '' })"
          ><Icon name="plus" size="xs" />请求头绑定</button>
          <div>
            <button
              type="button"
              class="px-3 py-1 text-[11px] rounded bg-accent-deep hover:bg-accent text-white cursor-pointer"
              @click="saveHeaders"
            >保存请求头绑定</button>
          </div>
        </section>

        <datalist id="logic-slot-list">
          <option v-for="s in slots" :key="s.name" :value="s.name" />
        </datalist>
        <datalist id="logic-param-list">
          <option v-for="k in paramKeys" :key="k" :value="k" />
        </datalist>

        <section class="space-y-2 border-t border-edge-soft pt-3">
          <div class="text-xs font-semibold text-body">逻辑数据</div>
          <div class="text-[10px] text-faint">绑定配置独立保存在当前浏览器 localStorage（apiStudio:logic:v1），可导出 / 导入 JSON。</div>
          <div class="flex items-center gap-1.5 flex-wrap">
            <button type="button" class="px-2.5 py-1 text-[11px] rounded border border-edge text-muted hover:text-body hover:bg-panel-2 cursor-pointer" @click="exportFile">导出逻辑配置</button>
            <button type="button" class="px-2.5 py-1 text-[11px] rounded border border-edge text-muted hover:text-body hover:bg-panel-2 cursor-pointer" @click="fileInput?.click()">导入逻辑配置</button>
            <input ref="fileInput" type="file" accept="application/json,.json" class="hidden" @change="importFile" />
          </div>
        </section>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, ref, watch, inject } from 'vue'
import { config } from '../../engine/configStore.js'
import { getEndpoint, getProjectEndpoints } from '../../engine/registry.js'
import * as cacheStore from '../../engine/cacheStore.js'
import {
  getProjectSlots,
  getProjectHeaders,
  getEndpointBindings,
  addSlot,
  removeSlot,
  saveEndpointBindings,
  saveProjectHeaders,
  serializeLogic,
  importLogic,
} from '../../engine/logicStore.js'
import { toast } from '../../engine/toast.js'
import Icon from '../ui/Icon.vue'
import Resizer from '../ui/Resizer.vue'

const ui = inject('ui')
const fileInput = ref(null)
const activeProject = computed(() => config.projects.find((p) => p.id === config.activeProject) || null)
const activeProjectId = computed(() => config.activeProject)
// 合并逻辑配置中定义的槽与运行时真实存在的槽（如 JS 端点通过 cache 写入 token.login 等 key）
const slots = computed(() => {
  const merged = new Map()
  for (const s of getProjectSlots(activeProjectId.value)) {
    merged.set(s.name, {
      name: s.name,
      ttl: Math.max(0, Number(s.ttl) || 0),
      defined: true,
      inRuntime: false,
    })
  }
  for (const r of cacheStore.all()) {
    const existing = merged.get(r.slot)
    const runtimeTtl = r.ttl ? Math.round(r.ttl / 1000) : 0
    if (existing) {
      existing.inRuntime = true
      if (!existing.ttl && runtimeTtl) existing.ttl = runtimeTtl
    } else {
      merged.set(r.slot, {
        name: r.slot,
        ttl: runtimeTtl,
        defined: false,
        inRuntime: true,
      })
    }
  }
  return [...merged.values()]
})
const endpointList = computed(() => {
  ui.sidebarTick
  return getProjectEndpoints(activeProjectId.value)
})
const selectedEndpointId = ref('')
const selectedDef = computed(() => (selectedEndpointId.value ? getEndpoint(selectedEndpointId.value) : null))
const paramKeys = computed(() => (selectedDef.value?.params || []).map((p) => p.key))
const outputs = ref([])
const inputs = ref([])
const headersDraft = ref([])
const newSlotName = ref('')
const newSlotTtl = ref('')

function clone(v) {
  return v === undefined ? undefined : JSON.parse(JSON.stringify(v))
}

function loadHeaders() {
  headersDraft.value = clone(getProjectHeaders(activeProjectId.value)).map((h) => ({
    ...h,
    source: h.source === 'literal' ? 'literal' : 'cache',
    value: h.value ?? '',
  }))
}

function loadEndpointBindings() {
  if (!selectedEndpointId.value) {
    outputs.value = []
    inputs.value = []
    return
  }
  const b = getEndpointBindings(activeProjectId.value, selectedEndpointId.value)
  outputs.value = clone(b.outputs || [])
  inputs.value = clone(b.inputs || []).map((i) => ({
    ...i,
    source: i.source === 'literal' ? 'literal' : 'cache',
    value: i.value ?? '',
    overwrite: i.overwrite !== false,
  }))
}

function syncAndLoad() {
  const list = endpointList.value
  const keep = selectedEndpointId.value && list.some((e) => e.id === selectedEndpointId.value)
  if (!keep) {
    selectedEndpointId.value = list.find((e) => e.id === ui.activeEndpointId)?.id || list[0]?.id || ''
  }
  loadHeaders()
  loadEndpointBindings()
}

watch(
  () => [config.activeProject, ui.sidebarTick, ui.logicOpen].join('|'),
  syncAndLoad,
  { immediate: true },
)
watch(selectedEndpointId, loadEndpointBindings)

function createSlot() {
  try {
    const name = addSlot(activeProjectId.value, newSlotName.value, Number(newSlotTtl.value) || 0)
    newSlotName.value = ''
    newSlotTtl.value = ''
    toast(`缓存 key「${name}」已添加`, 'success')
  } catch (e) {
    toast(e?.message || '添加失败', 'error')
  }
}

function deleteSlot(name) {
  if (!window.confirm(`确定删除缓存 key「${name}」吗？配置绑定与当前缓存值都会被清除。`)) return
  removeSlot(activeProjectId.value, name)
  cacheStore.clear(name)
  loadEndpointBindings()
  loadHeaders()
  toast(`缓存 key「${name}」已删除并清空`, 'success')
}

function saveEndpoint() {
  if (!selectedEndpointId.value) return
  for (const [i, row] of inputs.value.entries()) {
    if (row.target === 'param' && row.key && !paramKeys.value.includes(row.key)) {
      toast(`输入绑定第 ${i + 1} 行的参数「${row.key}」不在当前接口参数中`, 'error')
      return
    }
  }
  try {
    saveEndpointBindings(activeProjectId.value, selectedEndpointId.value, {
      outputs: outputs.value,
      inputs: inputs.value,
    })
    loadEndpointBindings()
    toast('接口绑定已保存', 'success')
  } catch (e) {
    toast(e?.message || '保存失败', 'error')
  }
}

function saveHeaders() {
  try {
    saveProjectHeaders(activeProjectId.value, headersDraft.value)
    loadHeaders()
    toast('请求头绑定已保存', 'success')
  } catch (e) {
    toast(e?.message || '保存失败', 'error')
  }
}

function exportFile() {
  try {
    const blob = new Blob([serializeLogic()], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'api-studio-logic.json'
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
    toast('逻辑配置已导出', 'success')
  } catch (e) {
    toast('导出失败：' + (e?.message || e), 'error')
  }
}

async function importFile(e) {
  const file = e.target.files?.[0]
  if (!file) return
  try {
    importLogic(await file.text())
    loadHeaders()
    loadEndpointBindings()
    toast('逻辑配置已导入并生效', 'success')
  } catch (err) {
    toast(err?.message || '导入失败', 'error')
  } finally {
    e.target.value = ''
  }
}

function close() {
  ui.logicOpen = false
}
</script>
