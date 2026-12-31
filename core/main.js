/* ====== 框架入口（唯一桥接点） ======
 * 加载顺序：业务包注册（端点/分组/缓存槽/结果视图）→ 框架内置结果视图 → 挂载 App
 * core 其余文件严禁 import business，业务只能通过 Registry 注册进来
 */
import { createApp } from 'vue'
import { MotionPlugin } from '@vueuse/motion'
import App from './app/App.vue'
import './style.css'
import { registerResult } from './engine/registry.js'
import DataTable from './components/debug/DataTable.vue'
import KeyValueList from './components/debug/KeyValueList.vue'
import WsStream from './components/debug/WsStream.vue'
import TreeTable from './components/debug/TreeTable.vue'
import JsonTree from './components/debug/JsonTree.vue'

// 运行时配置全局引用：程序默认值 + 前端保存的用户配置（window.appConfig 供调试查看）
import { config } from './engine/configStore.js'
window.appConfig = config

// 单点登录启动守卫：auth.enabled 开启时自动登录（ticket 回调 → 走门静默拿 token → 跳认证中心）
import { ensureLogin } from './auth/auth.js'
ensureLogin()

// 业务包注册（demo 示例 + hehuan 真实业务接口测试包）
import '../business/demo/index.js'
import '../business/hehuan/index.js'
import '../business/iia/index.js'

// 框架内置通用结果视图（业务自定义视图通过 registerResult 追加）
registerResult('data-table', DataTable)
registerResult('key-value', KeyValueList)
registerResult('ws-stream', WsStream)
registerResult('nested-table', TreeTable)
registerResult('json-tree', JsonTree)

// 动画统一走 @vueuse/motion（v-motion 指令 / MotionPlugin）
createApp(App).use(MotionPlugin).mount('#app')
