<template>
  <div class="p-3 space-y-3">
    <!-- 空态：未声明 advanced -->
    <div v-if="!items.length" class="py-6 text-center text-xs text-faint">
      此接口暂无高级配置
    </div>

    <!-- 高级控件：单值 = 搜索回填；多值 = 父级级联 + 点加号添加（与表单实时联动） -->
    <div v-for="c in items" :key="c.key" class="adv-block">
      <label class="flex items-baseline gap-1.5 text-xs text-muted">
        {{ c.label }}
        <span class="text-faint font-mono text-[10px]">→ {{ c.target }}</span>
      </label>
      <p v-if="c.desc" class="text-[11px] text-faint">{{ c.desc }}</p>

      <!-- 多值模式 -->
      <template v-if="c.multi">
        <!-- 父级选择（本地态，驱动子级选项） -->
        <select v-if="c.parent" v-model="parentSel[c.key]" class="pf-input mb-1.5">
          <option value="">{{ `选择${c.parent.label || '父级'}…` }}</option>
          <option v-for="o in resolveOptions(c.parent, props.form)" :key="String(o.value)" :value="o.value">{{ o.label }}</option>
        </select>

        <!-- 搜索过滤 -->
        <input
          v-model="kw[c.key]"
          type="text"
          :placeholder="c.placeholder ?? '输入关键字过滤…'"
          class="pf-input mb-1.5"
        />

        <!-- 选项列表：点加号添加进目标字段 -->
        <div v-if="filteredOptions(c).length" class="adv-options">
          <div v-for="o in filteredOptions(c)" :key="String(o.value)" class="adv-option flex items-center gap-1.5">
            <span class="min-w-0 truncate flex-1">{{ o.label }}</span>
            <button
              type="button"
              class="shrink-0 text-accent hover:text-accent-deep font-bold cursor-pointer leading-none px-0.5"
              title="添加"
              @click="apply(c, o)"
            >＋</button>
          </div>
        </div>
        <p v-else-if="c.parent && !parentSel[c.key]" class="text-[11px] text-faint">
          先选择{{ c.parent.label || '父级' }}后列出选项
        </p>
        <p v-else-if="kw[c.key]" class="text-[11px] text-faint">无匹配项，或缓存槽为空</p>

        <!-- 已选 chips：读表单目标字段，与表单实时联动 -->
        <div v-if="chips(c).length" class="flex flex-wrap gap-1 mt-1.5">
          <span
            v-for="(v, i) in chips(c)"
            :key="i"
            class="inline-flex items-center gap-1 text-[11px] px-1.5 py-px rounded bg-bg border border-edge text-body"
          >
            {{ v.label }}
            <button type="button" class="text-muted hover:text-red cursor-pointer" @click="remove(c, v.value)">×</button>
          </span>
        </div>
      </template>

      <!-- 多行下拉模式：每行一个下拉（单值），加号追加行，值与表单双向联动 -->
      <template v-else-if="c.rows">
        <select v-if="c.parent" v-model="parentSel[c.key]" class="pf-input mb-1.5">
          <option value="">{{ `选择${c.parent.label || '父级'}…` }}</option>
          <option v-for="o in resolveOptions(c.parent, props.form)" :key="String(o.value)" :value="o.value">{{ o.label }}</option>
        </select>

        <div v-for="(v, i) in rowValues(c)" :key="i" class="flex items-center gap-1.5 mb-1.5">
          <select :value="String(v)" class="pf-input flex-1" @change="setRow(c, i, $event.target.value)">
            <option value="">{{ c.parent && !parentSel[c.key] ? `先选择${c.parent.label || '父级'}` : '选择…' }}</option>
            <option v-for="o in filteredOptions(c)" :key="String(o.value)" :value="o.value">{{ o.label }}</option>
          </select>
          <button type="button" class="shrink-0 text-muted hover:text-red cursor-pointer" title="移除该行" @click="removeRow(c, i)">×</button>
        </div>

        <button
          type="button"
          class="mt-1 text-[11px] text-accent hover:text-accent-deep cursor-pointer inline-flex items-center gap-1"
          @click="addRow(c)"
        >＋ 添加一行</button>
      </template>

      <!-- 单值模式：搜索回填 -->
      <template v-else>
        <input
          v-model="kw[c.key]"
          type="text"
          :placeholder="c.placeholder ?? '输入姓名 / 邮箱过滤…'"
          class="pf-input"
        />

        <div v-if="filteredOptions(c).length" class="adv-options">
          <button
            v-for="o in filteredOptions(c)"
            :key="String(o.value)"
            type="button"
            class="adv-option"
            :class="{ 'adv-option-on': picked[c.key] === o.value }"
            @click="apply(c, o)"
          >
            <span class="min-w-0 truncate">{{ o.label }}</span>
            <Icon name="bolt" size="xs" class="shrink-0 text-faint" />
          </button>
        </div>
        <p v-else-if="kw[c.key]" class="text-[11px] text-faint">无匹配项，或缓存槽为空</p>

        <div v-if="picked[c.key]" class="flex items-center gap-1.5 text-[11px] text-green">
          <Icon name="check-circle" size="sm" />
          <span>已回填 {{ c.target }}</span>
          <button type="button" class="text-muted hover:text-red cursor-pointer" @click="clear(c)">清除</button>
        </div>
      </template>
    </div>
  </div>
