/* ====== 配置入口（兼容导出） ======
 * 运行时配置统一由 configStore.js 管理：程序默认值 + 前端保存的用户配置
 * 新代码请直接从 configStore.js 读取/修改配置；这里仅保留常用读取函数入口
 */
export {
  FALLBACK_BACKEND,
  FALLBACK_SWAGGER_PATH,
  getActiveBackend,
  getActiveProject,
  getProject,
  getProjects,
  resolveTarget,
} from './configStore.js'
