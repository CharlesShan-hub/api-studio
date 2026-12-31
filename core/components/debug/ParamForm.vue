<template>
  <form class="p-3 space-y-2" @submit.prevent="onSubmit">
    <template v-for="p in def.params" :key="p.key">
      <div class="pf-row rounded px-1.5 py-1 -mx-1.5 border transition-colors" :class="highlight === p.key ? 'border-accent bg-accent/10' : 'border-transparent'">
        <label :for="p.key" class="flex items-baseline gap-1.5 text-xs text-muted">
          {{ p.label || p.key }}
          <span class="text-faint font-mono text-[10px]">{{ p.key }}</span>
          <Tag v-if="p.multi" tone="blue">多值</Tag>
        </label>

        <!-- 多选：勾选组合 -->
        <div v-if="p.type === 'multi-select'" class="pf-checks">
          <label v-for="o in selectOptions(p)" :key="String(o.value)" class="flex items-center gap-1.5 text-xs text-body cursor-pointer">
            <input type="checkbox" :value="o.value" v-model="form[p.key]" class="accent-accent" />
            <span>{{ o.label }}</span>
          </label>
          <span v-if="!selectOptions(p).length" class="text-faint text-xs">缓存为空：自动获取中…</span>
        </div>

        <!-- 下拉：支持空选项 + 选中联动 -->
        <select
          v-else-if="p.type === 'select'"
          :id="p.key"
          v-model="form[p.key]"
          class="pf-input"
          :disabled="disabledOf(p)"
          @change="onPick(p)"
        >
          <option value="">{{ p.emptyLabel ?? `全部${p.label || p.key}` }}</option>
          <option v-for="o in selectOptions(p)" :key="String(o.value)" :value="o.value">{{ o.label }}</option>
        </select>

        <!-- 布尔开关 -->
        <label v-else-if="p.type === 'bool'" class="flex items-center gap-2 text-xs text-body cursor-pointer">
          <input type="checkbox" v-model="form[p.key]" class="accent-accent" />
          {{ p.label }}
        </label>

        <!-- 三相输入 -->
        <div v-else-if="p.type === 'phases'" class="flex gap-2">
          <span v-for="ph in ['A', 'B', 'C']" :key="ph" class="flex items-center gap-1">
            <input v-model="form[p.key][['A', 'B', 'C'].indexOf(ph)]" class="pf-input !w-16" :placeholder="p.placeholder" />
            <span class="text-xs text-faint">{{ ph }}相</span>
          </span>
        </div>

        <!-- 文本域 -->
        <textarea
          v-else-if="p.type === 'textarea'"
          :id="p.key"
          v-model="form[p.key]"
          :placeholder="p.placeholder"
          rows="3"
          class="pf-input"
          :disabled="disabledOf(p)"
        ></textarea>

        <!-- 通用输入 -->
        <input
          v-else
          :id="p.key"
          v-model="form[p.key]"
          :type="p.type === 'datetime-local' ? 'datetime-local' : (p.type === 'date' ? 'date' : (p.type === 'password' ? 'password' : 'text'))"
          :step="p.type === 'datetime-local' ? 1 : undefined"
          :placeholder="p.placeholder"
          class="pf-input"
          :disabled="disabledOf(p)"
        />

        <p v-if="p.desc" class="text-[11px] text-faint">{{ p.desc }}</p>
      </div>

      <!-- select 只读展示：选中后自动填充的 ID 值，独立一行只读输入框（提交仍走 select 的值） -->
      <div v-if="p.type === 'select' && p.readonly" class="pf-row">
        <label class="text-xs text-muted">{{ p.label }}ID <span class="text-faint font-mono text-[10px]">readonly</span></label>
        <input :value="form[p.key]" readonly :placeholder="`选中${p.label}后自动填充`" class="pf-input !bg-panel text-faint" />
      </div>
    </template>

    <div v-if="def.placeholder" class="py-2 text-center text-xs text-yellow">二期规划占位接口，功能开发中</div>
    <div v-else class="flex gap-2 pt-1">
      <button type="submit" class="px-4 py-1.5 text-xs rounded bg-accent-deep hover:bg-accent text-white font-medium transition-colors cursor-pointer">执行</button>
      <button type="button" class="px-3 py-1.5 text-xs rounded border border-edge text-muted hover:text-body hover:bg-panel-2 transition-colors cursor-pointer" @click="reset">重置</button>
    </div>
  </form>
</template>

<script setup>
import { reactive, watch, onMounted } from 'vue'
import { resolveOptions, depends } from '../../engine/orchestrator.js'
import * as cacheStore from '../../engine/cacheStore.js'
import { defaultValueOf } from '../../engine/formDefaults.js'
import { applyInputBindings } from '../../engine/bindings.js'
import Tag from '../ui/Tag.vue'

const props = defineProps({
  def: { type: Object, required: true },
  // 高级联动回填时高亮的字段 key（短暂高亮后由上层清空）
  highlight: { type: String, default: '' },
})
const emit = defineEmits(['submit', 'change', 'pick'])

/** 表单状态：初始化自各参数 default（支持函数动态默认值，如「今天 23:59」） */
const form = reactive({})

for (const p of props.def.params) {
  form[p.key] = defaultValueOf(p)
}

/** 选项：静态 options 或缓存槽声明式映射（resolveOptions） */
function selectOptions(p) {
  return resolveOptions(p, form)
}

/** 禁用判断：p.disabled 支持布尔或函数（接收当前表单） */
function disabledOf(p) {
  if (typeof p.disabled === 'function') return p.disabled(form)
  return !!p.disabled
}

/** dependsOn 联动：父参数变化时清空本参数值（选项随槽响应式自动刷新） */
for (const p of props.def.params) {
  if (!p.dependsOn) continue
  watch(
    () => form[p.dependsOn],
    () => {
      form[p.key] = ''
    },
  )
}

/** 进入表单时自动喂数：依赖槽为空 → 框架静默调来源端点填槽 */
onMounted(() => {
  // 打开表单时先应用一次缓存输入绑定，让预填值可见；执行时 runner 会再次应用
  applyInputBindings(props.def, form)
  depends(props.def.params)
})

/** select 选中：抛给上层做 pick 联动；同时支持 fillFrom 从缓存槽回填现值 */
function onPick(p) {
  emit('pick', p)
  const f = p.fillFrom
  if (!f) return
  const data = cacheStore.get(f.slot)
  const list = Array.isArray(data) ? data : data?.[f.list]
  if (!Array.isArray(list)) return
  const row = list.find((r) => String(r?.[f.match]) === String(form[p.key]))
  if (!row) return
  for (const [k, src] of Object.entries(f.fields)) form[k] = row[src]
}

function onChange() {
  emit('change', form)
}

function onSubmit() {
  emit('submit', form)
}

/** 重置：恢复到参数 default */
function reset() {
  for (const p of props.def.params) {
    form[p.key] = defaultValueOf(p)
  }
}

/** 供上层（CommandPage）预载回填与联动写值 */
function setValues(patch) {
  Object.assign(form, patch)
}

defineExpose({ form, setValues })
</script>

<style scoped>
.pf-input {
  width: 100%;
  padding: 5px 8px;
  font-size: 12px;
  color: var(--text);
  background: var(--bg);
  border: 1px solid var(--edge);
  border-radius: 4px;
  outline: none;
  transition: border-color 0.15s;
}
.pf-input:focus {
  border-color: var(--accent);
}
.pf-input:disabled {
  opacity: 0.5;
}
</style>
