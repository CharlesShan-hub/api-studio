<template>
  <!-- 配置面板：项目 / 后端地址 / Swagger 地址 / 认证配置，全部持久化到当前浏览器 -->
  <div
    v-motion
    :initial="{ opacity: 0, x: 24 }"
    :enter="{ opacity: 1, x: 0, transition: { duration: 250 } }"
    :leave="{ opacity: 0, x: 24, transition: { duration: 200 } }"
    class="absolute right-0 top-10 bottom-0 flex z-40"
    data-panel="config"
    :style="{ width: ui.configW + 'px' }"
  >
    <Resizer dir="x" :model-value="ui.configW" :min="460" :max="780" storage-key="configW" @update:model-value="ui.configW = $event" />
    <div class="flex flex-1 min-w-0 flex-col bg-panel/80 backdrop-blur-md border-l border-edge shadow-xl">
      <div class="flex-shrink-0 h-9 px-3 flex items-center justify-between border-b border-edge">
        <span class="text-sm font-semibold text-body">配置</span>
        <button type="button" class="text-xs text-faint hover:text-body cursor-pointer" title="关闭" @click="close"><Icon name="x-mark" size="sm" /></button>
      </div>

      <div class="flex-1 overflow-auto p-3 space-y-4">
        <!-- 项目配置 -->
        <section class="space-y-2">
          <div class="flex items-center justify-between">
            <span class="text-xs font-semibold text-body">项目配置</span>
            <button
              type="button"
              class="flex items-center gap-1 px-2 py-1 text-[11px] rounded border border-edge text-muted hover:text-body hover:bg-panel-2 cursor-pointer"
              @click="startNew"
            ><Icon name="plus" size="xs" />新增项目</button>
          </div>

          <div class="flex gap-2 items-start">
            <!-- 项目列表 -->
            <div class="w-36 shrink-0 space-y-1 max-h-60 overflow-auto pr-0.5">
              <button
                v-for="p in config.projects"
                :key="p.id"
                type="button"
                class="w-full text-left rounded border px-2 py-1.5 cursor-pointer transition-colors"
                :class="editingId === p.id ? 'border-accent bg-accent/10' : 'border-edge bg-bg hover:bg-panel-2'"
                @click="startEdit(p)"
              >
                <div class="text-[11px] text-body truncate">{{ p.label }}</div>
                <div class="text-[10px] font-mono text-faint truncate">{{ p.backend }}</div>
                <div class="flex items-center gap-1 mt-0.5">
                  <span v-if="p.id === config.activeProject" class="text-[10px] px-1 rounded bg-accent/15 text-accent">当前</span>
                  <span v-if="p.id === config.defaultProject" class="text-[10px] px-1 rounded bg-panel-2 text-muted">默认</span>
                </div>
              </button>
            </div>

            <!-- 编辑表单 -->
            <div class="flex-1 min-w-0 space-y-1.5">
              <template v-if="draft">
                <div class="text-[11px] font-semibold text-body">{{ isNew ? '新增项目' : `编辑项目 · ${editingId}` }}</div>
                <div v-if="errors.length" class="p-2 rounded bg-red-bg border border-red-edge text-[10px] text-red space-y-0.5">
                  <div v-for="(e, i) in errors" :key="i">{{ e }}</div>
                </div>

                <label class="block text-[10px] text-muted">项目 ID <span class="text-faint">（创建后不可修改）</span></label>
                <input
                  v-model.trim="draft.id"
                  type="text"
                  :disabled="!isNew"
                  placeholder="如 my-project"
                  class="w-full px-2 py-1 text-xs rounded bg-bg border border-edge text-body placeholder:text-faint outline-none focus:border-accent disabled:opacity-60"
                />

                <label class="block text-[10px] text-muted">项目名称</label>
                <input
                  v-model="draft.label"
                  type="text"
                  placeholder="如 本地联调环境"
                  class="w-full px-2 py-1 text-xs rounded bg-bg border border-edge text-body placeholder:text-faint outline-none focus:border-accent"
                />

                <label class="block text-[10px] text-muted">后端地址</label>
                <input
                  v-model="draft.backend"
                  type="text"
                  placeholder="localhost:7001"
                  class="w-full px-2 py-1 text-xs rounded bg-bg border border-edge text-body placeholder:text-faint outline-none focus:border-accent"
                />
                <div class="text-[10px] text-faint">host:port 格式；请求、WebSocket、SSO 都会使用该地址</div>

                <label class="block text-[10px] text-muted">Swagger 地址</label>
                <div class="flex gap-1.5">
                  <input
                    v-model="draft.swaggerPath"
                    type="text"
                    placeholder="/v3/api-docs"
                    class="flex-1 min-w-0 px-2 py-1 text-xs rounded bg-bg border border-edge text-body placeholder:text-faint outline-none focus:border-accent"
                  />
                  <button
                    type="button"
                    class="px-2.5 py-1 text-[11px] rounded border border-edge text-muted hover:text-body hover:bg-panel-2 cursor-pointer disabled:opacity-50"
                    :disabled="testing"
                    @click="testConnection"
                  >{{ testing ? '测试中…' : '测试连接' }}</button>
                </div>
                <div class="text-[10px] text-faint">相对路径经开发代理转发，或填写 http(s) 完整地址</div>
                <div
                  v-if="testResult"
                  class="text-[10px] px-2 py-1 rounded border"
                  :class="testResult.ok ? 'text-green border-edge bg-bg' : 'text-red border-red-edge bg-red-bg'"
                >{{ testResult.text }}</div>

                <div class="flex items-center gap-1.5 pt-1 flex-wrap">
                  <button
                    type="button"
                    class="px-3 py-1 text-[11px] rounded bg-accent-deep hover:bg-accent text-white cursor-pointer"
                    @click="saveDraft"
                  >保存</button>
                  <button
                    type="button"
                    class="px-2.5 py-1 text-[11px] rounded border border-edge text-muted hover:text-body hover:bg-panel-2 cursor-pointer"
                    @click="cancelEdit"
                  >取消</button>
                  <template v-if="!isNew && editingId">
                    <button
                      type="button"
                      class="px-2.5 py-1 text-[11px] rounded border border-edge text-muted hover:text-body hover:bg-panel-2 cursor-pointer disabled:opacity-50"
                      :disabled="config.defaultProject === editingId"
                      @click="makeDefault"
                    >{{ config.defaultProject === editingId ? '已是默认项目' : '设为默认' }}</button>
                    <button
                      type="button"
                      class="px-2.5 py-1 text-[11px] rounded border border-edge text-red hover:bg-red-bg cursor-pointer disabled:opacity-50"
                      :disabled="config.projects.length <= 1"
                      @click="deleteProject"
                    >删除</button>
                  </template>
                </div>
                <div class="text-[10px] text-faint">保存后立即生效；当前项目的后端 / Swagger 地址变化会自动重新导入文档。</div>
              </template>
              <div v-else class="text-xs text-faint">选择左侧项目进行编辑，或点击「新增项目」。</div>
            </div>
          </div>
        </section>

        <!-- 认证配置 -->
        <section class="border-t border-edge-soft pt-3 space-y-2">
          <button type="button" class="flex items-center gap-1 text-xs font-semibold text-body cursor-pointer" @click="authOpen = !authOpen">
            <Icon name="chevron-right" size="sm" class="transition-transform" :class="{ 'rotate-90': authOpen }" />
            认证 / SSO 配置
          </button>
          <div v-if="authOpen" class="space-y-1.5">
            <label class="flex items-center gap-2 text-xs text-body cursor-pointer">
              <input v-model="authDraft.enabled" type="checkbox" class="accent-accent" />
              启用启动自动登录（SSO）
            </label>
            <div class="text-[10px] text-faint">关闭时完全跳过自动登录；开启后请求目标跟随当前项目后端。</div>

            <label class="block text-[10px] text-muted">token 存储键（localStorage）</label>
            <input v-model="authDraft.tokenKey" type="text" class="w-full px-2 py-1 text-xs rounded bg-bg border border-edge text-body outline-none focus:border-accent" />

            <label class="block text-[10px] text-muted">token 请求头名</label>
            <input v-model="authDraft.tokenHeader" type="text" class="w-full px-2 py-1 text-xs rounded bg-bg border border-edge text-body outline-none focus:border-accent" />

            <label class="block text-[10px] text-muted">自动登录地址（devLogin）</label>
            <input v-model="authDraft.devLoginUrl" type="text" class="w-full px-2 py-1 text-xs rounded bg-bg border border-edge text-body outline-none focus:border-accent" />

            <label class="block text-[10px] text-muted">ticket 登录地址（loginByTicket）</label>
            <input v-model="authDraft.loginUrl" type="text" class="w-full px-2 py-1 text-xs rounded bg-bg border border-edge text-body outline-none focus:border-accent" />

            <label class="block text-[10px] text-muted">SSO 授权地址（getSsoAuthUrl）</label>
            <input v-model="authDraft.ssoUrl" type="text" class="w-full px-2 py-1 text-xs rounded bg-bg border border-edge text-body outline-none focus:border-accent" />

            <button
              type="button"
              class="px-3 py-1 mt-1 text-[11px] rounded bg-accent-deep hover:bg-accent text-white cursor-pointer"
              @click="saveAuth"
            >保存认证配置</button>
          </div>
        </section>

        <!-- 配置数据 -->
        <section class="border-t border-edge-soft pt-3 space-y-2">
          <div class="text-xs font-semibold text-body">配置数据</div>
          <div class="text-[10px] text-faint">配置保存在当前浏览器（localStorage）；导出 JSON 可备份或迁移到其他浏览器。</div>
          <div class="flex items-center gap-1.5 flex-wrap">
            <button type="button" class="px-2.5 py-1 text-[11px] rounded border border-edge text-muted hover:text-body hover:bg-panel-2 cursor-pointer" @click="exportToFile">导出配置</button>
            <button type="button" class="px-2.5 py-1 text-[11px] rounded border border-edge text-muted hover:text-body hover:bg-panel-2 cursor-pointer" @click="fileInput?.click()">导入配置</button>
            <input ref="fileInput" type="file" accept="application/json,.json" class="hidden" @change="importFromFile" />
            <button type="button" class="px-2.5 py-1 text-[11px] rounded border border-edge text-red hover:bg-red-bg cursor-pointer" @click="resetToDefaults">恢复程序默认</button>
          </div>
        </section>
      </div>
    </div>
  </div>
