/* ====== Demo 业务包入口 ======
 * 业务层只能做声明式注册（端点 / 分组 / 缓存槽 / 结果视图），不写引擎逻辑
 * 框架通过 Registry 认识本包的全部能力，可整体删除 / 替换为其他业务包
 */
import { registerEndpoint, registerGroup, registerProject } from '../../core/engine/registry.js'
import { registerCacheSchema } from '../../core/engine/cacheStore.js'
import { CACHE_SCHEMA } from './cacheSchema.js'
import stationTree from './endpoints/station-tree.js'
import ycList from './endpoints/yc-list.js'
import powerDispatch from './endpoints/power-dispatch.js'
import wsStream from './endpoints/ws-stream.js'

// 业务包始终注册；项目名称 / 后端 / Swagger 地址由 configStore 的前端配置决定
registerProject('demo', () => {
  // —— 端点注册 ——
  registerEndpoint('demo/station-tree', stationTree)
  registerEndpoint('demo/yc-list', ycList)
  registerEndpoint('demo/power-dispatch', powerDispatch)
  registerEndpoint('demo/ws-stream', wsStream)

  // —— 侧边栏分组 ——
  registerGroup({ label: '查询', items: ['demo/station-tree', 'demo/yc-list'] })
  registerGroup({ label: '写操作', items: ['demo/power-dispatch'] })
  registerGroup({ label: 'WebSocket', items: ['demo/ws-stream'] })

  // —— 缓存槽声明 ——
  registerCacheSchema(CACHE_SCHEMA)
})
