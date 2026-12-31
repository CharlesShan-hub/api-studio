<template>
  <div class="flex flex-col h-full min-h-0">
    <!-- 标题：method / url / desc（固定行，不随输入输出滚动） -->
    <div class="flex-shrink-0 px-3 pt-2.5 pb-2 flex items-center gap-2 flex-wrap">
      <h2 class="text-sm font-semibold text-body">{{ def.title }}</h2>
      <Tag :tone="statusTone(def.status)">{{ def.method }}</Tag>
      <code class="mono text-[11px] text-muted">{{ def.url }}</code>
      <span v-if="def.desc" class="text-[11px] text-faint">{{ def.desc }}</span>
    </div>

    <!-- 上半区滚动部分：输入输出介绍，内容超高时区域内滚动，高度可拖拽调整 -->
    <div class="flex-shrink-0 overflow-auto min-h-0" :style="{ height: topH + 'px' }">
    <!-- 输入输出面板：请求参数表 + 响应结构表（每个 API 固定展示） -->
    <div class="px-3 pb-2">
      <InputOutput :def="def" />
    </div>

    <!-- 接口说明（默认折叠，docs 详情展开查看） -->
    <div v-if="def.docs" class="px-3">
      <button type="button" class="flex items-center gap-1.5 text-xs text-muted hover:text-body cursor-pointer" @click="docsOpen = !docsOpen">
        <Icon
          name="chevron-right"
          size="sm"
          class="transition-transform"
          :class="{ 'rotate-90': docsOpen }"
        />
        接口说明
      </button>
      <div v-show="docsOpen" class="border border-edge-soft rounded-md mt-1 mb-1.5">
        <DocPanel :docs="def.docs" />
      </div>
    </div>
    </div>
    <Resizer dir="y" :model-value="topH" :min="140" :max="560" storage-key="commandTopH" @update:model-value="topH = $event" />

    <!-- 左右分栏：左表单/高级，右结果 -->
    <SplitPane :left="leftW" @update:left="leftW = $event">
      <template #left>
        <div class="flex flex-col h-full min-h-0">
          <div class="flex flex-shrink-0 border-b border-edge">
            <button
              v-for="t in leftTabs"
              :key="t.key"
              type="button"
              class="flex-1 py-1.5 text-xs text-center border-b-2 bg-transparent cursor-pointer transition-colors"
              :class="leftView === t.key ? 'text-body border-accent' : 'text-muted border-transparent hover:text-body'"
              @click="leftView = t.key"
            >
              {{ t.label }}
            </button>
          </div>
          <div class="flex-1 overflow-auto min-h-0">
            <ParamForm
              v-show="leftView === 'form'"
              ref="formRef"
              :def="def"
              :highlight="highlightKey"
              @submit="run"
              @change="onFormChange"
              @pick="onFormPick"
            />
            <div v-show="leftView === 'advanced'" class="p-3">
              <AdvancedPanel :def="def" :form="formRef?.form || {}" @apply="onAdvancedApply" @remove="onAdvancedRemove" />
            </div>
          </div>
        </div>
      </template>
      <template #right>
        <ResultPanel
          :status="status"
          :data="data"
          :error="error"
          :elapsed="elapsed"
          :result="def.result"
          :placeholder="def.placeholder"
          :def="def"
        />
      </template>
    </SplitPane>
  </div>
</template>

<script setup>
import { ref, watch, computed, onMounted } from 'vue'
import { runner } from '../../engine/runner.js'
import * as orchestrator from '../../engine/orchestrator.js'
import { toast } from '../../engine/toast.js'
import ParamForm from './ParamForm.vue'
import AdvancedPanel from './AdvancedPanel.vue'
import ResultPanel from './ResultPanel.vue'
import DocPanel from './DocPanel.vue'
import InputOutput from './InputOutput.vue'
import SplitPane from '../ui/SplitPane.vue'
import Resizer from '../ui/Resizer.vue'
import Tag, { statusTone } from '../ui/Tag.vue'
import Icon from '../ui/Icon.vue'