</template>

<script setup>
import { reactive, ref, computed, watch, inject } from 'vue'
import {
  config,
  FALLBACK_SWAGGER_PATH,
  saveProject,
  removeProject,
  setDefaultProject,
  validateProjectInput,
  validateAuthInput,
  updateAuth,
  normalizeBackend,
  serializeConfig,
  importConfig,
  resetConfig,
  getActiveProject,
} from '../../engine/configStore.js'
import { fetchSwaggerDocument } from '../../engine/registry.js'
import { ensureLogin } from '../../auth/auth.js'
import { toast } from '../../engine/toast.js'
import Icon from '../ui/Icon.vue'
import Resizer from '../ui/Resizer.vue'

const ui = inject('ui')

const authOpen = ref(false)
const authDraft = reactive({ ...config.auth })
const editingId = ref(null) // null：未选择；'__new__'：新增
const isNew = computed(() => editingId.value === '__new__')
const draft = ref(null)
const errors = ref([])
const testing = ref(false)
const testResult = ref(null)
const fileInput = ref(null)

function startEdit(p) {
  if (!p) return
  editingId.value = p.id
  draft.value = { id: p.id, label: p.label, backend: p.backend, swaggerPath: p.swaggerPath }
  errors.value = []
  testResult.value = null
}

function startNew() {
  editingId.value = '__new__'
  draft.value = { id: '', label: '', backend: '', swaggerPath: FALLBACK_SWAGGER_PATH }
  errors.value = []
  testResult.value = null
}

