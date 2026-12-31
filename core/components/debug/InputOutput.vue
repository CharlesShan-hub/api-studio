<template>
  <!-- 输入输出面板：每个 API 固定展示「输入 · 请求参数表」与「输出 · 响应结构表」
   * 数据来源：输入表取自 def.params；输出表取自 def.response（手写端点声明 / Swagger 端点解析自动生成）
   -->
  <div class="grid grid-cols-1 xl:grid-cols-2 gap-2">
    <!-- 输入：请求参数 -->
    <section class="border border-edge-soft rounded-md overflow-hidden">
      <div class="px-2.5 py-1.5 bg-panel-2 border-b border-edge-soft flex items-center gap-1.5">
        <Icon name="pencil-square" size="sm" class="text-muted" />
        <span class="text-[11px] font-semibold text-body">输入 · 请求参数</span>
        <span v-if="params.length" class="text-[10px] text-faint">{{ params.length }} 个</span>
      </div>
      <table v-if="params.length" class="io-table">
        <thead>
          <tr><th>参数</th><th>类型</th><th>必填</th><th>说明</th></tr>
        </thead>
        <tbody>
          <tr v-for="p in params" :key="p.key">
            <td><code class="mono">{{ p.key }}</code></td>
            <td>{{ typeText(p) }}</td>
            <td>{{ requiredOf(p) ? '是' : '否' }}</td>
            <td>{{ descOf(p) }}</td>
          </tr>
        </tbody>
      </table>
      <div v-else class="px-2.5 py-2 text-[11px] text-faint">无请求参数</div>
    </section>

    <!-- 输出：响应结构 -->
    <section class="border border-edge-soft rounded-md overflow-hidden">
      <div class="px-2.5 py-1.5 bg-panel-2 border-b border-edge-soft flex items-center gap-1.5">
        <Icon name="document-text" size="sm" class="text-muted" />
        <span class="text-[11px] font-semibold text-body">输出 · 响应结构</span>
        <span v-if="def.response" class="text-[10px] text-accent">{{ respType }}</span>
        <span v-else class="text-[10px] text-faint">未声明</span>
      </div>
      <table v-if="respFields.length" class="io-table">
        <thead>
          <tr><th>字段</th><th>类型</th><th>必填</th><th>说明</th></tr>
        </thead>
        <tbody>
          <tr v-for="f in respFields" :key="f.key">
            <td><code class="mono">{{ f.key }}</code></td>
            <td>{{ f.type }}</td>
            <td>{{ f.required ? '是' : '否' }}</td>
            <td>{{ f.desc || '' }}</td>
          </tr>
        </tbody>
      </table>
      <div v-else class="px-2.5 py-2 text-[11px] text-faint">
        {{ def.response ? '响应无字段（文件 / 流等形态）' : '未声明响应结构 · 点「执行」后查看返回 JSON' }}
      </div>
    </section>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import Icon from '../ui/Icon.vue'

const props = defineProps({
  def: { type: Object, required: true },
})

/** 参数类型展示：优先后端语义类型（apiType），手写端点无 apiType 时退回控件类型中文名 */
function typeText(p) {
  if (p.apiType) {
    return [p.apiType, p.multi ? '多值' : '', p.readonly ? '只读' : ''].filter(Boolean).join(' · ')
  }
  const map = {
    text: '文本',
    select: '下拉',
    'multi-select': '多选',
    bool: '布尔',
    textarea: '文本域',
    'datetime-local': '日期时间',
    password: '密码',
    phases: '三相',
  }
  const base = map[p.type] || p.type || '文本'
  return [base, p.multi ? '多值' : '', p.readonly ? '只读' : ''].filter(Boolean).join(' · ')
}

/** 必填判断：显式 required，或 desc / placeholder 含「必填」 */
function requiredOf(p) {
  return !!p.required || /必填/.test(p.desc || '') || /必填/.test(p.placeholder || '')
}

/** 参数说明：label（中文）优先，其次是 desc；与参数名相同则不重复显示 */
function descOf(p) {
  const label = p.label && p.label !== p.key ? p.label : ''
  return [label, p.desc].filter(Boolean).join(' · ') || '—'
}

const params = computed(() => props.def.params || [])
const respType = computed(() => {
  const t = props.def.response?.type
  if (t === 'array') return 'array（数组）'
  if (t === 'file') return 'file（文件下载）'
  return t || ''
})
const respFields = computed(() => props.def.response?.fields || [])
</script>

<style scoped>
.io-table { width: 100%; border-collapse: collapse; font-size: 11px; }
.io-table th {
  text-align: left;
  font-weight: 600;
  color: var(--muted);
  background: var(--bg);
  padding: 3px 8px;
  border-bottom: 1px solid var(--edge-soft);
  white-space: nowrap;
}
.io-table td {
  color: var(--muted);
  padding: 3px 8px;
  border-bottom: 1px solid var(--edge-soft);
  line-height: 1.5;
  vertical-align: top;
}
.io-table tbody tr:last-child td { border-bottom: none; }
.io-table tbody tr:hover td { background: var(--panel-2); }
.io-table code { color: var(--accent); font-size: 10px; }
</style>
