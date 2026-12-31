/* ====== 程序默认配置 ======
 * 首次启动 / 恢复程序默认时使用；项目清单（后端 ip / swagger 地址）与默认项目来自 projects.json
 * 前端在顶栏「配置」面板保存的用户配置（localStorage）优先覆盖这里
 * 运行期配置读写统一由 core/engine/configStore.js 管理
 */
import projectsConfig from '../../projects.json'

export default {
  /* 默认选中的项目：侧边栏初始展示该项目；未导入前左侧为空 */
  defaultProject: projectsConfig.defaultProject,
  /* 全部项目清单：{ id, label, backend, swaggerPath }，业务包注册与项目下拉共用 */
  projects: projectsConfig.projects,
  /* 默认后端：host 与 port 拼成 host:port 作为请求转发目标 */
  backend: {
    host: 'localhost',
    port: 7002,
  },
  /* 默认 Swagger 文档：path 为相对路径，经 vite 代理转发到默认后端 */
  swagger: {
    path: '/v3/api-docs',
  },
  /* 单点登录（SSO）：enabled=true 时启动自动登录
   * 链路：先走后门 devLogin 静默拿 token（调试后端存在时）→ 404 才跳认证中心，回调 ticket 换 token
   * enabled=false 完全跳过登录，所有请求静默放行
   */
  auth: {
    enabled: false,
    tokenKey: 'apiStudioToken', // localStorage 存储键
    tokenHeader: 'Authorization', // 注入业务请求头的凭证名（sa-token token-name）
    devLoginUrl: '/devLogin', // 自动登录走后门端点（绕过登录拿 token）
    loginUrl: '/loginByTicket', // 认证中心回调 ticket 换 token
    ssoUrl: '/getSsoAuthUrl', // 获取认证中心授权地址（回调地址 = 当前页）
  },
}
