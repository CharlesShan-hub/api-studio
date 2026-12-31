/* ====== 全局 Toast ====== */
import { reactive } from 'vue'

export const toasts = reactive([])
let seed = 1

export function toast(msg, type = 'info', ms = 2600) {
  const id = seed++
  toasts.push({ id, msg, type })
  setTimeout(() => {
    const i = toasts.findIndex((t) => t.id === id)
    if (i > -1) toasts.splice(i, 1)
  }, ms)
}
