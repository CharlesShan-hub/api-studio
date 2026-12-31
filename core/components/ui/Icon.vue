<template>
  <component :is="comp" :class="['shrink-0', sizeClass]" aria-hidden="true" />
</template>

<script setup>
/* ====== 统一图标组件 ======
 * 全站图标统一走 @heroicons/vue（20/solid），禁止使用 emoji / 字符图标
 * 用法：<Icon name="x-mark" size="sm" />
 */
import { computed } from 'vue'
import {
  XMarkIcon,
  ChevronRightIcon,
  ChevronUpIcon,
  ChevronDownIcon,
  MapPinIcon,
  BoltIcon,
  CheckCircleIcon,
  XCircleIcon,
  InformationCircleIcon,
  ArrowPathIcon,
  TrashIcon,
  ClipboardIcon,
  CommandLineIcon,
  PlusIcon,
  MagnifyingGlassIcon,
  ClockIcon,
  DocumentTextIcon,
  PencilSquareIcon,
  CodeBracketIcon,
} from '@heroicons/vue/20/solid'

const ICONS = {
  'x-mark': XMarkIcon,
  'chevron-right': ChevronRightIcon,
  'chevron-up': ChevronUpIcon,
  'chevron-down': ChevronDownIcon,
  pin: MapPinIcon,
  bolt: BoltIcon,
  'check-circle': CheckCircleIcon,
  'x-circle': XCircleIcon,
  info: InformationCircleIcon,
  refresh: ArrowPathIcon,
  trash: TrashIcon,
  copy: ClipboardIcon,
  command: CommandLineIcon,
  plus: PlusIcon,
  search: MagnifyingGlassIcon,
  clock: ClockIcon,
  'document-text': DocumentTextIcon,
  'pencil-square': PencilSquareIcon,
  'code-bracket': CodeBracketIcon,
}

const props = defineProps({
  name: { type: String, required: true },
  size: { type: String, default: 'md' }, // xs | sm | md | lg
})

const sizeClass = computed(() => {
  const map = {
    xs: 'h-3 w-3',
    sm: 'h-3.5 w-3.5',
    md: 'h-4 w-4',
    lg: 'h-5 w-5',
  }
  return map[props.size] || map.md
})

const comp = computed(() => ICONS[props.name] || ICONS.info)
</script>