const props = defineProps({
  def: { type: Object, required: true },
})

const status = ref('idle')
const data = ref(null)
const error = ref('')
const elapsed = ref(0)
const formRef = ref(null)
const docsOpen = ref(false) // 输入输出已固定展示，接口说明默认折叠
const leftView = ref('form')
const leftW = ref(440)
const topH = ref(Number(localStorage.getItem('apiStudio:commandTopH')) || 280)
const highlightKey = ref('')

const leftTabs = computed(() => {
  const t = [{ key: 'form', label: '表单' }]
  if (props.def.advanced?.length) t.push({ key: 'advanced', label: '高级' })
  return t
})

/** 切换命令时重置结果面板 */
watch(
  () => props.def.id,
  () => {
    status.value = 'idle'
    data.value = null
    error.value = ''
    elapsed.value = 0
    leftView.value = 'form' // 端点切换回表单视图（无高级配置的端点不残留高级 tab）
  },
  { immediate: true },
)

/** 进入端点时自动预载（先看缓存命中，没有再请求；map 回填左侧表单） */
onMounted(async () => {
  if (!props.def.preload || !formRef.value) return
  await orchestrator.preload(props.def, formRef.value.form)
})

/** 统一执行入口 */
async function run(form) {
  status.value = 'loading'
  error.value = ''
  const t0 = performance.now()
  try {
    data.value = await runner.execute(props.def, form)
    status.value = 'ok'
    // 写类命令提交成功后：强制重新预载依赖数据（右侧刷新为最新，不覆盖左侧表单输入）
    if (props.def.method === 'POST' && props.def.preload) {
      await orchestrator.preload(props.def, formRef.value.form, { force: true })
    }
  } catch (e) {
    error.value = e?.msg || e?.message || String(e)
    status.value = 'error'
  } finally {
    elapsed.value = Math.round(performance.now() - t0)
  }
}

/** 表单变化（预留：后续高级联动用） */
function onFormChange() {}

/** select 选中：触发 pick 联动（选中记录 → 自动拉详情回填） */
function onFormPick(p) {
  orchestrator.pick(props.def, formRef.value.form, p)
}

/** 高级控件选中：回填左侧表单字段，并切回「表单」tab 短暂高亮该字段，直观看到联动结果 */
function onAdvancedApply({ target, value, label, multi }) {
  const f = formRef.value
  if (!f) return
  if (multi) {
    // 多行下拉模式：值已是拼接串，覆盖写回（数组字段已就地更新则跳过）
    if (multi === 'rows') {
      if (!Array.isArray(f.form[target])) f.setValues({ [target]: value })
      toast(label)
      highlightKey.value = target
      setTimeout(() => {
        if (highlightKey.value === target) highlightKey.value = ''
      }, 2000)
      return
    }
    // 多值：追加进目标字段（数组或逗号串统一转数组，去重），不切走高级区便于连续添加
    const cur = Array.isArray(f.form[target])
      ? f.form[target]
      : String(f.form[target] || '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
    if (!cur.includes(String(value))) cur.push(String(value))
    f.setValues({ [target]: cur })
    toast(`已添加 ${label}`)
    highlightKey.value = target
    setTimeout(() => {
      if (highlightKey.value === target) highlightKey.value = ''
    }, 2000)
    return
  }
  f.setValues({ [target]: value })
  toast(value ? `已回填 ${target} = ${label}` : `已清除 ${target}`)
  leftView.value = 'form'
  if (value) {
    highlightKey.value = target
    setTimeout(() => {
      if (highlightKey.value === target) highlightKey.value = ''
    }, 2000)
  }
}

/** 多值移除：从目标字段数组中去掉该项（与表单联动） */
function onAdvancedRemove({ target, value }) {
  const f = formRef.value
  if (!f) return
  const cur = Array.isArray(f.form[target])
    ? f.form[target]
    : String(f.form[target] || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
  f.setValues({ [target]: cur.filter((v) => String(v) !== String(value)) })
  toast(`已移除 ${value}`)
}
</script>
