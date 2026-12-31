/* ====== 执行历史 ======
 * 每次执行（用户点执行 / preload / pick / 依赖喂数）都记一条
 * runner.execute 调用 start()，完成后调 ok() / err() 落状态
 */
import { reactive } from 'vue'

export const history = reactive([])
const MAX = 200
let seed = 1

export function start(defId, params) {
  const item = {
    id: 'h-' + seed++,
    defId,
    params,
    time: new Date().toLocaleTimeString(),
    status: 'running',
    elapsed: 0,
    error: '',
    result: null,
  }
  history.unshift(item)
  if (history.length > MAX) history.splice(MAX)

  let done = false
  return {
    ok(result, elapsed) {
      if (done) return
      done = true
      item.status = 'ok'
      item.elapsed = elapsed
      item.result = result
    },
    err(e, elapsed) {
      if (done) return
      done = true
      item.status = 'error'
      item.elapsed = elapsed
      item.error = e?.msg || e?.message || String(e)
    },
  }
}

export function clearHistory() {
  history.splice(0)
}