function cancelEdit() {
  const p = isNew.value ? getActiveProject() : config.projects.find((x) => x.id === editingId.value) || getActiveProject()
  startEdit(p)
}

function saveDraft() {
  if (!draft.value) return
  const originalId = isNew.value ? undefined : editingId.value
  const errs = validateProjectInput(draft.value, { projects: config.projects, originalId })
  if (errs.length) {
    errors.value = errs
    toast('请先修正配置错误', 'error')
    return
  }
  try {
    const saved = saveProject({ ...draft.value }, { originalId })
    editingId.value = saved.id
    draft.value = { ...saved }
    errors.value = []
    testResult.value = null
    toast(`项目「${saved.label}」已保存`, 'success')
  } catch (e) {
    errors.value = String(e?.message || e).split('；')
    toast(e?.message || '保存失败', 'error')
  }
}

function makeDefault() {
  if (!editingId.value || isNew.value) return
  try {
    setDefaultProject(editingId.value)
    toast(`已将「${draft.value?.label || editingId.value}」设为默认项目`, 'success')
  } catch (e) {
    toast(e?.message || '设置失败', 'error')
  }
}

function deleteProject() {
  if (!editingId.value || isNew.value) return
  const p = config.projects.find((x) => x.id === editingId.value)
  if (!p) return
  if (!window.confirm(`确定删除项目「${p.label}」吗？`)) return
  try {
    removeProject(p.id)
    toast(`项目「${p.label}」已删除`, 'success')
    startEdit(getActiveProject())
  } catch (e) {
    toast(e?.message || '删除失败', 'error')
  }
}