</template>

<script setup>
import { computed, reactive } from 'vue'
import { resolveOptions } from '../../engine/orchestrator.js'
import Icon from '../ui/Icon.vue'

const props = defineProps({
  def: { type: Object, required: true },
  // 当前表单（供 parents 级联链定位子级选项、chips 联动用）
  form: { type: Object, default: () => ({}) },
})
const emit = defineEmits(['apply', 'remove'])

const items = computed(() => props.def.advanced || [])
const kw = reactive({}) // 各控件搜索关键字
const picked = reactive({}) // 各控件已回填的 value（单值模式本地态）
const parentSel = reactive({}) // 多值控件父级选择（本地态）

/** 本地父级覆盖：高级区自选厂站驱动母线选项，不写表单 */
function localsOf(c) {
  return c.parent ? { [c.parent.param]: parentSel[c.key] } : {}
}

/** 选项：复用缓存槽声明式映射（resolveOptions），按关键字过滤 label */
function filteredOptions(c) {
  const q = (kw[c.key] ?? '').trim().toLowerCase()
  return resolveOptions(c, props.form, localsOf(c)).filter((o) => !q || String(o.label).toLowerCase().includes(q))
}

/** 已选 chips：从表单目标字段读取（数组或逗号串），值映射为 label */
function chips(c) {
  const raw = props.form?.[c.target]
  const list = Array.isArray(raw)
    ? raw
    : String(raw || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
  const opts = resolveOptions(c, props.form, localsOf(c))
  return list.map((v) => ({ value: v, label: opts.find((o) => String(o.value) === String(v))?.label ?? v }))
}

/** 选中：单值回填覆盖；多值追加进目标字段（去重，交由上层处理） */
function apply(c, o) {
  if (c.multi) {
    emit('apply', { target: c.target, value: o.value, label: o.label, multi: true })
  } else {
    picked[c.key] = o.value
    emit('apply', { target: c.target, value: o.value, label: o.label })
  }
}

/** 移除一个已选项 */
function remove(c, value) {
  emit('remove', { target: c.target, value })
}

/** 多行下拉模式：行值数组（读表单目标字段，字符串按逗号拆分） */
function rowValues(c) {
  const raw = props.form?.[c.target]
  return Array.isArray(raw) ? raw : String(raw || '').split(',').map((s) => s.trim()).filter(Boolean)
}

/** 写回表单目标字段：数组字段就地更新，字符串字段 join 逗号（与表单双向联动） */
function writeRows(c, list) {
  const f = props.form
  const value = list.join(',')
  if (Array.isArray(f?.[c.target])) {
    f[c.target].splice(0, f[c.target].length, ...list)
  } else if (f) {
    f[c.target] = value
  }
  emit('apply', { target: c.target, value, label: `已更新 ${c.target}`, multi: 'rows' })
}

function setRow(c, i, v) {
  const list = [...rowValues(c)]
  list[i] = v
  writeRows(c, list)
}

function addRow(c) {
  writeRows(c, [...rowValues(c), ''])
}

function removeRow(c, i) {
  const list = [...rowValues(c)]
  list.splice(i, 1)
  writeRows(c, list)
}

/** 清除回填值与关键字（单值模式） */
function clear(c) {
  picked[c.key] = ''
  kw[c.key] = ''
  emit('apply', { target: c.target, value: '', label: '' })
}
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
.adv-options {
  max-height: 180px;
  overflow: auto;
  border: 1px solid var(--edge);
  border-radius: 4px;
  background: var(--bg);
}
.adv-option {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 4px 8px;
  font-size: 12px;
  color: var(--text);
  text-align: left;
  cursor: pointer;
  border-bottom: 1px solid var(--edge-soft);
}
.adv-option:last-child {
  border-bottom: none;
}
.adv-option:hover {
  background: var(--panel-2);
}
.adv-option-on {
  color: var(--accent);
}
</style>
