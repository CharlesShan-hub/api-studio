<template>
  <div class="p-3">
    <!-- 对象数据（如 { stations: [...] }）：按字段渲染块，数组字段递归子表 -->
    <template v-if="isObjectData">
      <div v-for="(v, k) in objectData" :key="k" class="mb-2.5 last:mb-0">
        <div class="text-[10px] text-faint font-medium mb-0.5">{{ k }}</div>
        <DataTable v-if="Array.isArray(v)" :data="v" />
        <div v-else-if="isObj(v)" class="flex flex-wrap gap-x-4 gap-y-0.5 text-xs">
          <span v-for="(vv, kk) in v" :key="kk" class="text-body">
            <span class="text-faint">{{ kk }}:</span> {{ fmt(vv) }}
          </span>
        </div>
        <div v-else class="text-xs text-body">{{ v ?? '—' }}</div>
      </div>
    </template>

    <!-- 数组数据：表格 -->
    <template v-else>
    <div v-if="!rows.length" class="py-10 text-center text-faint text-xs">暂无表格数据</div>
    <table v-else class="w-full text-xs border-collapse">
      <thead>
        <tr>
          <th
            v-for="col in cols"
            :key="col"
            class="cursor-pointer select-none text-left px-2.5 py-1.5 font-medium text-muted border-b border-edge whitespace-nowrap"
            @click="sortBy(col)"
          >
            {{ col }}
            <Icon v-if="sortCol === col" :name="sortDir === 'asc' ? 'chevron-up' : 'chevron-down'" size="xs" class="text-accent" />
          </th>
        </tr>
      </thead>
      <tbody>
        <template v-for="(r, i) in sortedRows" :key="i">
          <tr
            class="hover:bg-panel-2 cursor-pointer border-b border-edge-soft"
            :title="'点击复制该行 JSON'"
            @click="copyRow(r)"
          >
            <td v-if="hasNested(r)" class="w-7 px-1.5 text-faint cursor-pointer select-none" @click.stop="toggle(i)">
              <Icon :name="expanded.has(i) ? 'chevron-down' : 'chevron-right'" size="xs" />
            </td>
            <td v-for="col in cols" :key="col" class="px-2.5 py-1.5 text-body whitespace-nowrap overflow-hidden text-ellipsis max-w-64">
              {{ cell(r, col) }}
            </td>
          </tr>
          <!-- 嵌套字段展开行：数组→递归子表 / 对象→键值 / 标量数组→文本 -->
          <tr v-if="expanded.has(i)" class="border-b border-edge-soft">
            <td :colspan="cols.length + 1" class="bg-panel px-3 py-2">
              <div v-for="(v, col) in nestedFields(r)" :key="col" class="mb-2 last:mb-0">
                <div class="text-[10px] text-faint mb-0.5 font-medium">{{ col }}</div>
                <DataTable :data="v" />
              </div>
            </td>
          </tr>
        </template>
      </tbody>
    </table>
    <div v-if="truncated" class="pt-2 text-center text-faint text-[11px]">仅展示前 {{ LIMIT }} 行，完整数据见「json」tab</div>
    </template>
  </div>
</template>

<script setup>
import { computed, reactive, ref } from 'vue'
import { toast } from '../../engine/toast.js'
import Icon from '../ui/Icon.vue'

defineOptions({ name: 'DataTable' }) // 递归渲染嵌套子表

const props = defineProps({
  data: { type: [Array, Object, null], default: null },
})

const LIMIT = 100
const sortCol = ref('')
const sortDir = ref('asc')
const expanded = reactive(new Set()) // 已展开行索引集合

/** 行集合：数组直用，对象取 list / rows 字段（兼容分页结构） */
const rows = computed(() => {
  const list = Array.isArray(props.data) ? props.data : props.data?.list ?? props.data?.rows
  if (!Array.isArray(list)) return []
  return list.slice(0, LIMIT)
})
const truncated = computed(() => {
  const list = Array.isArray(props.data) ? props.data : props.data?.list ?? props.data?.rows
  return Array.isArray(list) && list.length > LIMIT
})

/** 列集合：取所有行的 key 并集（保持出现顺序） */
const cols = computed(() => {
  const set = new Set()
  for (const r of rows.value) for (const k of Object.keys(r)) set.add(k)
  return Array.from(set)
})

/** 单元格文本：对象/数组显示展开摘要，其余原样 */
function cell(row, col) {
  const v = row[col]
  if (v === undefined || v === null) return '—'
  if (typeof v === 'object') return Array.isArray(v) ? `[…] ${v.length} 项` : '{…}'
  return String(v)
}

/** 行内是否存在嵌套字段（决定是否显示展开箭头） */
function hasNested(row) {
  return Object.values(row).some((v) => v && typeof v === 'object')
}

/** 该行的全部嵌套字段：{ col: value } */
function nestedFields(row) {
  return Object.fromEntries(Object.entries(row).filter(([, v]) => v && typeof v === 'object'))
}

/** 普通对象数据（非数组、无 list/rows）：按字段渲染块，数组字段递归子表 */
const isObjectData = computed(() => {
  const d = props.data
  if (!d || typeof d !== 'object' || Array.isArray(d)) return false
  if (Array.isArray(d.list) || Array.isArray(d.rows)) return false
  return Object.keys(d).length > 0
})
const objectData = computed(() => (isObjectData.value ? props.data : {}))

/** 嵌套对象判断（字段块内对象渲染键值） */
function isObj(v) {
  return v && typeof v === 'object'
}

/** 键值展开时的值格式化（再嵌套则压缩 JSON） */
function fmt(v) {
  return v && typeof v === 'object' ? JSON.stringify(v) : String(v)
}

/** 切换行展开态 */
function toggle(i) {
  if (expanded.has(i)) expanded.delete(i)
  else expanded.add(i)
}

/** 表头点击排序：同列切换方向，换列升序 */
function sortBy(col) {
  if (sortCol.value === col) {
    sortDir.value = sortDir.value === 'asc' ? 'desc' : 'asc'
  } else {
    sortCol.value = col
    sortDir.value = 'asc'
  }
}

/** 排序后的行（按列数值 / 字符串比较） */
const sortedRows = computed(() => {
  if (!sortCol.value) return rows.value
  const [sc, dir] = [sortCol.value, sortDir.value]
  return [...rows.value].sort((a, b) => {
    const va = a[sc]
    const vb = b[sc]
    const na = Number(va)
    const nb = Number(vb)
    const cmp = !Number.isNaN(na) && !Number.isNaN(nb) ? na - nb : String(va).localeCompare(String(vb))
    return dir === 'asc' ? cmp : -cmp
  })
})

/** 复制行 JSON */
async function copyRow(r) {
  try {
    await navigator.clipboard.writeText(JSON.stringify(r))
    toast('已复制该行 JSON', 'success')
  } catch {
    toast('复制失败', 'error')
  }
}
</script>