async function testConnection() {
  if (!draft.value) return
  const probe = {
    id: 'probe',
    label: 'probe',
    backend: draft.value.backend,
    swaggerPath: draft.value.swaggerPath,
  }
  const errs = validateProjectInput(probe, { projects: [] })
  if (errs.length) {
    testResult.value = { ok: false, text: errs.join('；') }
    return
  }
  testing.value = true
  testResult.value = null
  try {
    const parsed = await fetchSwaggerDocument({
      backend: normalizeBackend(probe.backend),
      path: probe.swaggerPath.trim(),
    })
    testResult.value = {
      ok: true,
      text: `连接成功：${parsed.info?.title || 'Swagger'}，共 ${parsed.endpoints.length} 个接口`,
    }
  } catch (e) {
    testResult.value = { ok: false, text: `连接失败：${e?.message || e}` }
  } finally {
    testing.value = false
  }
}

function saveAuth() {
  const errs = validateAuthInput(authDraft)
  if (errs.length) {
    toast(errs[0], 'error')
    return
  }
  try {
    updateAuth({ ...authDraft })
    toast('认证配置已保存', 'success')
    // 配置立即生效：若开启自动登录且当前无 token，会按新配置触发登录流程
    ensureLogin().catch((e) => toast(e?.message || '登录失败', 'error'))
  } catch (e) {
    toast(e?.message || '保存失败', 'error')
  }
}

function exportToFile() {
  try {
    const blob = new Blob([serializeConfig()], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'api-studio-config.json'
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
    toast('配置已导出', 'success')
  } catch (e) {
    toast('导出失败：' + (e?.message || e), 'error')
  }
}

async function importFromFile(e) {
  const file = e.target.files?.[0]
  if (!file) return
  try {
    importConfig(await file.text())
    toast('配置已导入并生效', 'success')
  } catch (err) {
    toast(err?.message || '导入失败', 'error')
  } finally {
    e.target.value = ''
  }
}

function resetToDefaults() {
  if (!window.confirm('恢复程序默认配置？当前浏览器保存的项目与认证配置将被清除。')) return
  resetConfig()
  toast('已恢复程序默认配置', 'success')
}

function close() {
  ui.configOpen = false
}

// 配置被导入 / 重置 / 保存后，保持表单草稿同步
watch(
  () => config.projects.map((p) => `${p.id}|${p.label}|${p.backend}|${p.swaggerPath}`).join('\n'),
  () => {
    if (editingId.value === '__new__') return
    const p = config.projects.find((x) => x.id === editingId.value) || getActiveProject()
    if (p) startEdit(p)
  },
)
watch(
  () => config.auth,
  (a) => Object.assign(authDraft, a),
  { deep: true },
)

startEdit(getActiveProject())
</script>
